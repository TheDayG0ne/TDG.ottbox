# VIP1003G Web UI (Prototype)

Static web interface prototype for a custom firmware for the **Motorola VIP1003G** IPTV set-top box.

The visual style matches the thedayg0ne brand / site aesthetic (dark cosmic palette, purple glow, Manrope + Space Mono, card-based layout): https://testsite.tdgx.ru

## Structure

```text
src/webui/
├── index.html   # Single-page UI (all sections in one file)
├── style.css    # Brand-matched styles (responsive, no build step)
├── app.js       # Lightweight vanilla JS (navigation + mock interactions)
└── README.md    # This file
```

## Sections

- **Обзор (Dashboard)** — device status (model, uptime, network, RAM), quick actions, current player state, recent log.
- **Сеть (Network)** — IP configuration (DHCP/static), DNS, hostname, current interface info.
- **Плеер (Media/Player)** — stream URL input (HTTP/RTSP/UDP/HLS), saved playlist, playback status/decoder info.
- **Система (System)** — firmware version/update (mock), service toggles (SSH, UART console, Telnet, autoplay), reboot actions, system log with filter.
- **Об устройстве (About)** — device info and credits.

## Design notes

- **No build step / no dependencies.** Plain HTML/CSS/JS, suitable for serving from an embedded HTTP server on the box.
- **Fonts** are loaded from Google Fonts (`Manrope`, `Space Mono`), same as the site. The UI remains usable with system fonts if offline.
- **Russian UI copy**, English code/comments.
- **Mock interactions:** form submits, toggles, reboot, logs, and player state are simulated on the client side. To integrate with real firmware, replace the handlers in `app.js` with API calls (e.g. `fetch('/api/...')`).
- **Responsive:** desktop sidebar layout collapses to an off-canvas menu on small screens.

## Local preview

Open `index.html` in a browser, or serve the folder with any static server:

```sh
# from this directory
python3 -m http.server 8080
# then open http://localhost:8080/
```

## Integration points (for firmware)

Suggested backend endpoints to wire up in `app.js`:

- `GET /api/status` — device status (uptime, IP, memory, player state)
- `POST /api/network` — apply network config
- `POST /api/player/play` — start stream (`{ url }`)
- `POST /api/player/stop` — stop playback
- `POST /api/system/reboot` — reboot device
- `POST /api/system/update` — upload firmware image
- `GET /api/logs` — fetch system log
- `POST /api/services` — toggle SSH/UART/Telnet/autoplay
