# TDG.ottbox

**TDG.ottbox** — кастомная прошивка/интерфейс для STB-приставок (особенно EOL-устройств, у которых поддержка производителя/провайдера завершена).

Текущие цели:
- **STB/EOL-приставки** (в т.ч. Motorola/Arris VIP1003G, STi7105/ST40/SH4) — QEMU + реальное железо.
- **Generic x86_64 / x86 (IA32)** — образы/ISO для ПК.
- **Raspberry Pi (ARM 32-bit / ARM64)** — отдельные таргеты.
- **ARMv7 / AArch64 (generic)** — базовые таргеты.
- **Apple TV 3 (jailbroken)** — полноэкранный интерфейс/сервис (как Kodi, свой UI).

Репозиторий: https://github.com/TheDayG0ne/TDG.ottbox

## Возможности (текущий UI)

- Веб-панель управления (режимы ТВ / Плеер / Киоск, сеть, система, логи).
- Экранный интерфейс (TV UI) с управлением пультом, меню настроек, погодой, статусом.
- Брендинг: `TheDayG0ne` / `TDG.ottbox`.

## Структура репозитория

```text
.
├── webui/                  # Web UI + TV UI (статические файлы)
├── buildroot-external/     # BR2_EXTERNAL для Buildroot
│   ├── configs/            # defconfig-ы таргетов
│   ├── board/              # overlay/файлы плат
│   └── package/tdg-webui/  # пакет установки webui в rootfs
├── scripts/                # сборка/загрузка Buildroot
├── build/                  # упаковка артефактов
├── docs/                   # заметки по платформе/сборке
├── AGENTS.md               # инструкции для coding-агентов
├── CLAUDE.md               # инструкции для Claude Code
└── COPILOT.md              # инструкции для GitHub Copilot
```

## Сборка (Buildroot)

Требования: Linux host, стандартные пакеты для Buildroot (`gcc`, `make`, `rsync`, `bc`, `cpio`, `file`, `python3`, и т.д.).

```bash
# 1. Скачать Buildroot
./scripts/fetch-buildroot.sh

# 2. Собрать выбранный таргет
./scripts/build.sh tdgottbox_x86_64_defconfig
```

Артефакты появляются в `output/<defconfig>/images/`.

## Таргеты

| Defconfig | Архитектура | Платформа | Примечание |
|---|---|---|---|
| `vip1003g_qemu_defconfig` | SH4 (ST40) | VIP1003G / QEMU | rootfs/userspace; ядро STLinux собирается отдельно |
| `tdgottbox_x86_64_defconfig` | x86_64 | Generic PC | GRUB2 BIOS+UEFI цель (ISO/IMG) |
| `tdgottbox_x86_defconfig` | i686 (IA32/x86) | Generic PC | BIOS |
| `tdgottbox_rpi_aarch64_defconfig` | ARM64 (AArch64) | Raspberry Pi 3/4/5 (64-bit) | 64-bit ARM |
| `tdgottbox_rpi_armhf_defconfig` | ARMv7 (32-bit) | Raspberry Pi 2/3/4 (32-bit) | 32-bit ARM |
| `tdgottbox_aarch64_defconfig` | AArch64 | Generic ARM64 | базовый образ |
| `tdgottbox_armv7_defconfig` | ARMv7 | Generic ARM | базовый образ |

> Примечания: `x86_64` и `x64` — одно семейство. `x86`/`IA32` — 32-bit x86. Один бинарный образ для x86 и ARM невозможен; BIOS+UEFI можно объединять в рамках одной x86-архитектуры.

## VIP1003G

- Платформа: STi7105 (ST40/SH4), VIP1003G (KreaTV).
- Ядро: STLinux 2.6.23.17 (см. `docs/BUILD_KERNEL.md`).
- QEMU: ветка/PR в qemu-bench (модель `vip1003g`).
- Формат прошивки и заметки: `docs/FIRMWARE_FORMAT.md`.

## Apple TV 3 (jailbroken)

Каркас сервиса/приложения для jailbroken Apple TV 3 (AppleTV3,1/3,2): `platforms/apple/appletv3/` (daemon + HTTP API + on-screen skeleton + launchd + packaging).

## Платформы

Индекс: `platforms/README.md`. SDK/тулчейны: `sdks/README.md`.

- Apple TV 3: `platforms/apple/appletv3/`
- Eltex NV: `platforms/eltex/nv-series/`
- SmartLabs SML: `platforms/smartlabs/`
- Infomir MAG: `platforms/infomir-mag/`
- Amino AmiNET: `platforms/amino/`
- Zyxel: `platforms/zyxel/`
- Motorola VIP1003G: `platforms/motorola/vip1003g/`
- Huawei EC6108V9: `platforms/huawei/ec6108v9/`
- Sagemcom: `platforms/sagemcom/`
- Intex: `platforms/intex/`
- Ростелеком/Promsvyaz: `platforms/rostelecom/`
- Generic Android WebApp: `platforms/_generic/android-webapp/`

## Разработка

- Web UI можно открыть локально:
  ```bash
  cd webui && python3 -m http.server 8080
  ```
- Не хранить в репозитории локальные пути, приватные данные и большие артефакты сборки.
- Для изменений UI: сохранять бренд `TheDayG0ne` и название `TDG.ottbox`.

## Статус

Проект в активной разработке. Базовая проверка STB-платформ идёт через QEMU/эмуляцию (без реального железа).
