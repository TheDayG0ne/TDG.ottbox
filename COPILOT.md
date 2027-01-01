# COPILOT.md

Инструкции для GitHub Copilot / Copilot Chat в репозитории **TDG.ottbox**.

## Ключевые факты

- Проект: **TDG.ottbox**.
- Автор: **TheDayG0ne**.
- Мультиплатформенная OTT/STB прошивка/UI для EOL/legacy платформ (VIP1003G/STi7105, Apple TV 3, x86_64, Raspberry Pi, Android/WebApp и др.).
- VIP1003G (STi7105, SH4/ST40) — референсная платформа; проверка только в QEMU.

## Правила

- **Всегда использовать субагентов** для исследований/параллельных задач/аудита/длительных поисков.
- Не использовать `/tmp` для больших артефактов сборки.
- Не предлагать команды для прошивки реального устройства.
- Сохранять бренд `TheDayG0ne` и название `TDG.ottbox`.
- Предпочитать Buildroot (`buildroot-external/`) для сборки rootfs/образов.
- Большие SDK/исходники не коммитить в основной репозиторий; полные SDK — в отдельных репозиториях частями.
- Команды запускать с видимым выводом (не скрывать вывод пайпами без необходимости).

## Полезные команды

```bash
node --check webui/app.js
bash -n scripts/build.sh scripts/fetch-buildroot.sh
./scripts/fetch-buildroot.sh
./scripts/build.sh tdgottbox_x86_64_defconfig
```

## Где что лежит

- `webui/` — интерфейс.
- `platforms/` — платформы/устройства и SDK-манифесты.
- `sdks/` — SDK индекс/скрипты.
- `buildroot-external/configs/` — таргеты Buildroot.
- `buildroot-external/board/` — оверлеи/конфиги плат.
- `docs/` — документация.
