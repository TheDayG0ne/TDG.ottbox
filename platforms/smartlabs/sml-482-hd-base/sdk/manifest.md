# SDK/Toolchain manifest — SmartLabs SML-482 HD Base

## Основной путь

- Broadcom STB toolchain / stbgcc-4.5.3-1.3

## Ссылки

- https://github.com/sw3nlab/sml482hd
- https://github.com/kilobyt1/sml482-gentoo
- https://4pda.to/forum/index.php?showtopic=608071

## Примечания

Cross-compiler: stbgcc-4.5.3-1.3 (mipsel). CFE bootloader. SDK not publicly redistributed; use generic mipsel-linux-musl/gnu or Broadcom STB GCC if available.

## Что скачать/собрать (чеклист)

- [ ] Определить точный SoC/ревизию платы
- [ ] Получить UART boot log
- [ ] Снять дамп flash/разделов
- [ ] Скачать/подготовить toolchain
- [ ] Скачать SDK/BSP/ядро (если доступно)
- [ ] Собрать минимальный userspace (busybox/httpd) или порт daemon
- [ ] Поднять TDG.ottbox UI + API
