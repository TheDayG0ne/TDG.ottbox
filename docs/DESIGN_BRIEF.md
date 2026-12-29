# Design brief: VIP1003G firmware UI (по мотивам testsite.tdgx.ru)

## Визуальный язык (извлечено из CSS сайта)
- **Шрифты:** Manrope (400-800) основной, Space Mono (400,700) для меток/моно
- **Фон:** #050408, радиальные фиолетовые подсветки (rgba/hex #30124a), точечный star-pattern
- **Текст:** основной #f7f4ff, приглушённый #a99eb5/#b1a6bc
- **Акцент:** фиолетовый спектр #c99bff #d2a4ff #d3afff #bf83ff #ba6eff; glow box-shadow
- **Кнопка:** border 1px #b58bd34d, radius 6px, primary bg #d3afff color #180c24, hover glow
- **Карточки:** linear-gradient(135deg,#1a1122,#0c0910 70%), border #b780e936, radius 10px, hover lift+glow
- **Лейблы/kicker:** Space Mono, 10px, letter-spacing .18em, uppercase, цвет #d2a4ff
- **Заголовки:** крупные, letter-spacing negative, акцентное слово фиолетовым + text-shadow glow
- **Анимации:** мягкий enter/float, уважать prefers-reduced-motion

## Применение к прошивке
- Тот же тёмный космический фон + фиолетовые акценты
- Логотип/название: "VIP1003G / TheDayG0ne custom firmware" в стиле logo сайта
- Навигация как в шапке сайта (простая, компактная)
- Статусные карточки = карточки сайта
- Моно-лейблы для технических параметров (IP, MAC, uptime)
- Лёгкий (без фреймворков) — коробка слабая (SH4 256MB)
