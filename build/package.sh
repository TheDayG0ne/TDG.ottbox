#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/dist"
mkdir -p "$OUT"

# 1) Web UI bundle
rm -rf "$OUT/www"
cp -r "$ROOT/webui" "$OUT/www"

# 2) Initramfs (requires prebuilt busybox/initramfs from vip1003g_work/src)
if [ -f "$ROOT/../initramfs.cpio.gz" ]; then
  cp "$ROOT/../initramfs.cpio.gz" "$OUT/initramfs.cpio.gz"
elif [ -f "/home/thedayg0ne/vip1003g_work/src/initramfs.cpio.gz" ]; then
  cp /home/thedayg0ne/vip1003g_work/src/initramfs.cpio.gz "$OUT/initramfs.cpio.gz"
fi

# 3) Metadata
cat > "$OUT/firmware-info.txt" <<INFO
name=vip1003g-firmware
brand=TheDayG0ne
target=Motorola VIP1003G (STi7105 / SH4)
mode=qemu-first
webui=www/index.html
initramfs=initramfs.cpio.gz
INFO

echo "Packaged to $OUT"
ls -lh "$OUT"
