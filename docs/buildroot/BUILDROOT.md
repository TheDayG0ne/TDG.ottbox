# TDG.ottbox on Buildroot

This repository uses a Buildroot **BR2_EXTERNAL** tree (`buildroot-external/`).

## Why Buildroot

- Reproducible rootfs/userspace builds.
- Easy target configs for multiple architectures.
- Fits embedded firmware (VIP1003G/SH4) and generic x86 images.

## VIP1003G (STi7105 / SH4) note

VIP1003G needs an STLinux/ST40-compatible kernel (2.6.23.x STi7105 patches) for real hardware/QEMU-ST40 bring-up. The Buildroot config here provides a rootfs/userspace base; kernel is built separately (see `docs/BUILD_KERNEL.md`) until a BR2_LINUX_KERNEL config for STLinux is integrated.

## Generic images

- `tdgottbox_x86_64_defconfig`: x86_64 image/ISO target (BIOS + UEFI planned via GRUB2).
- `tdgottbox_x86_defconfig`: IA32/i686 BIOS target.
- `tdgottbox_aarch64_defconfig`: ARM64 image.
- `tdgottbox_armv7_defconfig`: ARMv7 image.

A single binary image cannot support both x86 and ARM. BIOS+UEFI can be combined for one x86 architecture.
