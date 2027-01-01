# TDG.ottbox Android WebApp (generic)

Минимальное Android-приложение (WebView fullscreen), которое открывает интерфейс TDG.ottbox.

Подходит как оболочка для Android STB (в т.ч. Eltex NV Android-модели) и Android TV-приставок.

## Что делает

- Запускает fullscreen WebView.
- Открывает `TDG_UI_URL` (по умолчанию `http://127.0.0.1:8080/`).
- При ошибке показывает встроенную страницу ожидания и повторяет загрузку.
- Поддерживает аппаратную кнопку Back (назад по WebView истории).

## Настройка URL

- Через intent extra: `ui_url`
- Через resource/string: `tdg_default_url`

## Сборка

Нужен Android SDK + Gradle/AGP.

```bash
cd platforms/_generic/android-webapp
gradle assembleDebug
```

(в репозитории — исходники/скелет проекта; Gradle wrapper можно сгенерировать локально)
