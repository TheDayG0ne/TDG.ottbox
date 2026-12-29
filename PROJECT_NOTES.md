# VIP1003G Custom Firmware Workspace

Цель: кастомная прошивка для Motorola/Arris VIP1003G (STi7105 / SH4) + веб-интерфейс в стиле https://testsite.tdgx.ru.

## Структура
- `research/` — собранная информация по железу, загрузке, прошивкам, ссылкам
- `sdk/` — SDK/тулчейны (STLinux/ST40)
- `firmware/` — стоки/дампы/артефакты прошивок
- `src/` — исходники нашей прошивки/компонентов
  - `src/webui/` — веб-интерфейс (статический прототип)
- `qemu/` — интеграция с OpenIPC/qemu-bench / заметки по эмуляции
- `docs/` — документация
- `web/` — референс дизайна сайта (CSS/исходники)

## Ключевые факты (из Habr 1098346)
- SoC: STi7105 (SH4/ST40 CPU + ST231 декодер)
- RAM: 256 MB, питание 12V/1A, HDMI, композит, S/PDIF
- UART: 115200 8N1, TTL 3.3V, пины рядом с краем платы (GND/GND/3V3/TX)
- Загрузка: TFTP/HTTP/Multicast, ядро `kreatv-kernel-SMARTLABS.bin`, затем ищет `firmware.bin` (флеш ext3 или сеть)
- Прошивка (PHP-MOTO1003VIP): `firmware.bin` (подписанный скрипт), `rootfs.bin`, `branding.bin`, `splashimage.bmp`
- Toolchain: `kreatv-kit-oss_4.2_st40.tgz` (GCC 4.6.3, uClibc, ld-uClibc.so.0), target SuperH SH4
- Сборка: `-m4 -mglibc -std=c99`, кросс-компиляция
- На устройстве есть /dev/fb0,/dev/fb1, telnet/root, web (php) интерфейс

## Ограничения
- Не использовать /tmp (малый объём). Всё в этом каталоге.
- Для тестирования эмуляции — OpenIPC/qemu-bench (нужно добавить поддержку CPU/платы).

## Статус
- [x] Каркас каталогов
- [x] Референс дизайна сайта скачан
- [x] Статья Habr сохранена
- [ ] Сбор артефактов (SDK/прошивки) — в работе (субагент)
- [ ] План QEMU — в работе (субагент)
- [ ] Прототип веб-интерфейса — в работе (субагент)
