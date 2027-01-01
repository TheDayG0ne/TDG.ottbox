# Apple TV 3 (jailbroken) — TDG.ottbox

Каркас для запуска TDG.ottbox на jailbroken Apple TV 3 (AppleTV3,1 / AppleTV3,2, iOS 6.1.x, ARMv7).

## Компоненты

- `platforms/apple/appletv3/daemon/` — `tdg-ottboxd`: HTTP-сервер, раздача web UI, JSON API, сохранение состояния.
- `platforms/apple/appletv3/app/` — полноэкранное приложение (UIWebView), показывает интерфейс TDG.ottbox как отдельный UI (по принципу Kodi).
- `platforms/apple/appletv3/onscreen/` — BackRow/frappliance skeleton (альтернативная интеграция).
- `platforms/apple/appletv3/launchd/` — launchd plist.
- `platforms/apple/appletv3/scripts/package-deb.sh` — упаковка `.deb`.

## API

- `GET /api/status`
- `GET|POST /api/mode` (`tv|player|kiosk`)
- `GET|POST /api/settings`
- `POST /api/player/play`, `POST /api/player/stop`
- `POST /api/kiosk/start`, `POST /api/kiosk/stop`
- `GET|POST /api/tv/playlist`
- `GET /api/log`
- `POST /api/reboot` (`TDG_REBOOT_CMD`)

## Сборка daemon (хост)

```sh
make -C platforms/apple/appletv3/daemon host
./platforms/apple/appletv3/daemon/tdg-ottboxd 8080 ./webui
```

## Сборка для ATV3

Нужны Theos + iOS SDK/headers для armv7 AppleTV/iOS 6.1. On-screen frappliance требует BackRow/AppleTV private headers.

## Переменные окружения

- `TDG_UI_URL` — URL интерфейса для fullscreen-приложения (по умолчанию `http://127.0.0.1:8080/`).
- `TDG_STATE_PATH` — путь к JSON состоянию daemon.
- `TDG_LOG_PATH` — путь к логу daemon.
- `TDG_REBOOT_CMD` — команда перезагрузки (по умолчанию `reboot`).
- `TDG_WEB_ROOT` — каталог web UI.
- `TDG_PLAYER_CMD` — команда запуска плеера (`%URL%` подставляется).
- `TDG_STOP_CMD` — команда остановки плеера.
