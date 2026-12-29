# vip1003g-firmware

Custom firmware (work-in-progress) for **Motorola/Arris VIP1003G** (STi7105 / ST40 SH-4).

> **Testing target: QEMU (`qemu-bench`), not real hardware.** Real-device flashing is risky and not the default path here.

## Goals
- Modern web UI for the box (matching https://testsite.tdgx.ru design).
- Reproducible build/packaging for VIP1003G firmware bundle format.
- Testable in QEMU (ST40/STi7105 machine support being added to OpenIPC/qemu-bench).

## Repo layout
- `webui/` — static web interface (vanilla HTML/CSS/JS, RU). Can be served by any lightweight HTTP server on the box.
- `packaging/` — notes/scripts for assembling the VIP1003G update bundle.
- `docs/` — firmware format notes, design brief.

## Web UI
Local preview:
```bash
cd webui
python3 -m http.server 8080
```

## Firmware bundle format (VIP1003G)
See `docs/FIRMWARE_FORMAT.md`. The stock KreaTV boot expects a signed `firmware.bin` script + `rootfs.bin` + `branding.bin` + `splashimage.bmp`.

## Toolchain / SDK
See companion repo: `vip1003g-sdk` (ST40 toolchain from KreaTV 4.2 OSSK).

## Status
WIP. Base system/rootfs comes from vendor KreaTV components; this repo focuses on our replaceable layer (UI, services, packaging, qemu test flow).
