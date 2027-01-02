#!/usr/bin/env bash
set -euo pipefail

# Capture UART boot log from a real STB (VIP1003G default: 115200 8N1).
# Usage:
#   ./scripts/uart-capture.sh /dev/ttyUSB0 [baud] [out.log]
# Example:
#   ./scripts/uart-capture.sh /dev/ttyUSB0 115200 ./tmp/vip1003g-uart-$(date +%Y%m%d-%H%M%S).log

DEV="${1:-/dev/ttyUSB0}"
BAUD="${2:-115200}"
OUT="${3:-./tmp/uart-$(date +%Y%m%d-%H%M%S).log}"

mkdir -p "$(dirname "$OUT")"

if [[ ! -e "$DEV" ]]; then
  echo "UART device not found: $DEV" >&2
  echo "Available ttyUSB/ttyACM devices:" >&2
  ls -1 /dev/ttyUSB* /dev/ttyACM* 2>/dev/null || true
  exit 1
fi

echo "Device: $DEV"
echo "Baud:   $BAUD"
echo "Output: $OUT"
echo "Press Ctrl-A then Ctrl-X to exit (picocom), or Ctrl-C for cat/stty fallback."
echo

if command -v picocom >/dev/null 2>&1; then
  exec picocom -b "$BAUD" --imap lfcrlf --logfile "$OUT" "$DEV"
fi

if command -v minicom >/dev/null 2>&1; then
  exec minicom -D "$DEV" -b "$BAUD" -C "$OUT"
fi

echo "picocom/minicom not found, using stty+cat fallback (no interactive TX)." >&2
stty -F "$DEV" "$BAUD" cs8 -cstopb -parenb -ixon -ixoff -crtscts raw -echo
echo "Logging... Ctrl-C to stop." >&2
exec stdbuf -oL cat "$DEV" | tee "$OUT"
