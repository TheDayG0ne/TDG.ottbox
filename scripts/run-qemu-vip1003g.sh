#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="${WORK:-$HOME/vip1003g_work}"
QEMU="${QEMU:-$WORK/qemu/qemu-bench/qemu-src/build/qemu-system-sh4}"
KERNEL="${KERNEL:-$WORK/src/kernel-vip19x3/linux-sh4-2.6.32.59_stm24_0211/vmlinux}"
INITRD="${INITRD:-$WORK/src/initramfs.cpio.gz}"
APPEND="${APPEND:-console=ttyAS0,115200 earlyprintk loglevel=8 rdinit=/init sh_mv=vip19x3}"
MODE="${1:---console}"

if [ ! -x "$QEMU" ]; then
  echo "QEMU not found: $QEMU" >&2
  echo "Build it in $WORK/qemu/qemu-bench (bash qemu/setup.sh)" >&2
  exit 1
fi

ARGS=(-M vip1003g -m 256M -kernel "$KERNEL" -initrd "$INITRD" -append "$APPEND")
case "$MODE" in
  --graphics)
    ARGS+=(-serial stdio -display "${DISPLAY_BACKEND:-default}")
    ;;
  --console|*)
    ARGS+=(-nographic -serial mon:stdio)
    ;;
esac

echo "Running: $QEMU ${ARGS[*]}" >&2
exec "$QEMU" "${ARGS[@]}"
