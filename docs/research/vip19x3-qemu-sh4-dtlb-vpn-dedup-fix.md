# VIP19x3 SH4 DTLB duplicate-VPN bring-up fix (QEMU)

## Symptom

After the ASID soft-TLB flush fix, the VIP19x3 2.6.32.59 kernel (`vmlinux-fixed5-vpnmask` + bring-up patches) booted to:

- `Freeing unused kernel memory: 132k freed`

then stayed alive but produced no visible userspace output on `ttyAS0`.

With `-d int,cpu,guest_errors` the CPU was stuck in a tight loop:

- `exception 0x0c0 [dtlb_violation_write]`
- `pc=0x004441b2` (userspace busybox/init code), `tea=0x004b8104`, `asid=0xd`
- `pteh=004b800d ptel=408e917c` (kernel loaded writable mapping for the faulting page)
- the same fault repeated forever

## Root cause

QEMU SH4 UTLB had two valid entries for the same 4K VA range (`0x004b8000..0x004b8fff`, asid `0xd`):

- `utlb[5]`: `vpn=0x12e1 ppn=0x23bc size=0x1000 pr=2 d=1 asid=d` (stale, RO for user write)
- `utlb[26]`: `vpn=0x12e0 ppn=0x23a4 size=0x1000 pr=3 d=1 asid=d` (correct RW)

`find_tlb_entry()` masked by page size, so both matched `0x004b8104`. The bring-up multiple-hit tolerance kept the first match (`utlb[5]`), so the store faulted as `dtlb_violation_write`.

The stale duplicate was not removed by `cpu_load_tlb()` dedup because dedup compared raw `vpn` equality. `vpn=0x12e1` and `vpn=0x12e0` differ in a low bit that is don't-care for a 4K page (both normalize to the same 4K base `0x004b8000`). The kernel's `ldtlb` loaded the correct mapping into another URC slot, but the malformed stale slot remained.

## Fix

In `target/sh4/helper.c` `cpu_load_tlb()`:

- normalize stored VPN by page size (`vpn &= ~((size - 1) >> 10)`);
- invalidate duplicate UTLB entries by normalized page base + ASID/shared semantics (not raw VPN equality);
- log invalidated stale duplicates under `CPU_LOG_MMU`.

Patch: `docs/research/vip19x3-qemu-sh4-mmu-bringup.patch` (cumulative SH4 MMU bring-up patch in this tree; includes URC/multiple-hit tolerance/debug + this dedup normalization).

## Evidence

Before fix (fixed QEMU before this change, `tmp/trace-after-fix4.log`):

- 280 `dtlb_violation_write` exceptions total, tail is a tight infinite loop on the same fault:
  - `pc=0x004441b2 tea=0x004b8104 asid=0xd` repeating
  - matching stale `utlb[5] vpn=12e1 pr=2 d=1` vs good `utlb[26] vpn=12e0 pr=3 d=1`

After fix (rebuilt `qemu-system-sh4`, same kernel/initramfs):

- `tmp/boot-fix5.log`: boots to `Freeing unused kernel memory: 132k freed` and stays alive (timeout).
- `tmp/trace-fix5-int.log` (`-d int,guest_errors`): 125 `dtlb_violation_write` total, **no repeating loop**; tail shows normal userspace `trapa` syscalls (`tra=0x4c/0x50`, `r3=4 write`, `r3=5 open`, ...), e.g. `pc=0x00400a92 pr=0x00448246 r3=4 r4=2 r5=... r6=...` in busybox.

## Status / remaining blocker

The DTLB write loop is fixed and userspace executes (busybox/init makes syscalls). No visible `/init` message on `ttyAS0` yet with the real vendor initramfs; the real init appears to loop on failing console/open/write setup under QEMU. A minimal initramfs test confirmed clean unpack/execution path but still no tty output (separate tty/console/userspace environment issue, not the DTLB fault).

Repro (serial only):

```bash
timeout 20 /home/thedayg0ne/vip1003g_work/qemu/qemu-bench/qemu-src/build/qemu-system-sh4 \
  -M vip1003g -nographic -monitor none -serial stdio \
  -kernel /home/thedayg0ne/vip1003g_work/tmp/vmlinux-fixed5-vpnmask \
  -initrd /home/thedayg0ne/vip1003g_work/src/initramfs.cpio.gz \
  -append "console=ttyAS0,115200 earlyprintk loglevel=8 rdinit=/init"
```
