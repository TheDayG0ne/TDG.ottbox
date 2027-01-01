# SDK/Toolchain manifest — Rostelecom / Promsvyaz IPTV RT STB HD Standard

## Основной путь

- Infomir STB SDK (STM branch) + STLinux SH4 toolchain

## Ссылки

- https://manual.trudmore.ru/stb-rostelekom
- https://soft.infomir.com/stb/archive

## Примечания

Treat as MAG250-compatible unless dump proves otherwise.

## Что скачать/собрать (чеклист)

- [ ] Определить точный SoC/ревизию платы
- [ ] Получить UART boot log
- [ ] Снять дамп flash/разделов
- [ ] Скачать/подготовить toolchain
- [ ] Скачать SDK/BSP/ядро (если доступно)
- [ ] Собрать минимальный userspace (busybox/httpd) или порт daemon
- [ ] Поднять TDG.ottbox UI + API
