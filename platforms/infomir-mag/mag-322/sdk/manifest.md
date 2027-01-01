# SDK/Toolchain manifest — Infomir MAG322

## Основной путь

- Infomir STB SDK (Broadcom branch)

## Ссылки

- https://soft.infomir.com/mag322/release/
- https://wiki.infomir.eu/eng/set-top-box/stb-linux-webkit/mag322-324-349-351
- https://github.com/Nepose/MAG_Software_Portal

## Примечания

Use Broadcom branch of Infomir operator utilities; kernel signing scripts in SDK.

## Что скачать/собрать (чеклист)

- [ ] Определить точный SoC/ревизию платы
- [ ] Получить UART boot log
- [ ] Снять дамп flash/разделов
- [ ] Скачать/подготовить toolchain
- [ ] Скачать SDK/BSP/ядро (если доступно)
- [ ] Собрать минимальный userspace (busybox/httpd) или порт daemon
- [ ] Поднять TDG.ottbox UI + API
