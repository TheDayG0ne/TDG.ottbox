# Research / firmware notes

Исходные дампы (локально, не в git): `/home/thedayg0ne/vip1003g_work/firmware_dumps/`

Разбор (локально): `/home/thedayg0ne/vip1003g_work/firmware_analysis/`

## Файлы

- `lircd.vip19x3.conf` — LIRC конфиг пультов (Rostelecom/SmartLabs/Promsvyaz) из дампа.
- `branding.conf` — branding/env из CramFS branding.
- `splash-720x576.cfg` — конфиг splash (fbsplash).
- `../HARDWARE.md` — сводка по HW/загрузке/стеку.
- `FIRMWARE_INVENTORY.md` — инвентарь дампов.
- `HW_SERVICES_MAP.md` — карта сервисов/переменных/интерфейсов.

## Что важно помнить

- Реальное управление A/V на VIP19x3 идёт через STAPI/EMBX/companion (STLinux), не через mainline DRM/V4L2.
- Для QEMU/TDG.ottbox используем собственный userspace/web UI; STAPI-совместимость — отдельный трек для реального железа.
