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
./platforms/apple/appletv3/toolchain/fetch.sh
export THEOS="$(pwd)/platforms/apple/appletv3/toolchain/theos"
export PATH="$(pwd)/platforms/apple/appletv3/toolchain/bin:$PATH"
```

Для локальной armv7 Mach-O линковки нужен armv7-capable `ld64` (cctools). На устройстве можно собирать нативно (`platforms/appletv3/scripts/build-on-device.sh`).
