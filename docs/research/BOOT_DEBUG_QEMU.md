# VIP1003G Linux boot debug (QEMU)

Status: **Linux kernel does not reach console yet** in `qemu-system-sh4 -M vip1003g`.

## What works

- Bare-metal SH4 UART smoke test prints to `ttyAS0` (`qemu-bench` ST ASC stub).
- QEMU loads VIP19x3/STLinux kernel (`src/kernel-out/vmlinux`, 2.6.23.17_stm23_A27, ST40) and starts executing.

## Observed boot path (trace)

`-d in_asm,cpu,guest_errors,unimp` shows:

1. `sh_cpu_init` -> `detect_cpu_and_cache_system` -> `pmb_init`.
2. `pmb_init` touches ST40 PMB/MMU area; QEMU `sti7105.st40_core` is an unimplemented MMIO stub, so behavior is not faithful.
3. After binary-patching out the `pmb_init` call (experiment only), boot continues until `sysconf_claim()` BUGs.
4. `sysconf_claim(group=2, num=10, lsb=0, msb=3, ...)` triggers `BUG_ON(group >= sysconf_groups_num)` because `sysconf_groups_num == 0`.

This means STi7105/STLinux sysconf was not initialized for the selected kernel/platform setup.

## Root cause (current)

The built kernel config (`src/kernel-out/config`) is a generic SH4/ST40 config (has `CONFIG_CPU_SUBTYPE_ST40`, `CONFIG_SERIAL_ST_ASC_CONSOLE`, `CONFIG_EARLY_PRINTK`) but does **not** select a STi7105/VIP19x3 board/platform. The kernel source tree present (`linux-sh4`, 2.6.23.17_stm23_A27) also has no `vip19x3` defconfig/board files.

Result:
- STLinux platform init (sysconf groups, clocks, PIO, ST ASC platform data specifics) is missing/incomplete.
- QEMU machine model provides only minimal stubs (`st40_core` unimplemented, ILC/PIO/sysconf/clockgen/LMI/EMI stubs).

## QEMU model gaps (sti7105.c)

Current stubs/placeholders:
- `sti7105.st40_core` @ `0xFFE00000` (0x01000000) - unimplemented (saw reads/writes at offsets 0x00/0x08/0x0c/0x10/0x1c/0x24/0x30/0x40/0x44)
- `sti7105.ilc` @ 0xFD000000
- `sti7105.pio` @ 0xFD020000 (size 0x6000)
- `sti7105.sysconf` @ 0xFE001000
- clockgen A/B, LMI, EMI stubs
- ST ASC TX-only stub (no IRQ/RX/full register model)
- no PMB/clock/TMU/CPG modeling

## Next debug steps

1. Use a kernel/source tree that actually contains VIP19x3/STi7105 board support (vendor STLinux BSP matching VIP1003G dumps), or port VIP19x3 board setup.
2. In QEMU, replace `st40_core` unimplemented region with minimal SH4/ST40 core register handling (or narrower unimplemented holes) to avoid blocking MMIO behavior.
3. Implement minimal sysconf register block (read/write storage) at `0xFE001000` so early STLinux code can probe.
4. Implement ASC IRQ + TMU/clock basics so scheduler/console can run.
5. Keep using `run-vip1003g.sh --console` and QEMU traces (`-d in_asm,guest_errors,unimp,cpu`) for bring-up.

## Useful commands

```bash
# run
./scripts/run-qemu-vip1003g.sh --console

# trace
timeout 2 <workdir>/qemu/qemu-bench/qemu-src/build/qemu-system-sh4 \
  -M vip1003g -nographic -monitor none -serial none \
  -d in_asm,guest_errors,unimp -D <workdir>/tmp/boot-trace.log \
  -kernel <workdir>/src/kernel-out/vmlinux \
  -initrd <workdir>/src/initramfs.cpio.gz \
  -append "console=ttyAS0,115200 earlyprintk loglevel=8 rdinit=/init"
```

## PDK7105 kernel experiment

Built `pdk7105_defconfig` (STx7105 board-aware) from the same STLinux source:
- output: `<workdir>/src/kernel-out-pdk7105/vmlinux`
- ELF entry: `0x8c002000` (different virtual/load layout than VIP19x3 kernel)

Build notes (local source was damaged by `mrproper`; restored `scripts/kconfig` from original cpio and regenerated parser with `bison -p zconf` / `flex -Pzconf`):
- disabled `CONFIG_MTD` / `CONFIG_SQUASHFS` for QEMU-only bring-up build
- added missing `#include <linux/err.h>` in `drivers/stm/pio.c`
- stubbed `mm_sysfs_init()` in `arch/sh/mm/init.c` to avoid undefined `kernel_subsys` link

Boot result in current `-M vip1003g`:
- does not boot (jumps to `0x8c002000` / no console), because QEMU VIP1003G machine currently assumes VIP19x3/STLinux 29-bit RAM layout (`0x0c000000`) and loader/entry assumptions differ.

Implication:
- need either a VIP19x3/STi7105-matching kernel+board config, or adapt QEMU loader/memory map for 7105 reference kernels.

## sysconf-tolerant VIP19x3 kernel experiment

Patched `drivers/stm/sysconf.c` (local build tree) to return a dummy sysconf field instead of BUG when `sysconf_groups_num == 0`.
- build: `src/kernel-out-sysconfhack/vmlinux` (based on `src/kernel-out/config`, MTD/SQUASHFS disabled for build)
- boot result: still no console; trace shows `sh_cpu_init` detects CPU type 44 and takes a `tiny_panic` path in this build/config variant (needs config/source reconciliation). Not a usable boot image yet.

## OSSK VIP19x3 kernel (2.6.32.59_stm24_0211) experiment

Source: `vip19x0.arris` SourceForge OSSK `kreatv-kit-ossk_4.6_to_4.9_st40.tgz` (`base/3pp/linux-st`).
- Kernel: `linux-sh4-2.6.32.59_stm24_0211` (matches real VIP1003 bootlog from antnks).
- Board: `arch/sh/boards/mach-vip19x3/setup.c` (machvec `vip19x3`), plus `mach-vip` shared code.
- Config: `kernel-vip19x3.config`.

Local build:
- Source: `<workdir>/src/kernel-vip19x3/linux-sh4-2.6.32.59_stm24_0211`
- Applied 100/100 OSSK patches from `series`.
- Copied missing `linux-common/net/ipv4/igmp_stat.{c,h}` (required by igmp_statistics patch).
- Host-tool fixes for modern system: `scripts/mod/elflib.c` (gcc), `kernel/timeconst.pl` (perl).

Boot result on QEMU `-M vip1003g`:
- Kernel enters `sh_cpu_init` -> `panic("Unknown CPU")` because QEMU default CPU is `SH7751R` (qemu-bench `sti7105.c` sets `TYPE_SH7751R_CPU`) while VIP19x3/STx7105 expects ST40-300 PVR/PRR (probe supports 0x9090.. PRR-based STX7105 IDs).
- Bring-up hack tested: force unknown/SH7751R-mismatch to `CPU_STX7105` in `arch/sh/kernel/cpu/sh4/probe.c` (local source patch only). Rebuild in progress.

Implication:
- For real VIP19x3 kernel boot in qemu-bench, QEMU needs an ST40-300/STx7105-compatible CPU model (or at least PVR/PRR emulation) in addition to device/MMIO stubs.

## OSSK VIP19x3 kernel bring-up (CPU/CCN findings)

Built `linux-sh4-2.6.32.59_stm24_0211` (VIP19x3 board, 100/100 OSSK patches + linux-common igmp_stat files) with ST40 GCC 4.3.4.
Local source: `<workdir>/src/kernel-vip19x3/linux-sh4-2.6.32.59_stm24_0211`.
Produced ELF: `.../vmlinux` (entry `0x80601000`, same as 2.6.23 build).

Observed on qemu-bench `-M vip1003g` (SH7751R CPU):
- Without CCN PVR/PRR values, kernel reads `CCN_PVR/PRR` as 0 (QEMU SH7751R model does not expose CCN regs; our P4 blanket stub was removed earlier) and probe falls to unknown CPU => `panic("Unknown CPU")`.
- A source-only probe hack (force STX7105 when unknown/SH7751R PRR mismatch) made kernel progress into repeated printk activity, but it entered an early loop around `detect_cpu_and_cache_system` / CPU init (trace shows repeated `detect_cpu_and_cache_system` translations).
- A QEMU CCN stub at `0xff000000` (PVR/PRR/CVR/RAMCR seeded for STx7105 cut 2.0) removed the unknown-PVR panic path, but kernel still loops early in `detect_cpu_and_cache_system` on SH7751R emulation.

Conclusion:
- `qemu-bench` needs a real ST40-300/STx7105 CPU model (or at least correct PVR/PRR/CVR/CPU feature behavior) for VIP19x3 2.6.32 kernel. MMIO stubs alone are insufficient.
- Next QEMU-side step: add ST40-300 CPU type/PVR/PRR/CVR/RAMCR support in `target/sh4` (or a dedicated STx7105 CPU variant) and keep CCN registers CPU-owned (not a blind stub).
- Next kernel-side step: once CPU identity is correct, debug next blocker from serial (current debug hook: temporary direct ASC TX write in `emit_log_char`, local only).

## QEMU CPU bring-up attempt (local, uncommitted in qemu-bench)

Local qemu-bench changes (`<workdir>/qemu/qemu-bench/qemu-src`, not committed):
- Added `st40-300` SH4 CPU type (`target/sh4/{cpu-qom.h,cpu.h,cpu.c}`) with STx7105 cut 2.0 PVR/PRR/CVR.
- Allowed `synco/icbi/prefi` for `SH_FEATURE_ST40_300` (`target/sh4/translate.c`).
- Added temporary CCN RAM stub at `0xff000000` in `hw/sh4/sti7105.c` to provide PVR/PRR/CVR/RAMCR MMIO reads.

Result:
- Previous illegal instruction (`synco` in `pmb_init`) is gone.
- New blocker: illegal instruction / bad jump during early `sh_cpu_init` (`pc` jumps to `0xbf896030`, traced to `sh_cpu_init+0x26` path), causing exception loop back to reset vector (`VBR=0`). Needs deeper ST40-300 CPU/MMU/cache/init emulation or kernel/QEMU compatibility fix.

## Milestone: VIP19x3 2.6.32 kernel boots to start_kernel (QEMU)

With local bring-up hacks (qemu-bench st40-300 CPU + CCN stub + synco/icbi allowed; kernel pmb_init skipped; clk BUG trapa patched in binary), the OSSK VIP19x3 kernel reaches Linux boot:

- `Linux version 2.6.32.59_stm24_0211 ... #10 PREEMPT`
- `Booting machvec: vip19x3`
- `KreaTV VIP19x3 board initialisation`
- `STx7105 version 1.x`
- `PVR=00909000 CVR=00110000 PRR=00009e20`
- Memory/init/IRQ setup starts (`NR_IRQS:600`)

Current next blocker (after this point):
- Clock tree failures from zeroed/stubbed clockgen (`Failed to enable clk CLKA_PLL0HS/CLKA_PLL0LS, ignoring`), then divide/exception in `clk_register` path (`__udivsi3_i4i`) leading to `Attempted to kill the idle task!`.

Needed next:
- Realistic ST40-300/STx7105 clockgen/CCN/PMB behavior in QEMU (or safe kernel-side bring-up bypasses).
- Keep PMB/clock hacks local until replaced by proper emulation.

## Clock bring-up attempt

- QEMU clockgen/lmi/emi stubs seeded with non-zero values (local hack) did not remove the crash.
- Crash remains in `clk_register -> __udivsi3_i4i` during `plat_clk_init/clk_register_table` (STx7105 clock tree assumptions vs stubbed clockgen/sysconf).
- Practical next steps:
  1. Implement minimal STx7105 clockgen A/B register semantics used by `drivers/stm/clocks/clock-stx7105.c` (or a static clock table in QEMU).
  2. Or add a temporary kernel boot option/bypass for QEMU to skip broken clock registrations while preserving ASC timer/console clocks.
  3. After clock init passes, next expected blockers: ILC/TMU/ASC IRQ wiring and PMB/MMU assumptions.

## Progress after clock-table skip hacks

With local kernel hacks (skip `clk_register_table`, null/ERR-safe clk API, fixed `calibrate_delay`, pmb skip, trapa/pad binary patches) the OSSK VIP19x3 2.6.32 kernel reaches:
- `Console: colour dummy device 80x25`
- kernel init / `swapper` pid 1 (userspace init stage reached before crash)

Current blockers are clock-subsystem side effects from skipped/broken STx7105 clocks:
- `ilc_probe -> clk_enable` (ERR clock)  (fixed by null/ERR clk_enable/disable)
- `clk_set_rate` / `stm_cpu_clk_update` crashes due to missing registered clocks

Conclusion: boot path is viable in QEMU; next proper fix is a minimal STx7105 clockgen/clock registration model in QEMU (or a controlled QEMU-only clock bypass in kernel board code).

## Clockgen register-seeding attempt

- Tried removing clock-table skip and seeding STx7105 CKGA PLL0/PLL1 with non-zero pdiv/ndiv/mdiv values in QEMU stub.
- Boot regressed to early `clk_register` divide crash (`clk_register_table/plat_clk_init`) because STx7105 clock driver expects consistent PLL/source/divider register semantics, not just non-zero fields.
- For now, the only stable bring-up path to init stage is the local clock-bypass hack + null/ERR-safe clk API.

## Fake-clock table attempt

- Tried replacing full clock-table skip with fake 100MHz clocks (generic ops/rate in `clk_register_table`).
- Still crashed early in clock registration path; STx7105 clock driver expects real parent/topology/rates derived from CKGA/CKGB.
- Stable milestone remains: bypassed clocks -> reaches init (pid 1), then clock-dependent failures.

## 2026-12-30 follow-up (session)

### QEMU/local fixes that matter
- `sti7105` clockgen A now seeded with locked/sane PLL0/1 (`0x80001001`, `0x80011001`) and power cfg (still not enough for full clock driver).
- Added RAM alias at `0x40000000` in local qemu-bench `vip1003g` machine (`__MEMORY_START` for this kernel is `0x40000000`).
- Moved initrd load offset in local qemu-bench to `0x02000000` (32MB) to avoid low-memory overwrite.
- Fixed LE boot-param writes in local qemu-bench (removed accidental BE `cpu_to_be32`).

### Kernel/initramfs bring-up findings
- Real VIP19x3 OSSK 2.6.32.59 reaches init stage (`pid 1`) with local clock bypass hacks.
- Initramfs was previously failing with `Initramfs unpacking failed: junk in compressed archive` because the cpio.gz was a multi-member gzip.
- Repacked initramfs as single-gzip cpio (`src/initramfs.cpio.gz`).
- With correct initrd mapping+size, kernel sees gzip magic (`1f 8b 08 00`) at `initrd_start=0x82000000` and unpacks initramfs (`Overmounted tmpfs`, `Freeing initrd memory`).
- Current blocker after successful unpack: kernel oops in `kernel_execve+0x6` / `init_post` when attempting to exec userspace init (`Attempted to kill init!`). Needs QEMU ST40/userspace/MMU/syscall-path debug.

### Local hack set still required (do not treat as upstream)
- Kernel: `pmb_init` skip, `clk_register_table` bypass, null/ERR-safe clk API, calibrate_delay fallback, hardcoded initrd fallback (QEMU bring-up).
- Binary patches after relink: `stm_pad_claim` -> return NULL, `init_jffs2_fs` -> return 0, `stm_afm_nand_init` -> return 0.

## Execve blocker (same session)
- Minimal static SH4 ELF `/init` (no busybox, no script) triggers same crash: `kernel_execve+0x6` / `init_post+0xec` / `Attempted to kill init!`.
- Therefore blocker is not busybox/script format; it is in kernel+QEMU ST40 exec/syscall/exception path.
- QEMU `-d int` shows trapa (syscall) then no logged follow-up exception before kernel oops reports `exception 0000`; likely ST40/QEMU exception/CPU-state bug (or missing ST40 behavior) exposed by execve return path.

## Major breakthrough: userspace executes (same session)
- Root cause of `kernel_execve` crash: local `sti7105.ccn` MMIO stub at `0xff000000` overrode SH4 core regs and returned 0 for `EXPEVT/TRA/INTEVT/...`.
- Fix (local qemu-bench): CCN stub proxies core regs from `CPUSH4State` and only hardcodes PVR/PRR/CVR IDs.
- After fix: minimal static SH4 ELF init executes in userspace (QEMU trace shows user PC `0x00400074`, SSR user mode). `execve` path works.
- Remaining userspace blockers: console/ttyAS probe in QEMU (kernel warns `unable to open an initial console`), init process exits/killed in current initramfs setup; needs proper ST ASC driver-compatible UART model and a stable busybox init flow.

## QEMU bring-up hacks still active (local)
- ST40-300 CPU bring-up (`synco/icbi/prefi` behavior workarounds), CCN/LMI/EMI/clockgen stubs.
- VIP19x3 kernel hacks: PMB skip, clock table bypass/null-safe clk, calibrate_delay fallback, forced initrd fallback, debug prints.
- Binary patches after relink: `stm_pad_claim` ret0, `init_jffs2_fs` ret0, `stm_afm_nand_init` ret0.

## Userspace signal/console status
- Minimal SH4 nostdlib loop (`bra .; nop`) executes in user mode (trace: SPC/PC around `0x00400074`, SSR user mode) but init is later killed (`Attempted to kill init!`) with no console output.
- Likely causes to debug next: QEMU SH4 user-mode/TLB/signal delivery issue, or missing console causing invisible signal diagnostics.
- Fastest next debug: QEMU gdbstub (`-s -S`) + `qemu-system-sh4` trace around user->kernel transition; also improve `stm-asc`/UART QEMU stub for real ttyAS0.

## RTE delay-slot reset-loop fix (2027-01-01, local qemu-bench)

### Symptom
With minimal initramfs (`rdinit=/init`, loop init) the VIP19x3 2.6.32.59 kernel reached init/userspace, then entered a silent reset loop.

Trace (`-d cpu,guest_errors`):
- RTE delay slot TB at `0x80608822` (nop after `rte`) with `SPC/delayed_pc=0x80721190`.
- Next TB at `0x80721190` was still marked `in rte delay slot (delayed_pc=0x80721190)`.
- CPU reset to `0xA0000000` (`sr=0x700000f0`) and boot repeated.
- No userspace `pc=0x00400074` observed in the failing trace.

### Root cause
Local SH4 RTE handling in `target/sh4/translate.c` set `TB_FLAG_DELAY_SLOT_RTE` but also set `ctx->base.is_jmp = DISAS_STOP` at the RTE instruction. This stopped translation before the RTE delay slot was translated in the same TB (unlike normal delayed branches), leaving delay-slot state inconsistent.

### Fix
In `qemu-bench/qemu-src/target/sh4/translate.c` (RTE case): remove `DISAS_STOP` and let translation continue into the delay slot instruction.

Patch saved as: `docs/research/qemu-sh4-rte-delay-slot-fix.patch`.

### Result after fix
Command:

```bash
timeout 8 <workdir>/qemu/qemu-bench/qemu-src/build/qemu-system-sh4 -M vip1003g -nographic -monitor none -serial stdio \
  -kernel <workdir>/src/kernel-vip19x3/linux-sh4-2.6.32.59_stm24_0211/vmlinux \
  -initrd <workdir>/tmp/loop-p.cpio.gz \
  -append "console=ttyAS0,115200 rdinit=/init sh_mv=vip19x3 loglevel=7"
```

Observed:
- Boot reaches `Freeing unused kernel memory: 132k freed`.
- No reset loop (`pc=0xa0000000` not seen after init in CPU trace).
- Process stays alive until timeout.

### Remaining blocker
Userspace console still not usable (`Warning: unable to open an initial console.` / no ttyAS0 output). Next step is ST ASC stub/ttyAS0 behavior or a temporary userspace-visible debug console path.

## Kernel binary patches (bring-up, temporary)

When relinking a fresh VIP19x3 2.6.32.59 vmlinux for QEMU bring-up, use `scripts/patch-vip19x3-vmlinux-bringup.py` (resolves symbols, patches vmlinux in place).

Current patches:

- `stm_pad_claim` -> return 1 (`mov #1,r0; rts; nop`; SH4 LE bytes `01 e0 0b 00 09 00`) so ASC pad-claim path does not fail on `-EBUSY`.
- `init_jffs2_fs` -> return 0 (`00 e0 0b 00 09 00`).
- `stm_afm_nand_init` -> return 0 (`00 e0 0b 00 09 00`).
- `movca.l r0,@rn` -> `mov.l r0,@rn` in executable sections (workaround for QEMU SH4 `movca.l` hang observed in memset/early bootmem).

SH4 is little-endian in this build; patch bytes must be encoded as little-endian 16-bit words.

### 2027-01-02 debug notes (this session)

- Fresh relinked+patched vmlinux hung after `Console: colour dummy device 80x25` (and buffered `pmb_init: skipped for QEMU bring-up`).
- QEMU exec trace showed loops in bootmem: first in `memset` (`movca.l` in memset), then in `__free()` (`mm/bootmem.c`) called with an inverted range (`sidx=0xb07 eidx=0xb06`, `n=0xffffffff`) which causes an unsigned loop wrap/hang.
- After adding a local guard for inverted ranges in `__free/__reserve` (debug build) boot progressed past that point but still did not reach the previous "good-ish" state (`Overmounted tmpfs` / initramfs unpack / init panic). Full bring-up source patch set is still not reconstructed.
- Reference "good-ish" log: `tmp/boot-realinit2.log` (reaches initramfs unpack, ASC driver initialized, then `Attempted to kill init!`; no usable `ttyAS0`).

### 2027-01-02 follow-up (root cause + QEMU TE fix)

**Bad `__free` range (root cause, fixed in kernel source):**
- Symptom: `__free: sidx=b07 eidx=b06 (n=ffffffff) min=40000 low=50000` after `bpa2: partition 'bigphysarea' created ...` (unsigned wrap/hang in `__free`).
- Call path: `bpa2_init()` (`mm/bpa2.c`) -> `bpa2_add_part()` returns success -> `free_bootmem(virt_to_phys(names), sizeof(*names) * names_cnt)` frees a small `alloc_bootmem()` names array (4 bytes for 1 name).
- Root cause: `free_bootmem()`/`free_bootmem_node()` compute `start=PFN_UP(addr), end=PFN_DOWN(addr+size)` and pass to `mark_bootmem()` with no empty-range guard. For a sub-page allocation with no fully covered PFN, `start > end` (inverted). `__free` then loops/hangs on unsigned range.
- Fix (kernel source): `if (start < end)` guard in `free_bootmem()` and `free_bootmem_node()` (`mm/bootmem.c`). Temporary debug range guards in `__free/__reserve` left in place for bring-up.

**QEMU ST ASC STA-bit mismatch (fixed in qemu-bench, rebuilt):**
- Symptom after bootmem fix: hang after `Console: colour dummy device 80x25` (console flush), PC stuck in `asc_console_write()` waiting for `ASC_STA_TE`.
- Cause: `qemu/qemu-bench/qemu-src/hw/sh4/sti7105.c` defined `STASC_STA_TE=(1<<8), STASC_STA_THE=(1<<5)` but STLinux driver (`drivers/serial/stm-asc.h`) expects `TE=0x0002 (bit1), THE=0x0004 (bit2), TF=0x0200 (bit9)`.
- Fix: corrected STA bits in `sti7105.c` to match driver; rebuilt `qemu-system-sh4` (`ninja -j4 qemu-system-sh4` in qemu build dir).

**Boot status after fixes (vmlinux relink + bring-up patches + fixed QEMU):**
- Reaches `console [ttyAS0] enabled`, `Unpacking initramfs...`, `Overmounted tmpfs`, `Freeing initrd memory: 2048k freed`, then `Freeing unused kernel memory: 132k freed`.
- No `__free: bogus range` observed.
- gzip initramfs note: `decompress.o`/`decompress_inflate.o` are `lib-y` (go into `lib/lib.a`), not `lib/built-in.o`; relink must use updated `lib/lib.a` (otherwise `compression method gzip not configured` despite `CONFIG_RD_GZIP=y`).
- With minimal initrd lacking `/dev/console`: `Warning: unable to open an initial console.` then boot loops/reboots after init exec attempt.
- With `/dev/console` added to minimal initrd: warning disappears, but boot still loops/reboots after `Freeing unused kernel memory` (no panic string captured in serial log) — init/userspace path still needs investigation (next step: test with known-good initramfs sized consistently with kernel initrd-size hack, or adjust hack).

**Build gotchas (local):**
- SH toolchain binaries are 32-bit and needed `libz.so.1` (`LD_LIBRARY_PATH=.../tmp/zlib32/usr/lib/i386-linux-gnu`).
- `make vmlinux` segfaulted after `SYMHASH vmlinux` / link stage in this environment, but `vmlinux`+`System.map` were produced.

## 2027-01-02 follow-up: reboot loop after "Freeing unused kernel memory" (init handoff)

### Symptom

With `tmp/vmlinux-fixed3` + `tmp/loop-p-dev.cpio` (`/init` = minimal SH4 static loop ELF, contains `/dev/console`), the kernel reaches:

- `console [ttyAS0] enabled`
- `Unpacking initramfs... initrd_start=82000000 end=82200000 first=30 37 30 37`
- `Overmounted tmpfs` / `Freeing initrd memory: 2048k freed`
- `Freeing unused kernel memory: 132k freed`

Then it immediately resets and reboots in a loop (no panic/oops text on serial). Same with/without `initrd` size forcing visible in boot params (`INITRD_START/SIZE` are zero in boot params, but `setup.c` QEMU bring-up hack forces 2MB at 0x02000000 and kernel reports `initrd_start=82000000 end=82200000`).

Command (serial visible, trace to file):

```bash
timeout 10 /home/thedayg0ne/vip1003g_work/qemu/qemu-bench/qemu-src/build/qemu-system-sh4 \
  -M vip1003g -nographic -monitor none -serial stdio \
  -kernel /home/thedayg0ne/vip1003g_work/tmp/vmlinux-fixed3 \
  -initrd /home/thedayg0ne/vip1003g_work/tmp/loop-p-dev.cpio \
  -append "console=ttyAS0,115200 rdinit=/init sh_mv=vip19x3 loglevel=7" \
  -d guest_errors,unimp,int -D /home/thedayg0ne/vip1003g_work/tmp/qemu-trace2.log
```

### Initramfs contents (confirmed)

`loop-p-dev.cpio` (SVR4 cpio, 2MB padded): `init`, `dev/console`, `dev/null`.
`init` is SH4 ELF32 LSB static, GCC (STMicroelectronics/Linux Base) 4.3.4, tiny loop:

```asm
bra .
nop
```

So init cannot exit; a reboot loop means kernel/QEMU crash/reset during/around exec handoff.

### Root cause found (first blocker): divide-by-zero in ASC baud setup

`qemu-trace2.log` (`-d guest_errors,unimp,int`) shows repeating:

- `exception 0x0e0 [addr_error]` at `pc=0x80721aba` (`__udivsi3_i4i` / `div_le128_2+0x2`), `pr=0x807556ca` (`asc_set_baud+0x4a`)
- same addr_error again from `pr=0x80751b62` (`uart_update_timeout+0x42`)
- then TLB/trapa/copy_user exceptions and reset loop

Registers at fault: `r4=0`/`r5=0` (from `asc_set_baud` path) and `r4=0x00027100`/divisor 0 (from `uart_update_timeout` path). `asc_set_baud()` computes divisor from baud/rate; with missing clock (`clk_get_rate` -> 0 in bring-up) and/or baud 0 this divides by zero. The SH software division routine triggers `addr_error`, exception handling collapses, QEMU resets.

Relevant source: `drivers/serial/stm-asc.c` (`asc_set_baud`, `asc_set_termios_cflag` calls `uart_update_timeout` unconditionally).

### Fix applied (binary, local)

Patched `tmp/vmlinux-fixed3` -> `tmp/vmlinux-fixed4` (SH4 little-endian):

- `asc_set_baud` @ `0x80755680`: `mov #0,r0; rts; nop` (skip baud programming; QEMU ASC stub ignores baud)
- `uart_update_timeout` @ `0x80751b20`: `rts; nop; nop` (skip divide-by-zero path)

This removes the `asc_set_baud/__udivsi3` addr_error crash.

### Next blocker (still present after baud fix)

After the baud fix, reboot loop remains (30 boots / 15s). New trace (`qemu-trace4.log`) shows no addr_error/illegal insn; instead repeating cycle:

- `0x040 tlb_miss` at `cmpxchg_futex_value_locked+0x4a` (`0x8063b22a`)
- `0x160 trapa` at `kernel_execve+0x4` (`0x80605864`, `r0=0xb` = execve), caller `init_post+0xec`
- `0x060 dtlb_miss_write` at `__copy_user+0x54` (`0x80721190`) from `load_elf_binary+0xe22` (`0x806bf322`), writing 3 bytes to user VA `0x7bad8fa5`
- `0x0c0 dtlb_violation_write` at same `__copy_user` PC (same VA)
- `0x140` exception, then boot resets

Interpretation: kernel reaches `kernel_execve` for `/init` and enters `load_elf_binary`; `__copy_user` faults while copying argv/env strings to user stack. First fault is TLB miss (expected), but retry becomes DTLB protection violation (write). This indicates TLB/MMU state/permissions are wrong for that user page (or QEMU TLB refill/emulation mismatch). No "Attempted to kill init!" is printed because the fault escalates into reset/double-fault behavior.

This matches the older note "execve blocker" but differs from "Major breakthrough: userspace executes" (which required CCN proxy fix in QEMU). Current QEMU source has CCN proxy code in `hw/sh4/sti7105.c` (proxies PTEH/PTEL/TTB/TEA/MMUCR/TRA/EXPEVT/INTEVT/PTEA, hardcodes PVR/CVR/PRR); rebuild was recent (`qemu-system-sh4` mtime Jan 2 05:07). Needs focused MMU/TLB debug (QEMU `-d cpu,int,guest_errors` around execve, or gdbstub) to see PTEL/PR/D-bit installed by kernel TLB miss handler.

### Status

- Serial console: `ttyAS0` enabled, output visible.
- Initramfs unpack: OK.
- `/init` handoff: reached (kernel_execve called), but crashes before stable userspace due to DTLB violation in `load_elf_binary/__copy_user`.
- Baud/ASC div-by-zero blocker: fixed in `tmp/vmlinux-fixed4`.
- `tmp/vmlinux-fixed3`: still has baud div-by-zero + execve/TLB blocker.
## 2026-01-02 follow-up: fixed5/fixed6 + minimal /init reaches userspace

### Reproduction setup (work tmp, no /tmp)
- QEMU (patched qemu-bench): `qemu/qemu-bench/qemu-src/build/qemu-system-sh4 -M vip1003g`
- Kernel fixed5: `tmp/vmlinux-fixed5-vpnmask` (fixed4 + binary VPN mask fix in `__update_tlb`)
- Kernel fixed6: `tmp/vmlinux-fixed6-nospistm` (fixed5 + temporary bypass `spi_stm_probe -> return 0`)
- Initrd (minimal): `tmp/loop-p-dev.cpio` (SVR4 cpio, `/init` = SH4 static ELF busy loop `bra .; nop`, has `/dev/console`)
- Real initramfs: `src/initramfs.cpio.gz` (537KB gzip, 1,021,440 bytes uncompressed, single-member gzip)

### Symptom seen under trace (`-d exec,nochain`)
`fixed5` and `fixed6` appeared to "hang" in a sysfs/IDA allocation cycle:
- trace tail loop: `sysfs_new_dirent -> ida_get_new_above -> idr_get_empty_slot/find_next_bit/find_next_zero_bit -> ... -> sysfs_new_dirent` repeating.
- example (fixed6, `tmp/qemu-trace-fixed6-exec.log`): `register_disk`/`kobject_add`/`sysfs_create_dir`/`create_dir` path keeps repeating; trace ends at `sysfs_new_dirent` / `ida_get_new_above`.

### Root cause (diagnosed)
Not an IDA/IDR bug and not an infinite IDA retry. The IDA call completes normally (returns a new ino; no `ida_pre_get`/`-EAGAIN` retry loop observed). The outer loop is **`loop_init()`** (`drivers/block/loop.c`, `module_init`) registering loop devices:
- with default `max_loop` unset, `loop_init()` uses `nr = 8` and does `list_for_each_entry(lo, &loop_devices, lo_list) add_disk(lo->lo_disk);`
- each `add_disk()/register_disk()` creates kobjects/sysfs dirs and emits uevents, which allocates sysfs inodes via IDA.
- under QEMU `-d exec,nochain` this is extremely slow, so boot appears stuck around/after loop/ASC init and never reaches `Freeing unused kernel memory` before timeout.

Evidence:
- `grep` on `tmp/qemu-trace-fixed6-exec.log` shows repeated `register_disk` entries and call chain `loop_init -> add_disk -> register_disk -> kobject_create_and_add -> sysfs_create_dir -> ...`.
- boot log for same traced run (`tmp/boot-fixed6-exec.log`) ends at `stm-asc.1 ... is a stm-asc` (no `loop: module loaded`, no `Freeing unused kernel memory`).
- without trace, boot reaches userspace.

### Minimal bring-up workaround
Pass `max_loop=1` on kernel cmdline (built-in `__setup("max_loop=", ...)` in `loop.c`):
`... rdinit=/init max_loop=1`
This reduces loop device registration overhead and makes trace/debug runs reach handoff quickly. (Alternative: change default in kernel source; not required once understood.)

### Proof: minimal `/init` executes in userspace (fixed5)
Command:
`timeout 60 qemu/qemu-bench/qemu-src/build/qemu-system-sh4 -M vip1003g -nographic -monitor none -serial file:tmp/boot-fixed5-maxloop1-trace.log -d exec,nochain -D tmp/qemu-trace-fixed5-maxloop1.log -kernel tmp/vmlinux-fixed5-vpnmask -initrd tmp/loop-p-dev.cpio -append "console=ttyAS0,115200 earlyprintk loglevel=8 rdinit=/init max_loop=1"`

Result:
- serial log reaches: `Freeing initrd memory: 2048k freed` ... `Freeing unused kernel memory: 132k freed` (no reboot, no kernel panic).
- exec trace tail shows stable userspace PC: `[00000000/0000000000400074/00008000/ff000200]` repeated (`grep` count 3844934 for `00400074`).
- `00400074` matches init ELF entry (`tmp/loop-p-dev.cpio` -> `/init`, SH4 static ELF, entry `0x400074`, `bra .; nop`).

Monitor check (no-trace run, fixed6/fixed5) also shows `pc=0x00400074 sr=0x00008000` (user mode), stable.

### Real initramfs attempt (`src/initramfs.cpio.gz`)
Command:
`timeout 25 ... -kernel tmp/vmlinux-fixed5-vpnmask -initrd src/initramfs.cpio.gz -append "console=ttyAS0,115200 earlyprintk loglevel=8 rdinit=/init max_loop=1"`

Result:
- QEMU boot params: `initrd=02000000+00086153` (actual file size). Kernel log still reports `initrd_start=82000000 end=82200000` (2MB) due QEMU/kernel bring-up hardcoded 2MB initrd fallback.
- Unpacks and boots to: `Overmounted tmpfs`, `Freeing initrd memory: 2048k freed`, `Freeing unused kernel memory: 132k freed`.
- Then: `Kernel panic - not syncing: Attempted to kill init!` (no userspace console output / no signal backtrace in log).
- Real `/init` is a 77KB static SH4 ELF (`Entry point 0x400100`) from `src/initramfs.cpio.gz`.

Status: minimal init reaches userspace and runs; real firmware initramfs reaches kernel handoff but init is killed (needs follow-up: capture signal/fault cause, check ttyAS0 console open path for real init, verify 2MB initrd-size hack vs actual gzip size).

### Notes
- Existing bring-up hacks/fixes remain (TLB VPN-mask fix, no-spi_stm bypass in fixed6, PMB/clock/clk API/calibrate_delay/initrd fallbacks, binary patches noted earlier).
- Do not interpret the traced IDA/sysfs pattern as an IDA allocator bug; it was loop-device sysfs registration progress under slow tracing.

## 2026-01-02 (continued): real initramfs "kill init" diagnosis + initrd-size fix

### 1) Real initramfs contents (confirmed)
- `src/initramfs.cpio.gz`: gzip, 537,049 bytes (`0x86159`) compressed, 1,021,440 bytes (`0xf9600`) uncompressed cpio (newc).
- Contains proper dev nodes: `/dev/console` (5,1), `/dev/null` (1,3), `/dev/tty` (5,0), `/dev/zero` (1,5).
- `/init` is a 77KB static SH4 ELF (`Entry 0x400100`, uClibc/static), not a script. `/init.rc` is the shell script that mounts proc/sys/devtmpfs/devpts/tmp, installs busybox applets, sets hostname/network, starts telnetd/httpd, prints banner, loops `setsid cttyhack sh` / `sh </dev/console ...`.
- `/bin/busybox` is a static SH4 ELF (stripped), `/sbin/init -> ../bin/busybox`.

### 2) Reproduction with tracing
Command (saved trace in work tmp):
`timeout 25 qemu/qemu-bench/qemu-src/build/qemu-system-sh4 -M vip1003g -nographic -monitor none -serial stdio -kernel tmp/vmlinux-fixed5-vpnmask -initrd src/initramfs.cpio.gz -append "console=ttyAS0,115200 earlyprintk loglevel=8 rdinit=/init" -d int,guest_errors,unimp,cpu_reset -D tmp/boot-realinit-trace.log`

Serial result (same as before): reaches `Overmounted tmpfs`, `Freeing initrd memory: 2048k freed`, `Freeing unused kernel memory: 132k freed`, then `Kernel panic - not syncing: Attempted to kill init!` (no signal/backtrace printed).

`-d int` trace tail (`tmp/boot-realinit-trace.log`) shows userspace `/init` executed and made syscalls (`trapa`/`expevt=0x160`, tra values 0x50/0x4c etc) at user PCs around `0x00400xxx` (uClibc startup/getuid path). Final observed event: TLB-miss exception with `pc=0x00000000 sr=0x00008001 spc=0x00400f50 ssr=0x00008000` (user mode jumped to NULL). This is consistent with userspace crashing by NULL PC (SIGSEGV) -> PID 1 killed -> panic.

### 3) Initrd-size / boot-params cause (confirmed, fixed in source)
QEMU (`hw/sh4/sti7105.c`) passes real initrd size (`initrd=02000000+00086153`) in SH boot params:
- boot params struct written to `ram_base + 0x00010000` and to `ram_base + 0x00600000` (zero-page/empty_zero_page PA for this build).
- struct layout matches kernel `arch/sh/include/asm/setup.h`: initrd_start @+0x10, initrd_size @+0x14, cmdline @+0x100.

Kernel (`arch/sh/kernel/setup.c`) was not seeing these params and used the QEMU bring-up fallback: forced initrd at `0x02000000` size `2MB` (`0x200000`). Boot log confirms fallback triggered:
`QEMU bring-up: forcing initrd at 0x2000000 size 0x200000`

Impact: kernel reserved/read 2MB while actual gzip initrd is 0x86153 bytes; extra RAM after gzip was treated as initrd tail. For gzip this is risky (trailing garbage after gzip member). For uncompressed cpio trailing zeros are harmless, but size is still wrong.

Fix applied in source:
- `arch/sh/kernel/setup.c`: print PARAM initrd values; fallback to boot params blob at PA `__MEMORY_START+0x10000` (r2d-style location QEMU already writes) when PARAM empty; use actual size/start from boot params; keep 2MB fallback only as last resort. Also fallback command line from boot params@0x10000 and append `rdinit=/init` if missing.
- `drivers/serial/stm-asc.c`: replaced unavailable `pr_warn()` with `printk(KERN_WARNING ...)` (build blocker found during rebuild).

### 4) Is initrd-size the "kill init" cause?
Tested with uncompressed real cpio (`tmp/initramfs.cpio`, exact 1,021,440 bytes, extracted from same gzip) on old `tmp/vmlinux-fixed5-vpnmask`: same `Attempted to kill init!` panic. So wrong 2MB size/garbage was **not** the direct cause of this crash.

Also tested bypassing vendor `/init`: `rdinit=/bin/sh` (busybox from real initramfs) on same kernel/initrd -> same panic. Vendor `/init` and vendor busybox both crash.

Control: minimal raw SH4 asm init (`bra .; nop`, `tmp/loop-p-dev.cpio`) executes in userspace (PC stable at entry, no panic). A nostdlib SH4 test init (no uClibc crt) also runs without panic (no console output observed via naive trapa write; needs syscall-ABI/output follow-up), while a uClibc-crt SH4 test binary (`-m4-nofpu` too) panics as "kill init".

### 5) Current diagnosis / status
- **Cause of kill-init (most likely):** incompatibility of real initramfs userspace binaries (uClibc static, vendor toolchain ABI/startup expectations) with this kernel/QEMU environment; crash manifests as NULL PC jump in userspace after early syscalls. Not caused by missing `/dev/console` node in cpio (node present) and not fixed by correct initrd size.
- **Fixed:** initrd-size/cmdline boot-param fallback in `setup.c`; stm-asc `pr_warn` build blocker.
- **Not finished in this session:** kernel relink was attempted but `sh4-motorola-linux-uclibc` ld segfaulted twice during `vmlinux` link (incremental rebuild; objects compiled, link stage crashed) - rebuilt vmlinux not produced yet. Need retry link/build in clean env or debug toolchain segfault.
- **Next steps:** (a) retry kernel link to get image with initrd-size fix; (b) determine why uClibc crt binaries fault (check SH syscall ABI/trapa vector expectations, TLS/gBR setup, FPU lazy handling under QEMU, `PERSONALITY`/`PT_GNU_STACK`/MMU fault path on return to userspace); (c) try booting real initramfs with a known-good nostdlib launcher that opens ttyAS0 and execs a compatible shell/busybox built for this exact ABI; (d) if busybox incompatible, rebuild busybox from `src/busybox-1.36.1` with matching toolchain/ABI and test.

## 2026-01-02 follow-up: relink with source fixes + NULL-jump root cause (fixed in QEMU)

### 1) Relinked vmlinux with current source fixes

`make vmlinux` segfaults at post-link/symvers stage in this env, but manual ld works with:

```bash
export LD_LIBRARY_PATH=/home/thedayg0ne/vip1003g_work/tmp/zlib_extract/usr/lib/i386-linux-gnu
cd /home/thedayg0ne/vip1003g_work/src/kernel-vip19x3/linux-sh4-2.6.32.59_stm24_0211
/home/thedayg0ne/vip1003g_work/sdk/toolchain/st40/2.1.2.1/bin/sh4-motorola-linux-uclibc-ld \
  -EL -e _stext --defsym jiffies=jiffies_64 --oformat elf32-sh-linux --build-id -o vmlinux \
  -T arch/sh/kernel/vmlinux.lds arch/sh/kernel/init_task.o arch/sh/kernel/head_32.o init/built-in.o \
  --start-group usr/built-in.o arch/sh/kernel/built-in.o arch/sh/mm/built-in.o arch/sh/boards/built-in.o \
  arch/sh/boards/mach-vip/built-in.o arch/sh/boards/mach-vip19x3/built-in.o kernel/built-in.o mm/built-in.o \
  fs/built-in.o ipc/built-in.o security/built-in.o crypto/built-in.o block/built-in.o arch/sh/lib/lib.a \
  lib/lib.a arch/sh/lib/built-in.o lib/built-in.o drivers/built-in.o sound/built-in.o firmware/built-in.o \
  arch/sh/drivers/built-in.o net/built-in.o --end-group .tmp_vmlinux.mod.o
```

Result: `vmlinux` relinked (includes current source fixes: setup.c initrd-size/cmdline boot-param fallback, bootmem `start<end` guard, stm-asc pr_warn->printk). Binary bring-up patches (stm_pad_claim/init_jffs2_fs/stm_afm_nand_init/movca.l) still need to be applied to a freshly relinked image via `scripts/patch-vip19x3-vmlinux-bringup.py`.

### 2) Real initramfs NULL-jump diagnosis (evidence)

Run (trace to file, serial to file):

```bash
timeout 25 qemu/qemu-bench/qemu-src/build/qemu-system-sh4 -M vip1003g -nographic -monitor none \
  -serial file:tmp/boot-nulljump-int.log \
  -kernel tmp/vmlinux-fixed5-vpnmask -initrd src/initramfs.cpio.gz \
  -append "console=ttyAS0,115200 earlyprintk loglevel=8 rdinit=/init max_loop=1" \
  -d int,guest_errors -D tmp/trace-nulljump-int.log
```

Observed sequence in `tmp/trace-nulljump-int.log`:
- `/init` (real initramfs, static SH4 uClibc ELF, entry 0x400100) executes in user mode.
- syscalls seen: `r3=0x2d` (brk) x2, then `r3=0xaf` (rt_sigprocmask), then `r3=0x0b` (execve) at `pc=0x004002a6 pr=0x004001fc` with `r4=0x00401c28 -> "/bin/sh"`.
- kernel handles execve (`load_elf_binary` copy_user dtlb misses), returns to userspace for busybox.
- final fault: `exception 0x040 [tlb_miss] pc=0x00000000 sr=0x00008001 pr=0x00000000 spc(stale)=0x00400f50 ssr=0x00008000 r15=0x7bb66e9c` (TEA=0).

Late in_asm+cpu trace (`tmp/trace-late2.log`) captured the actual instruction stream at return-to-user:
- `pc=0x00400f50` executes init's old memcpy epilogue (`mov.l @r15+,r10; cmp/eq r4,r0; bf.s 0x400f5a; mov.l @r15+,r9; rts; mov.l @r15+,r8`) instead of busybox entry (`mov #0,r14; mov.l @r15+,r5; ...`, busybox ELF entry=0x400f50).
- registers at 0x400f50 were fresh-execve state (`r0-r7,r9-r14,pr=0`, `r15=0x7bb66e90` user stack), so memcpy epilogue popped stack words then `rts` to `PR=0` -> fetch at 0x00000000.

### 3) Root cause

Stale QEMU soft-TLB translation survived across execve ASID switch:

- STi7105 CCN/MMU stub (`hw/sh4/sti7105.c`) proxied PTEH/PTEL/TTB/TEA/MMUCR/PTEA but did not flush QEMU soft-TLB on ASID changes (and did not proxy PTEAEX at 0x7C).
- Kernel switched mm/ASID during execve (PTEH ASID 01 -> 02). SH4 UTLB entries are ASID-tagged, but QEMU soft-TLB is not SH4-ASID-aware.
- Soft-TLB kept old VA->PA translations for `/init` text pages (vpn 0x1000/0x1004, ASID 01) and was reused after ASID switch, so busybox entry VA 0x00400f50 fetched old init physical page/code.
- This manifested as "jump to NULL after syscall/return path" because stale memcpy epilogue executed on busybox's fresh stack and returned to PR=0.

### 4) QEMU fix (local, rebuilt)

Patched qemu-bench (`qemu/qemu-bench/qemu-src`):
- `hw/sh4/sti7105.c`: proxy PTEAEX (CCN 0x7C); on MMUCR TI invalidate SH4 TLB; on PTEH/PTEAEX ASID change flush QEMU soft-TLB (avoid intermediate PTEH-VPN-only step in PTEAEX mode).
- `target/sh4/helper.c`: use effective ASID (PTEAEX fallback when PTEH ASID is 0); dedupe same-VPN/ASID UTLB entries in `cpu_load_tlb()`; tolerate duplicate-match during bring-up (log, keep first match).
- `target/sh4/cpu.h`: add `pteaex` to `CPUSH4State` and `cpu_mmu_asid()` helper.

Patch saved: `docs/research/vip19x3-qemu-sh4-asid-softtlb-flush.patch`.

Rebuilt: `ninja -C qemu/qemu-bench/qemu-src/build -j4 qemu-system-sh4`.

### 5) Result after fix / remaining blocker

After the ASID soft-TLB flush fix, the original NULL-jump (`pc=0` after memcpy epilogue / stale text page) no longer reproduces. Real initramfs now progresses past "Freeing unused kernel memory" and stays alive (no "Attempted to kill init!" panic, no immediate reboot loop).

New blocker (separate): busybox userspace enters a repeating `dtlb_violation_write` loop (same PC/VA, e.g. `pc=0x004441b2 tea=0x004b8104 asid=0xd` with RO UTLB entry), so no visible shell prompt/output on ttyAS0 yet. This needs follow-up in QEMU SH4 DTLB write-permission/COW handling (or kernel fault-path interaction).

Artifacts (work tmp):
- `tmp/trace-nulljump-int.log` (int/guest_errors, original NULL jump)
- `tmp/trace-late2.log` (late in_asm+cpu,int trace, stale memcpy epilogue evidence)
- `tmp/boot-after-fix4.log`, `tmp/trace-after-fix4.log` (post-fix run, reaches userspace, new DTLB-violation loop)

## DTLB duplicate-VPN loop fix (2026-01-02)

Symptom after ASID soft-TLB fix: kernel reached `Freeing unused kernel memory: 132k freed`, then userspace looped forever on `dtlb_violation_write` (no ttyAS0 output).

- Fault: `pc=0x004441b2 tea=0x004b8104 asid=0xd` repeating (`tmp/trace-after-fix4.log`, 280 dtlb_violation_write total, tight loop at tail).
- Root cause: stale duplicate UTLB entry with malformed VPN low bit (`utlb[5] vpn=12e1 pr=2 d=1`) coexisted with correct RW entry (`utlb[26] vpn=12e0 pr=3 d=1`) for same 4K page. `find_tlb_entry()` masked by size (both matched), multiple-hit tolerance kept first (stale) entry; `cpu_load_tlb()` dedup missed it because it compared raw VPNs.
- Fix (`target/sh4/helper.c`, cumulative patch `vip19x3-qemu-sh4-mmu-bringup.patch`): normalize VPN by page size on `ldtlb` and invalidate duplicates by normalized page base + ASID/shared.

Evidence after rebuild (`tmp/trace-fix5-int.log`, same kernel/initrd/cmdline): 125 `dtlb_violation_write` total, no loop; tail shows userspace `trapa` syscalls (`r3=4 write`, `r3=5 open`, busybox/init). Boot remains alive past `Freeing unused kernel memory`.

Remaining blocker: real vendor `/init` executes (syscalls observed) but produces no visible ttyAS0 output yet; needs console/tty/userspace environment debug (separate from DTLB fault).
