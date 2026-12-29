# Формат прошивки VIP1003G (по данным Habr 1098346 + PHP-MOTO1003VIP)

## Компоненты (PHP-MOTO1003VIP)
- `branding.bin`  (CRC32: 0D A7 4F FB) — фирменное приложение
- `firmware.bin`  (CRC32: D8 12 47 D9)  — **подписанный скрипт** (загрузочное ядро его запускает)
- `rootfs.bin`    (CRC32: 7B 74 4E 7F)  — загружаемый образ системы
- `splashimage.bmp` (CRC32: AB 3D C3 93) — экранная заставка

## Как загружается
1. Приставка по TFTP/HTTP (настроено в меню, DHCP опция) качает `kreatv-kernel-SMARTLABS.bin`.
2. Ядро ищет `firmware.bin` на флешке (ext3) или сетевом ресурсе.
3. Ядро проверяет подпись и запускает `firmware.bin` как скрипт (содержимое скрипта само по себе не проверяется после подписи — важная деталь из статьи).
4. Скрипт пишет/распаковывает `rootfs.bin` в память/флеш, ставит branding/splash.
5. После прошивки файл переименуется в `firmware_done.bin`.

## Важные нюансы
- Для PHP-MOTO1003VIP на приставке должна стоять RT legacy 5.24246.191016.
- Ядро содержит wget/busybox-инструменты (можно тянуть скрипт из сети).
- Логи: UART 115200 8N1 и `/var/log/messages`.
- Веб-интерфейс PHP-MOTO1003VIP: `http://<IP>/index.php` (root/12341234).

## Что нужно уточнить (TODO из ресёрча)
- Точный формат подписи firmware.bin (KreaTV/SMARTLABS).
- Формат rootfs.bin (squashfs/jffs2/ubi? cramfs?) — определить по magic/бинwalk.
- Таблица разделов flash (4MB NOR "Raw/FFS" + 64MB NAND по статье/логам).
- Совместимость нашего rootfs с ядром kreatv-kernel-SMARTLABS.bin.
