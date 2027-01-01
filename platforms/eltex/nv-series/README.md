# Eltex STB (заготовки)

Заготовки TDG.ottbox для TV-приставок Eltex (NV series), от ранних моделей до NV-511.

> Статус: scaffold/профили. Полная аппаратная поддержка зависит от конкретной модели (SoC, bootloader, NAND/eMMC, Wi‑Fi/BT, DRM/плеер). Здесь фиксируются профили, источники и точки интеграции.

## Что есть

- `profiles/*.yaml` — профили моделей (известные параметры + поля для bring-up).
- `docs/` — заметки по линейке и чеклист портирования.
- `scripts/new-profile.sh` — создать профиль для новой модели.

## Линейка (покрытие)

| Модель | Статус профиля | ОС (сток) | Примечание |
|---|---|---|---|
| NV-100 | draft | Linux | ранняя модель, Sigma/FullHD |
| NV-101 | draft | Linux | вариант линейки NV-10x |
| NV-102 | draft | Linux | Sigma 8675, 512MB/512MB |
| NV-300 | draft | Linux | Broadcom BCM7230, 1GB/512MB |
| NV-310 / NV-310-Wac | draft | Android 4.2 | Wi-Fi 2.4/5GHz (Wac) |
| NV-501 | draft | Android 4.4 | Realtek RTD1195, 1GB/4GB |
| NV-501-Wac | draft | Android 4.4 | RTD1195 + Wi-Fi ac |
| NV-510 / NV-510-WB | draft | Android 7.1 | 2GB/8GB, 4Kp60, BT (WB) |
| NV-502 | placeholder | Android (TBD) | слот по запросу (требует подтверждения параметров) |
| NV-511 | placeholder | TBD | слот по запросу (требует подтверждения параметров) |

## Android-модели (NV-310/501/510...)

Для Android-приставок можно использовать общий fullscreen WebView-клиент:

- `platforms/_generic/android-webapp/` — Android WebView оболочка (открывает TDG.ottbox UI).

## Общий план портирования TDG.ottbox

1. Идентифицировать SoC/плату/bootloader (`cat /proc/cpuinfo`, UART log, bootloader env).
2. Снять дампы разделов (boot/recovery/system/data/misc/env) и сохранить checksum.
3. Определить путь запуска UI (Android app / Linux framebuffer / browser/webview).
4. Поднять `tdg-ottboxd` (HTTP API + web UI) в userspace.
5. Подключить плеер/режимы TV/Player/Kiosk к локальному API.
6. Упаковать установку (APK/pm install, init.d/service, update.zip/ручная установка).

## Безопасность

Не прошивать неизвестный образ без UART/бэкапа. Для EOL-устройств сначала dump + проверка разделов.
