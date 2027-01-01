# SDK/Toolchain manifest — Zyxel STB-1001S

## Основной путь

- Vendor SDK / embedded Linux toolchain (TBD)

## Ссылки

- https://www.manualslib.com/manual/200610/Zyxel-Communications-Stb-1001s.html
- http://telecomsite.ru/news/nets/477

## Примечания

Need board dump/UART to identify exact SoC and toolchain.

## Что скачать/собрать (чеклист)

- [ ] Определить точный SoC/ревизию платы
- [ ] Получить UART boot log
- [ ] Снять дамп flash/разделов
- [ ] Скачать/подготовить toolchain
- [ ] Скачать SDK/BSP/ядро (если доступно)
- [ ] Собрать минимальный userspace (busybox/httpd) или порт daemon
- [ ] Поднять TDG.ottbox UI + API
