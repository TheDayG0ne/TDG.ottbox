# TDG.ottbox — Apple TV 3 (jailbroken) skeleton

Каркас для запуска **TDG.ottbox** на **jailbroken Apple TV 3** (AppleTV3,1 / AppleTV3,2, iOS 6.1.x, ARMv7).

> Статус: **skeleton / bring-up scaffold**. Не требует реального ATV3 для разработки UI/логики; сборка/установка на устройстве выполняются отдельно (Theos/clang + dpkg).

## Что здесь

- `daemon/` — нативный сервис (`tdg-ottboxd`): отдаёт общий web UI (статика), даёт HTTP API и хранит состояние в JSON-файле. Это точка интеграции с плеером/системой ATV3.
- `app/` — полноэкранное приложение Apple TV 3/iOS 6.1 (UIWebView), которое открывает интерфейс TDG.ottbox (`http://127.0.0.1:8080/`) по принципу Kodi (свой отдельный UI).
- `onscreen/` — каркас BackRow/Fring frappliance-style (альтернативная интеграция в меню ATV3).
- `launchd/` — launchd plist для автозапуска демона на jailbroken ATV3.
- `scripts/package-deb.sh` — сборка `.deb` пакета (скелет).
- `shared/` — связь с общим web UI проекта (`../../webui`).

## Архитектура (целевой вариант)

```text
Apple TV 3 (jailbroken, iOS 6.1.x)
  ├─ launchd: ru.tdg.ottbox.daemon
  │   └─ tdg-ottboxd
  │       ├─ HTTP :8080  -> web UI (shared ../../webui)
  │       ├─ /api/*      -> status/mode/settings/player actions
  │       └─ state file  -> /var/mobile/Library/TDG.ottbox/state.json
  └─ BackRow app/frappliance (on-screen)
      └─ читает/меняет состояние через local API / IPC
```

## Режимы (общие с проектом)

- **TV** — плейлисты `.m3u`, переключение каналов.
- **Player** — воспроизведение URL потока.
- **Kiosk** — циклический показ URL видео/стрима/папки с изображениями + виджеты.

## Сборка

### Локальная проверка (хост)
```sh
make -C platforms/apple/appletv3/daemon host
./platforms/apple/appletv3/daemon/tdg-ottboxd 8080 ./webui
```

### Сборка/установка прямо на Apple TV 3 (рекомендуется)
На jailbroken ATV3 должен быть SSH и C toolchain (`cc/clang/gcc` из пакетов jailbreak).
```sh
ATV3_HOST=root@apple-tv.local ./platforms/apple/appletv3/scripts/build-on-device.sh
```
Скрипт копирует исходники/`webui`, собирает `tdg-ottboxd` на устройстве, устанавливает файлы и перезапускает launchd-сервис.

### Кросс-компиляция (toolchain)
```sh
./platforms/apple/appletv3/toolchain-setup.sh ./platforms/apple/appletv3/toolchain
# затем собрать daemon с armv7 Mach-O linker (ld64/cctools) + ldid:
# make -C platforms/apple/appletv3/daemon -f Makefile.atv3 IOS_SDK=... IOS_CC=... IOS_LD=...
```

## HTTP API (реальные функции)

- `GET /api/status` — полный статус/состояние (JSON, сохраняется на диск)
- `GET|POST /api/mode` — переключение режима `tv|player|kiosk`
- `GET|POST /api/settings` — настройки (`dhcp`, `ip`, `brightness`, `animations`)
- `POST /api/player/play` — `{ "url": "..." }` запуск потока
- `POST /api/player/stop` — стоп плеера
- `POST /api/kiosk/start` — `{ "url": "...", "type": "stream|video|images" }`
- `POST /api/kiosk/stop` — стоп kiosk
- `GET|POST /api/tv/playlist` — URL `.m3u` плейлиста
- `GET /api/log` — лог демона
- `POST /api/reboot` (и `/cgi-bin/reboot`) — выполняет команду перезагрузки (`TDG_REBOOT_CMD`, по умолчанию `reboot`)

Переменные окружения: `TDG_STATE_PATH`, `TDG_LOG_PATH`, `TDG_REBOOT_CMD`.

## Установка на jailbroken ATV3 (вручную)

1. Скопировать `tdg-ottboxd` в `/usr/local/bin/`.
2. Скопировать `webui/` в `/usr/local/share/tdg-ottbox/webui/`.
3. Установить plist в `/Library/LaunchDaemons/ru.tdg.ottbox.daemon.plist`.
4. `launchctl load -w /Library/LaunchDaemons/ru.tdg.ottbox.daemon.plist`.
5. Открыть `http://<apple-tv-ip>:8080/`.

## Ограничения / TODO

- Экранное приложение сейчас skeleton: реальные BackRow/AppleTV private headers зависят от ATV3 6.1 SDK/Theos setup.
- Воспроизведение/переключение каналов на ATV3 нужно привязать к доступному плееру (MPMoviePlayer/AVPlayer/private API) в отдельной реализации.
- Управление пультом/фокусом и 60fps анимации — в on-screen UI слое.
- Reboot/network/system actions требуют root и платформенной интеграции на ATV3.
