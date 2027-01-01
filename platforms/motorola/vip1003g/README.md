# Motorola VIP1003G / VIP 1003 G

Основная референсная STB-платформа TDG.ottbox в этом репозитории.

- Статус: `active (QEMU bring-up)`
- Алиасы: Motorola STB VIP1003G, Motorola VIP 1003 G
- SoC/CPU: STi7105 / ST40 SH4
- RAM/Storage: 256 MB / NAND (TBD)
- Стоковая ОС: Linux 2.6.23 (KreaTV/STLinux)
- Видео: HD

## Где в репозитории

- Buildroot board: `buildroot-external/board/vip1003g/`
- Buildroot config: `buildroot-external/configs/vip1003g_defconfig`
- Ядро/bring-up: `docs/BUILD_KERNEL.md`, `docs/research/BOOT_DEBUG_QEMU.md`
- QEMU запуск: `scripts/run-qemu-vip1003g.sh`
- Web UI: `webui/`

## SDK / Toolchain

**STLinux SH4 / Motorola KreaTV SDK (локально) + ST40 toolchain**

- Локальный toolchain: `/home/thedayg0ne/vip1003g_work/sdk/toolchain/st40/2.1.2.1/bin` (`sh4-motorola-linux-uclibc-*`)
- VIP19x3 kernel source (локально): `/home/thedayg0ne/vip1003g_work/src/kernel-vip19x3/...`
- QEMU: `/home/thedayg0ne/vip1003g_work/qemu/qemu-bench/` (модель `vip1003g`)

См. также: `sdk/manifest.md`.
