# VIP19x3 SH4 TLB bring-up: `dtlb_violation_write` / `dtlb_multiple_hit` loop (fixed)

## Symptom
`vmlinux-fixed4` (asc_set_baud ret0 + uart_update_timeout nop patch) booted to:

- `console [ttyAS0] enabled`
- initramfs unpack OK (`initrd_start=82000000 end=82200000`, 2MB cpio)
- `Freeing unused kernel memory: 132k freed`
- then reboot loop

Trace (`-d int,guest_errors`) showed repeating cycle:

1. `0x060 dtlb_miss_write` at `pc=0x80721190` (`__copy_user`), `tea=0x7bad8fa5`, `pr=0x806bf322` (`load_elf_binary`), `sr=0x40008000` (kernel mode, BL). r4/r9=0x7bad8fa5 (user stack argv/env copy destination).
2. `0x0c0 dtlb_violation_write` at same PC.
3. `0x140` (EXPEVT data TLB multiple hit, logged as `???` by QEMU name table) at same PC.
4. `0x040 tlb_miss` / `0x160 trapa` in exception path, then back to (1) and QEMU reset (`0x140` routed to reset vector `0xa0000000` in `superh_cpu_do_interrupt`).

Repro log/trace: `tmp/boot-fixed4-repro2.log`, `tmp/qemu-trace-fixed4-repro2.log`.

## Root causes (two)

### 1. Kernel bug: `MMU_VPN_MASK` wrong (0xfffff000, drops VPN bits 11:10)

`arch/sh/include/asm/mmu_context.h` defined:

    #define MMU_VPN_MASK 0xfffff000

but SH4 VPN is PTEH bits 31:10, so mask must be `0xfffffc00`.

Effect: the SH4 fast TLB miss handler (`arch/sh/kernel/cpu/sh4/entry.S`, symbol `tlb_miss`, VA 0x80608400) leaves PTEH as set by hardware (VPN = VA[31:10], includes bits 11:10). It loaded existing PTE for faulting page:

- `ldtlb: urc=2 vpn=1eeb63 asid=1 ppn=23c0 sz=1 pr=2 d=1 v=1 pteh=7bad8c01 ptel=408f015c tea=7bad8fa5 pc=80608438`

(RO mapping, PR=2, correct VPN 0x1eeb63 for 0x7bad8fa5.)

Retry got protection violation (store to RO page). `do_page_fault`/`update_mmu_cache`/`__update_tlb` fixed up PTE as writable but `__update_tlb` masked with `0xfffff000`, clearing bits 11:10:

- buggy: `ldtlb ... vpn=1eeb60 ... pteh=7bad8001 ptel=408f017c ... pc=8060fac0`
- fixed: `ldtlb ... vpn=1eeb63 ... pteh=7bad8c01 ptel=408f017c ... pc=8060fac0`

Two UTLB entries with same 4K range but different VPN values (both match 0x7bad8fa5) => SH4 data TLB multiple hit.

Kernel source fix: `src/kernel-vip19x3/linux-sh4-2.6.32.59_stm24_0211/arch/sh/include/asm/mmu_context.h` (`0xfffff000` -> `0xfffffc00`).

Binary patch for existing kernel (vmlinux-fixed4): in `__update_tlb` (VA 0x8060fa60, file+0x1fa60), literal pool 16-bit constant `0xf000` (sign-extended => 0xfffff000) changed to `0xfc00` (=> 0xfffffc00) at file offset 0x1faf0 (VA 0x8060faf0). Backups: `tmp/vmlinux-fixed4.bak_vpnmask`, `tmp/vmlinux-fixed4-orig`.

Patched kernel: `tmp/vmlinux-fixed5-vpnmask`.

### 2. QEMU bug: URC incremented on every UTLB lookup (hit/violation), not only on miss

`target/sh4/helper.c:find_utlb_entry()` did `increment_urc()` unconditionally before lookup. SH4 increments URC on UTLB miss exception, not on hits/protection violations.

Effect with the kernel fix: miss handler ldtlb wrote RO entry to URC=2; violation retry incremented URC again (bug) and __update_tlb ldtlb wrote RW entry to URC=3, leaving stale RO entry in URC=2 => multiple hit (0x140) still.

Fix: increment URC only when lookup returns `MMU_DTLB_MISS`.

QEMU patch: `docs/research/vip19x3-qemu-sh4-urc-and-mmu-debug.patch` (includes this fix plus temporary MMU debug logging added during investigation).

## Proof after both fixes

`tmp/boot-fixed5-ok.log` / `tmp/qemu-trace-fixed5-ok.log` (fixed5-vpnmask + patched QEMU):

- one clean boot (no repeated "Unpacking initramfs"), reaches `Freeing unused kernel memory: 132k freed` and stays running until timeout.
- no `dtlb_violation_write`/`0x140` reboot loop.
- trace shows one handled `dtlb_miss_write` + `dtlb_violation_write` for the same `__copy_user`/0x7bad8fa5 fault, then no repeated fault loop.

## Remaining bring-up blocker (separate)

After the TLB fix, kernel no longer reaches userspace `/init` because it hangs in kernel during/after late boot in a sysfs/IDA allocation loop (`ida_get_new_above` / `idr_get_empty_slot` / `sysfs_new_dirent` visible in `-d exec` trace; no userspace PCs). A diagnostic binary patch skipping `spi_stm_probe` (`tmp/vmlinux-fixed6-nospistm`) removed an earlier SPI-poll hang but exposed this later hang. This is unrelated to the original TLB crash.

## Files
- QEMU source (modified, not committed): `qemu/qemu-bench/qemu-src/target/sh4/helper.c`
- QEMU build: `qemu/qemu-bench/qemu-src/build/qemu-system-sh4`
- Kernel source (modified define): `src/kernel-vip19x3/linux-sh4-2.6.32.59_stm24_0211/arch/sh/include/asm/mmu_context.h`
- Kernels: `tmp/vmlinux-fixed4` (original), `tmp/vmlinux-fixed5-vpnmask` (VPN-mask binary patch), `tmp/vmlinux-fixed6-nospistm` (diagnostic spi_stm_probe skip)
