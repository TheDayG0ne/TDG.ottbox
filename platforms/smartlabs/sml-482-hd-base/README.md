# SmartLabs SML-482 HD Base

Заготовка TDG.ottbox для **SML-482 HD Base**.

- Статус: `draft`
- Алиасы: SML-482
- SoC/CPU: Broadcom BCM7230/BCM7231 (SMP867x family, MIPS) / BMIPS4380 dual-thread (MIPS32)
- RAM/Storage: 512 MB DDR3 / 256 MB NAND + 8 MB SPI boot
- Стоковая ОС: Linux 2.6.37 (STBlinux)
- Видео: HD 1080p

## SDK / Toolchain

**Broadcom STB toolchain / stbgcc-4.5.3-1.3**

Cross-compiler: stbgcc-4.5.3-1.3 (mipsel). CFE bootloader. SDK not publicly redistributed; use generic mipsel-linux-musl/gnu or Broadcom STB GCC if available.

Ссылки/источники:
- https://github.com/sw3nlab/sml482hd
- https://github.com/kilobyt1/sml482-gentoo
- https://4pda.to/forum/index.php?showtopic=608071

См. также: `sdk/manifest.md`.
