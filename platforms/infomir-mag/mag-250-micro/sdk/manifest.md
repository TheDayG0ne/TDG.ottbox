# SDK/Toolchain manifest — Infomir MAG250 Micro

## Основной путь

- Infomir STB SDK (STM branch) + STLinux SH4 toolchain

## Ссылки

- https://soft.infomir.com/stb/archive
- https://wiki.infomir.eu/eng/set-top-box/stb-linux-webkit/mag250
- https://github.com/Nepose/MAG_Software_Portal

## Примечания

STM/STi7105 image flow in Infomir SDK (`stm/` dir). SH4 cross-toolchain required.

## Что скачать/собрать (чеклист)

- [ ] Определить точный SoC/ревизию платы
- [ ] Получить UART boot log
- [ ] Снять дамп flash/разделов
- [ ] Скачать/подготовить toolchain
- [ ] Скачать SDK/BSP/ядро (если доступно)
- [ ] Собрать минимальный userspace (busybox/httpd) или порт daemon
- [ ] Поднять TDG.ottbox UI + API
