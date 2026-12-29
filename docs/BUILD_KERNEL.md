# VIP1003G (STi7105 / vip19x3) SH4 Linux kernel build

## Status

**Built successfully** (vmlinux + zImage).

- Kernel source: `src/kernel/opt/STM/STLinux-2.3/devkit/sources/kernel/linux-sh4-2.6.23.17_stm23_A27` (STLinux 2.6.23.17_stm23_A27, ST40/STi7105)
- Config: `sdk/kreatv-kit-oss_4.2_st40/base/3pp/linux-st710x/kernel-vip19x3.config` (copied as `.config`)
- Toolchain: `sdk/toolchain/st40/2.1.2.1/bin/sh4-motorola-linux-uclibc-` (gcc 4.3.4, STLinux 2.1 cross toolchain)
- Host tools: system gcc 14.2.0 / GNU make 4.4.1 (with small compatibility fixes, see below)
- Output dir: `src/kernel-out/`

## Artifacts

| File | Description |
|---|---|
| `src/kernel-out/vmlinux` | SH4 ELF kernel (3.0M), **preferred for QEMU** |
| `src/kernel-out/zImage` | Compressed SH4 boot image (1.3M, `arch/sh/boot/zImage`) |
| `src/kernel-out/System.map` | Kernel symbol map |
| `src/kernel-out/config` | Built `.config` (vip19x3) |
| `src/kernel-out/oldconfig.log` | `make oldconfig` log |
| `src/kernel-out/build_vmlinux.log` | vmlinux build log |
| `src/kernel-out/build_zimage.log` | zImage build log |

Kernel ELF info (`vmlinux`):
- `ELF 32-bit LSB executable, Renesas SH, version 1 (SYSV), statically linked`
- Entry point: `0x80601000`
- Flags: `0x36, st40-300`

Config confirms: `CONFIG_BLK_DEV_INITRD=y`, `CONFIG_SERIAL_ST_ASC=y`, `CONFIG_SERIAL_ST_ASC_CONSOLE=y` (ttyAS0).

## Exact build commands

All commands run from `/home/thedayg0ne/vip1003g_work` (no `/tmp` used).

```sh
# 0) Prepare build dir (copy source; keep original clean)
mkdir -p src/kernel-out src/kernel-build
cp -a src/kernel/opt/STM/STLinux-2.3/devkit/sources/kernel/linux-sh4-2.6.23.17_stm23_A27 \
      src/kernel-build/linux-sh4

# 1) Environment
export PATH=/home/thedayg0ne/vip1003g_work/sdk/toolchain/st40/2.1.2.1/bin:$PATH
export LD_LIBRARY_PATH=/home/thedayg0ne/vip1003g_work/tmp/zlib_extract/usr/lib/i386-linux-gnu:${LD_LIBRARY_PATH:-}

# 2) Config
cd src/kernel-build/linux-sh4
cp /home/thedayg0ne/vip1003g_work/sdk/kreatv-kit-oss_4.2_st40/base/3pp/linux-st710x/kernel-vip19x3.config .config

# 3) Compatibility fixes required for host make 4.4.1 + gcc 14.2 (target compiler unchanged)
#    3a. GNU make 4.x rejects mixed implicit/normal rules in 2.6.23 Makefile.
#        Split "config %config:" and "/ %/:" rules:
python3 - <<'PY'
path='Makefile'
s=open(path).read()
old = """config %config: scripts_basic outputmakefile FORCE
\t$(Q)mkdir -p include/linux include/config
\t$(Q)$(MAKE) $(build)=scripts/kconfig $@"""
new = """config: scripts_basic outputmakefile FORCE
\t$(Q)mkdir -p include/linux include/config
\t$(Q)$(MAKE) $(build)=scripts/kconfig $@
%config: scripts_basic outputmakefile FORCE
\t$(Q)mkdir -p include/linux include/config
\t$(Q)$(MAKE) $(build)=scripts/kconfig $@"""
assert old in s
s=s.replace(old, new)
old2 = """# Modules
/ %/: prepare scripts FORCE
\t$(Q)$(MAKE) KBUILD_MODULES=$(if $(CONFIG_MODULES),1) \\
\t$(build)=$(build-dir)"""
new2 = """# Modules
/: prepare scripts FORCE
\t$(Q)$(MAKE) KBUILD_MODULES=$(if $(CONFIG_MODULES),1) \\
\t$(build)=$(build-dir)
%/: prepare scripts FORCE
\t$(Q)$(MAKE) KBUILD_MODULES=$(if $(CONFIG_MODULES),1) \\
\t$(build)=$(build-dir)"""
assert old2 in s
s=s.replace(old2, new2)
open(path,'w').write(s)
print('ok')
PY

# 4) oldconfig (non-interactive)
yes "" | make ARCH=sh CROSS_COMPILE=sh4-motorola-linux-uclibc- \
  HOSTCC=gcc HOSTCFLAGS='-O2 -fcommon' oldconfig

# 5) Build
make -j4 ARCH=sh CROSS_COMPILE=sh4-motorola-linux-uclibc- \
  HOSTCC='gcc -fcommon' HOSTCFLAGS='-O2 -fcommon -Wall' vmlinux

make -j4 ARCH=sh CROSS_COMPILE=sh4-motorola-linux-uclibc- \
  HOSTCC='gcc -fcommon' HOSTCFLAGS='-O2 -fcommon -Wall' zImage
```

Notes on fixes:
- `HOSTCC='gcc -fcommon'` / `HOSTCFLAGS='-O2 -fcommon'`: needed because host gcc 14 defaults to `-fno-common` and is stricter than the gcc this 2.6.23 kernel was written for (host-side kernel scripts only; target code is compiled by the SH4 gcc 4.3.4 cross compiler).
- The Makefile mixed-rule patch is required for GNU make >= 3.82/4.x; it does not change build semantics.
- `LD_LIBRARY_PATH=.../tmp/zlib_extract/usr/lib/i386-linux-gnu` is the supplied 32-bit libz workaround for the 32-bit ST40 toolchain binaries.

## How to boot in QEMU (vip1003g)

The `vip1003g` QEMU machine (`hw/sh4/sti7105.c`) loads kernels as: uImage, then ELF (little/big-endian SH), then raw image. It places initrd at RAM+`0x01800000`, boot params at RAM+`0x00010000`, and sets the SH boot command line. Default console: `ttyAS0,115200`.

Use the **ELF `vmlinux`** (QEMU will use the ELF entry point `0x80601000` / P2 alias):

```sh
cd /home/thedayg0ne/vip1003g_work

./qemu/qemu-bench/qemu-src/build/qemu-system-sh4 -M vip1003g -nographic \
  -kernel src/kernel-out/vmlinux \
  -initrd src/initramfs.cpio.gz \
  -append "console=ttyAS0,115200 earlyprintk loglevel=8 rdinit=/init"
```

Notes:
- `-initrd` points at the existing initramfs: `src/initramfs.cpio.gz`.
- `rdinit=/init` is explicit; the initramfs also contains `/init` so the kernel should pick it up even without it, but being explicit is safer.
- The QEMU machine warns that `-dtb` is not wired for SH boot params (it can be ignored).
- `zImage` is also available (`src/kernel-out/zImage`); if used as a raw image QEMU loads it to RAM+`0x00800000` and jumps there — prefer `vmlinux` ELF unless you specifically need the compressed image.
- Serial console is ST ASC on `ttyAS0` at MMIO `0xFD031000` (as modeled by QEMU).

## Blockers / caveats

- No blocking build errors encountered. The only build-system issues were host-tool compatibility (make 4.x mixed rules, gcc 14 `-fcommon`) and both were fixed minimally as above.
- Runtime/boot was not executed as part of this build step (QEMU boot test is separate). The image is the correct target/config (vip19x3 / STi7105 ST40-300) and matches the QEMU `vip1003g` loader/console expectations.
- The source used is the already-extracted STLinux A27 tree; OSSK patches in `sdk/.../linux-st710x/patches/` were not re-applied (the RPM/source appears to already be the patched ST baseline).
