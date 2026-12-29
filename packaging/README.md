# Firmware packaging (skeleton)

This folder will contain scripts to assemble a VIP1003G-compatible update bundle.

Target layout (see docs/FIRMWARE_FORMAT.md):
- firmware.bin   (signed installer script)  **needs signing/key or reuse signed wrapper strategy**
- rootfs.bin     (filesystem image)
- branding.bin   (branding app/blob)
- splashimage.bmp

TODO once research agent delivers artifacts:
- obtain/inspect original PHP-MOTO1003VIP bundle
- identify rootfs type with binwalk
- reproduce signed-script wrapper (or reuse SMARTLABS kernel behavior from article)
- build our rootfs with our webui (/src/webui) + minimal services
