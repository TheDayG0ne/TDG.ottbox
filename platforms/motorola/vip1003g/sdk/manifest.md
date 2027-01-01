# SDK/Toolchain manifest — Motorola VIP1003G / VIP 1003 G

## Основной путь

- STLinux SH4 / Motorola KreaTV SDK (local) + ST40 toolchain

## Ссылки

- https://github.com/TheDayG0ne/stlinux-linux-2.6.23.17
- https://github.com/TheDayG0ne/qemu-bench

## Примечания

Use local SDK/toolchain in workdir (see repo docs). ST40 toolchain binaries: sh4-motorola-linux-uclibc-*.

## Что скачать/собрать (чеклист)

- [ ] Определить точный SoC/ревизию платы
- [ ] Получить UART boot log
- [ ] Снять дамп flash/разделов
- [ ] Скачать/подготовить toolchain
- [ ] Скачать SDK/BSP/ядро (если доступно)
- [ ] Собрать минимальный userspace (busybox/httpd) или порт daemon
- [ ] Поднять TDG.ottbox UI + API
