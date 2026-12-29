# TDG.ottbox

Кастомная прошивка/интерфейс **TDG.ottbox** для:
- **Motorola/Arris VIP1003G** (STi7105 / ST40 SH4) — цель для QEMU/устройства;
- **Generic x86_64** (план/скелет сборки) — образ диска и установочный ISO.

> Репозиторий переименован из `vip1003g-firmware` в `TDG.ottbox`.

## Что уже есть

- `webui/` — веб-панель управления и экранный интерфейс (TDG.ottbox UI).
- `docs/` — заметки по сборке ядра/initramfs и формату прошивки.
- `build/` — скрипты упаковки артефактов.

## Структура (Buildroot-based, в разработке)

- `buildroot-external/` — внешний BR2_EXTERNAL для Buildroot.
  - `configs/` — дефконфиги целей.
  - `board/vip1003g/` — файлы/оверлеи для VIP1003G (QEMU/SH4).
  - `board/generic-x86_64/` — файлы/оверлеи для Generic x86_64.
  - `package/tdg-webui/` — пакет установки web UI в rootfs.
- `scripts/` — скрипты сборки.

## Цели сборки (план)

| Цель | Архитектура | Формат | Статус |
|---|---|---:|---|
| `vip1003g_qemu_defconfig` | SH4 (ST40) | kernel + initramfs/rootfs (QEMU) | скелет |
| `tdgottbox_x86_64_defconfig` | x86_64 | `.img` + `.iso` (BIOS/UEFI) | скелет |
| `tdgottbox_x86_defconfig` | i686 (IA32/x86) | `.img` + `.iso` (BIOS) | скелет |
| `tdgottbox_aarch64_defconfig` | ARM64 | `.img` | скелет |
| `tdgottbox_armv7_defconfig` | ARMv7 | `.img` | скелет |

> x86_64/x64 — одно и то же семейство; x86/IA32 — 32-bit x86. Универсальный один образ для x86 и ARM невозможен; универсальный ISO возможен для BIOS+UEFI в рамках одной архитектуры.

## Быстрый старт (скелет)

```bash
# 1) получить Buildroot
./scripts/fetch-buildroot.sh

# 2) собрать цель
./scripts/build.sh tdgottbox_x86_64_defconfig

# VIP1003G (QEMU/SH4) — потребуются STLinux kernel/headers или совместимая конфигурация
./scripts/build.sh vip1003g_qemu_defconfig
```

## VIP1003G / STi7105

Для VIP1003G используется SH4/ST40 тулчейн и STLinux-ядро (см. `docs/`). Buildroot используется как система сборки rootfs/userspace; ядро для STi7105 пока берётся из STLinux/проверенных сборок.

## Лицензия

TBD.
