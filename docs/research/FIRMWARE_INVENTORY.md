# Firmware dump inventory

Локальная папка: `/home/thedayg0ne/vip1003g_work/firmware_dumps/` (не коммитится).

| Файл | Размер | Содержимое (быстрый просмотр) |
|---|---:|---|
| `4duk_vip19x3.zip` | 39M | архив прошивки (VIP19x3) |
| `firmware.zip` | 32M | `firmware.bin` (монолитный) |
| `infocast-recovery-all.zip` | 13M | recovery пакет |
| `migrate2skycam-vip19x3.zip` | 47M | миграционный пакет VIP19x3 |
| `PHP-MOTO1003VIP.7z` | 87M | полный пакет: `firmware.bin` (скрипт), `rootfs.bin` (JFFS2), `branding.bin` (CramFS), `splashimage.bmp`, `stock-191016/firmware.bin` |
| `vip1003.rar` | 81M | архив прошивки VIP1003 |
| `vip19x3-5.11009.1464.firmware.zip` | 32M | `firmware.bin` |
| `vip19x3_5.24246.191016.zip` | 44M | `firmware.bin` + `.config` |
| `vip19x3-5.7027.1078.firmware.zip` | 33M | `firmware.bin` |
| `vip19x3_legacy_RT.zip` | 44M | `firmware.bin` + `.config` |
| `vip19x3_return_RT.zip` | 44M | `firmware.bin` + `.config` |

## Разобранные образцы

- `PHP-MOTO1003VIP.7z` — распакован, rootfs (JFFS2) извлечён.
- `stock-191016/firmware.bin` — извлечён rootfs chunk (JFFS2 @ 0x33C8E4).

## Наблюдения

- Монолитные `firmware.bin`: Motorola/VIP19x3 header + update script + embedded payloads (JFFS2 rootfs, CramFS branding).
- Раздельный формат: `firmware.bin` (script) + `rootfs.bin` + `branding.bin` + `splashimage.bmp`.

## Найденные внешние источники (важно)

- SourceForge `vip19x0.arris` (официальный OSSK для VIP19X0/VIP19X3/VIP1003/VIP1853): https://sourceforge.net/projects/vip19x0.arris/files/ST40/
  - `KreaTV 4.6 - 4.9/kreatv-kit-ossk_4.6_to_4.9_st40.tgz` (398.1 MB) — OSSK, README указывает `build_image_vip19x3.sh` и покрытие VIP19x3/VIP1003/VIP1853.
  - `KreaTV 3.x Bootloader/kreatv-kit-bootloader-ossk_KREATV-FIRMWARE-3-X_st40.tar.bz2` (231.7 MB).
- `antnks/motorola-vip1003` (bootlog/разбор VIP1003 Telia, machvec `vip19x3`, STx7105, ttyAS0 0xfd031000 irq 122, stmmac 0xfd110000 irq 134, NOR/NAND): https://github.com/antnks/motorola-vip1003
- STLinux reference (7105/PDK7105, полезно для сравнения): https://github.com/suzuke/kernel-pdk7105 , NextVOD/STLinux notes.

Локальная загрузка (в процессе): `/home/thedayg0ne/vip1003g_work/downloads/kreatv-kit-ossk_4.6_to_4.9_st40.tgz`.

## RT firmware mirror (found by user)
- URL: `http://fwrt.skycamproject.ru/RT/firmware/`
- Relevant folder: `vip19x3/` (contains multiple `firmware_vip19x3_*.bin` images, incl. 5.x and 7.x series)
- Also present: `ps7105/`, `sml7105/` (other STx7105-based targets)

## STi7105 / STLinux references (from forum message)
- STLinux 2.4 ISO (STi71xx): `http://download.stlinux.com/pub/stlinux/2.4/iso/`
- Forum: `http://dvbdataex.sat-f...` (STLinux 2.4 install help for STi71xx)
- Forum: `http://electronix.ru/f...showtopic=121128` (ST kernel build notes)
- Elecard STB830 (STi7105): `http://www.elecard.com/products/professional-devices/stb-830.html`
- Elecard STB830 SDK source (very relevant): `https://github.com/ElecardSTB/sdk830`
- Elecard apps: `https://github.com/ElecardSTB/elecard-apps`
