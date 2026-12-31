# Toolchains / SDK

Инструменты для сборки Apple TV 3 (jailbroken) частей TDG.ottbox.

## Что в репозитории

- `manifest.env` — закреплённые источники/версии.
- `fetch.sh` — скачивает Theos + iOS SDKs + проверяет `ldid`.
- `bin/ldid` — ldid (Linux x86_64) для подписи jailbreak-бинариев.

## Что скачивается скриптом (большие, не коммитятся)

- Theos (`theos/`)
- iOS SDKs (`sdks-repo/`, включая `iPhoneOS9.3.sdk`)

Причина: SDK/Theos занимают гигабайты и содержат сторонние компоненты; в git репозитории хранится воспроизводимый манифест + скрипт + мелкие инструменты.

## Использование

```sh
./toolchains/fetch.sh
export THEOS="$(pwd)/toolchains/theos"
export PATH="$(pwd)/toolchains/bin:$PATH"
```

Для локальной armv7 Mach-O линковки нужен armv7-capable `ld64` (cctools). На устройстве можно собирать нативно (`platforms/appletv3/scripts/build-on-device.sh`).
