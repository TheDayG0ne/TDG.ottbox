# SDK/Toolchain manifest — Sagemcom DIW387 UHD

## Основной путь

- Android TV / vendor BSP (operator/NDA)

## Ссылки

- https://usermanual.wiki/Sagemcom-Broadband/DIW387

## Примечания

Identify exact chipset/bootloader via UART/dump. Use generic Android WebApp shell for UI experiments.

## Что скачать/собрать (чеклист)

- [ ] Определить точный SoC/ревизию платы
- [ ] Получить UART boot log
- [ ] Снять дамп flash/разделов
- [ ] Скачать/подготовить toolchain
- [ ] Скачать SDK/BSP/ядро (если доступно)
- [ ] Собрать минимальный userspace (busybox/httpd) или порт daemon
- [ ] Поднять TDG.ottbox UI + API
