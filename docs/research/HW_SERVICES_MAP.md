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
