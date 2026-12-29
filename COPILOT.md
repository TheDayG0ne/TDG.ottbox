# COPILOT.md

Инструкции для GitHub Copilot / Copilot Chat в репозитории **TDG.ottbox**.

## Ключевые факты

- Проект: **TDG.ottbox**.
- Автор: **TheDayG0ne**.
- Основная платформа: Motorola/Arris VIP1003G (STi7105, SH4/ST40), тестирование в QEMU.
- Дополнительные таргеты: x86_64, x86/IA32, Raspberry Pi ARM32/ARM64, generic ARM.

## Правила

- Не использовать `/tmp` для больших артефактов сборки.
- Не предлагать команды для прошивки реального устройства.
- Сохранять бренд `TheDayG0ne` и название `TDG.ottbox`.
- Предпочитать Buildroot (`buildroot-external/`) для сборки rootfs/образов.

## Полезные команды

```bash
node --check webui/app.js
bash -n scripts/build.sh scripts/fetch-buildroot.sh
./scripts/fetch-buildroot.sh
./scripts/build.sh tdgottbox_x86_64_defconfig
```

## Где что лежит

- `webui/` — интерфейс.
- `buildroot-external/configs/` — таргеты Buildroot.
- `buildroot-external/board/` — оверлеи/конфиги плат.
- `docs/` — документация.
