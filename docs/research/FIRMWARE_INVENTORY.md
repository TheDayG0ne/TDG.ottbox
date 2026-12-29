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
