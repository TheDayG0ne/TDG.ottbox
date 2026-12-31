# Shared UI

Экранный и веб-интерфейс TDG.ottbox используют общий web UI проекта:

- `../../webui/` — HTML/CSS/JS (branding, режимы TV/Player/Kiosk, settings/about).

Демон `tdg-ottboxd` должен отдавать этот каталог как статику (или его установленную копию в `/usr/local/share/tdg-ottbox/webui/`).
