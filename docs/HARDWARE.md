# VIP1003G / VIP19x3 hardware notes (from firmware dumps)

Источник: разбор дампов из `firmware_dumps/` (VIP1003G/VIP19x3, KreaTV/STLinux).

## Платформа

- SoC: **STi7105** (ST40/SH4, little-endian userspace).
- Устройство: Motorola/Arris VIP1003G (семейство VIP19x3).
- Стек на стоке: STLinux + STAPI + Multicom/EMBX + companion firmware.

## Разделы NAND (по именам MTD)

`KreaTV`, `kernel`, `backup_kernel`, `rootfs`, `branding`, `reserved2`, `nvram`, `persistentfs`.

`fw_env` (VIP19x3): env в MTD `env`, 2 слота по `0x20000` (offset `0x00000` и `0x20000`).

## Загрузка (stock rootfs)

BusyBox init (`/etc/init.d/rcS` -> `/etc/rc.d/S*`).

Порядок: `core` -> `fw_env` -> `modules` -> `persistentfs` -> `syslog` -> `udev` -> `swap` -> `network` -> `sshd` -> `lircd` -> `ledd` -> `ntpd` -> `klogd` -> `serv` -> `syncd`.

`core`:
- монтирует `proc/sys/devtmpfs/devpts/tmp/var/...`
- создаёт базовые dev nodes при необходимости (`/dev/ttyAS0`, `/dev/fb0`, `/dev/fb1` и т.д.)
- монтирует `branding` (CRAMFS, MTD partition `branding`) в `/etc/branding`
- выставляет IGMPv2 (`force_igmp_version=2`)
- для VIP19x3 пишет `/tmp/vip19x3_model|capabilities|hdcp` из fw env
- запускает splash

## Дисплей / splash

- Framebuffer: `/dev/fb0` (HD), `/dev/fb1` (SD).
- Splash: `fbsplash` + fifo `/tmp/fb0pipe`, `/tmp/fb1pipe`.
- Branding splash: `/etc/branding/splash/*`.
- Branding hint: `BRANDING_QWS_DISPLAY=stigfx:format=argb32_premultiplied`.

## Сеть

- Интерфейсы из `/sys/class/net/*` (`lo`, `eth0`, `wlan*`).
- Режим на интерфейс: `fw_printenv ${IFNAME}_mode` (`off|manual|dhcp|pppoe`).
- Wired: `ifplugd` -> up/down.
- DHCP: `udhcpc` с classid по `DEVICEID/branding/group`.
- Static: `fw_printenv ${IFNAME}_ip/netmask/gateway`.
- DNS/resolv: `generate_resolv_conf.sh`.

## Видео/аудио/HDMI/тюнер (реальное железо)

Управление через STAPI (не mainline V4L2/DRM):

- ядро/шина: `stos_core`, `stsys_ioctl`, `lxload`, `embx*`, `mme_host`, `stapi_*`.
- companion blobs (STi7105): `companion_7105_video_Ax.bin`, `companion_7105_audio.bin`.
- STAPI модули: `stpio`, `sti2c`, `stuart`, `stpti4`, `stvid`, `staudlx`, `stvtg`, `stvout`, `sthdmi`, `stlayer`, `stvmix`, `stgxobj`, `stblit`, `sttuner`, `stfrontend`, `stfdma`, `stkeyscn` и др.
- EMBX mailbox (32-bit): `0xFE211000:136`, `0xFE212000:137`.

Следствие: для полной HW-совместимости на реальном VIP1003G нужен STLinux/STAPI стек (или реверс). Для QEMU/кастомного UI используем свой Linux userspace.

## IR / LED

- IR: `lircd` + `stkeyscn` (STAPI key scanner), `/etc/lircd.conf`.
- LED: `ledd` управляет `/sys/class/leds/green` (trigger `lirc`).

## Что полезно для TDG.ottbox

- Текущий путь: свой kernel+initramfs+web/screen UI (QEMU).
- Для реального железа: добавить поддержку STAPI-стека/модулей и маппинг кнопок/LED/сети/дисплея под VIP19x3.
