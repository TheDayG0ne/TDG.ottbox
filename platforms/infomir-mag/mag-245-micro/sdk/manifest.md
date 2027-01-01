# SDK/Toolchain manifest — Infomir MAG245 / MAG245 Micro

## Основной путь

- Infomir STB SDK / Operator Utilities

## Ссылки

- https://wiki.infomir.eu/eng/set-top-box/for-developers/stb-linux-webkit/customization/operator-utilities-and-instructions-for-building-stb-software-image
- https://soft.infomir.com/stbsdk/
- https://github.com/Nepose/MAG_Software_Portal

## Примечания

Infomir SDK is Linux 32-bit oriented (Ubuntu i386 recommended by docs). Use Nepose/MAG_Software_Portal for reproducible tooling.

## Что скачать/собрать (чеклист)

- [ ] Определить точный SoC/ревизию платы
- [ ] Получить UART boot log
- [ ] Снять дамп flash/разделов
- [ ] Скачать/подготовить toolchain
- [ ] Скачать SDK/BSP/ядро (если доступно)
- [ ] Собрать минимальный userspace (busybox/httpd) или порт daemon
- [ ] Поднять TDG.ottbox UI + API
