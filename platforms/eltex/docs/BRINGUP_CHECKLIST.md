# Eltex bring-up checklist

## 1. Идентификация

- Фото платы/наклейки/разъёмов.
- UART boot log (полный).
- `cat /proc/cpuinfo`, `cat /proc/mtd`, `lsblk`, `dmesg`, `mount`.
- Версия стоковой прошивки/bootloader.

## 2. Бэкап

- Полный дамп флеша (NAND/eMMC/SPI) до экспериментов.
- Отдельно: bootloader env, kernel, rootfs, userdata.
- SHA256 для каждого дампа.

## 3. TDG.ottbox интеграция

- Запуск `tdg-ottboxd` на устройстве.
- Web UI доступен по IP:8080.
- Проверка `/api/status`, `/api/mode`, `/api/player/play|stop`.
- Привязка локального плеера (через `TDG_PLAYER_CMD` / platform service).

## 4. Установка

- Предпочтительно обратимая установка (без перезаписи bootloader).
- Документировать rollback.
- Для Android: APK/service + автозапуск.
- Для Linux: init script + бинарник + webui.
