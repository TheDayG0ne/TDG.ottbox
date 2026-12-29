# VIP19x3 / VIP1003G hardware-services map

Сводка по тому, как стоковая прошивка управляет железом.

## Boot / init

- `/etc/init.d/rcS` запускает `/etc/rc.d/S*`.
- Основные сервисы: `core`, `fw_env`, `modules`, `persistentfs`, `syslog`, `udev`, `swap`, `network`, `sshd`, `lircd`, `ledd`, `ntpd`, `klogd`, `serv`.

## Идентификация устройства

- `DEVICEID` из `/proc/cpuinfo` (`machine`).
- Для `vip19x3` core пишет в `/tmp/`:
  - `vip19x3_model` (из `${VIP_MODEL}`)
  - `vip19x3_capabilities` (из `${VIP_CAPABILITIES}`)
  - `vip19x3_hdcp` (из `${VIP_HDCP_KEY}`, затем очищает env)

## NVRAM / fw env

`/etc/init.d/fw_env` создаёт `/tmp/fw_env.config` по MTD `env`.

VIP19x3:
```text
/dev/mtdX 0x00000 0x20000 0x<erasesize>
/dev/mtdX 0x20000 0x20000 0x<erasesize>
```

Используемые переменные (наблюдаемые):
- `default_netiface`
- `${iface}_mode` (`off|manual|dhcp|pppoe`)
- `${iface}_ip`, `${iface}_netmask`, `${iface}_gateway`
- `nameservers`, `ntp_servers`
- `ppp_service`, `ppp_login`, `ppp_password`
- `ethaddr`
- `group`
- `start_app`
- `enable_stdenc_calibration`
- `app_update_user_suffix`

## Сеть

- `/etc/init.d/network` перечисляет `/sys/class/net/*`, запускает `/etc/init.d/network-interface <if> start`.
- wired: `ifplugd` (`/etc/ifplugd/ifplugd.action` -> `interface_up/down`).
- wireless: `wpa_supplicant/wlan_updown.sh`.
- DHCP: `udhcpc` (`/var/run/udhcpc-$IFNAME.pid`, info `/tmp/dhcp_$IFNAME.info`).
- PPPoE: `pppoe-start/stop`, secrets в `/tmp/ppp/`.
- Default gateway: выбирается по `default_netiface` (`select_default_gateway`).

## Дисплей

- FB: `/dev/fb0` (HD), `/dev/fb1` (SD).
- Splash: `fbsplash` с FIFO `/tmp/fb0pipe`, `/tmp/fb1pipe`.
- Ресурсы: `/etc/branding/splash/*`.
- Branding: `BRANDING_QWS_DISPLAY=stigfx:format=argb32_premultiplied`.

## A/V стек (STi7105)

- STAPI/Multicom/EMBX: `stos_core`, `stsys_ioctl`, `lxload`, `embx*`, `mme_host`, `stapi_*`.
- Companion: `companion_7105_video_Ax.bin`, `companion_7105_audio.bin`.
- Основные подсистемы: PIO/I2C/UART/Smartcard, PTI/demux, video, audio, VTG/VOUT/HDMI, layer/blit/GX, tuner/frontend, FDMA, keyscan.

## IR / LED

- IR: `lircd` (`/etc/lircd.conf`) + STAPI key scanner.
- LED: `/sys/class/leds/green` (trigger `lirc`), `ledd` daemon.

## Файлы из дампов, полезные для реверса

- `/lib/modules/load_modules_list.txt`
- `/lib/modules/load_modules.sh`
- `/etc/init.d/core`, `network`, `network-interface`, `network-functions`, `fw_env`, `rc.splash`, `ledd`
- `/etc/ifplugd/ifplugd.action`
- `/etc/lircd.conf`
- `/etc/branding/branding.conf`

## VIP19x3 OSSK (SourceForge, KreaTV 4.6-4.9 ST40)

Найдено в `kreatv-kit-ossk_4.6_to_4.9_st40.tgz` (base/3pp/linux-st):
- Kernel: `linux-sh4-2.6.32.59_stm24_0211` (STLinux 2.4) — совпадает с bootlog VIP1003 (`2.6.32.59_stm24_0211`, machvec `vip19x3`).
- Board: `arch/sh/boards/mach-vip19x3/setup.c` (KreaTV VIP19x3, ARRIS/Motorola).
- Mach header: `arch/sh/include/mach-vip19x3/mach/vip19xx.h`.
- Shared: `arch/sh/boards/mach-vip/{bootmem.c,Kconfig}`.
- Configs: `kernel-vip19x3.config`, `kernel-debug-vip19x3.config`, `kernel-firmware-vip19x3.config`.
- Patches: `patches/` (series, ~100 entries применяются).
- NOR: 4MB @ 0x00000000, EMI bank 0, FFS size 7*64KB.
- NAND: base 0x01000000, EMI bank 1.
- GPIO (из setup): `VIP19X3_PHY_MODE=stm_gpio(14,3)`, `PHY_RESET=stm_gpio(14,4)`, `ATTINY_CS=stm_gpio(2,4)`, `TUNER_INT=stm_gpio(13,3)`, `MDINT=ILC_EXT_IRQ(6)`.

Локальный путь распаковки: `/home/thedayg0ne/vip1003g_work/src/ossk/base/3pp/linux-st/`.
Рабочая сборка (эксперимент): `/home/thedayg0ne/vip1003g_work/src/kernel-vip19x3/`.
