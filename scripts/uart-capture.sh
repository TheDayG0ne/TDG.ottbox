#!/usr/bin/env bash
set -euo pipefail

# Capture/interact with UART console (VIP1003G default: 115200 8N1).
# Shows boot log in real time and keeps console interactive.
#
# Usage:
#   ./scripts/uart-capture.sh [device] [baud] [out.log]
# Examples:
#   ./scripts/uart-capture.sh /dev/ttyUSB0
#   ./scripts/uart-capture.sh /dev/ttyACM0 115200 ./tmp/vip1003g-uart-$(date +%Y%m%d-%H%M%S).log
#   ./scripts/uart-capture.sh auto

DEV="${1:-auto}"
BAUD="${2:-115200}"
OUT="${3:-./tmp/uart-$(date +%Y%m%d-%H%M%S).log}"

mkdir -p "$(dirname "$OUT")"

if [[ "$DEV" == "auto" ]]; then
  for cand in /dev/ttyUSB0 /dev/ttyUSB1 /dev/ttyACM0 /dev/ttyACM1; do
    if [[ -e "$cand" ]]; then DEV="$cand"; break; fi
  done
fi

if [[ "$DEV" == "auto" || ! -e "$DEV" ]]; then
  echo "UART device not found: $DEV" >&2
  echo "Available serial devices:" >&2
  ls -1 /dev/ttyUSB* /dev/ttyACM* /dev/ttyS* 2>/dev/null || true
  exit 1
fi

echo "Device: $DEV"
echo "Baud:   $BAUD"
echo "Output: $OUT"
echo "Log is shown in real time and also saved to file."
echo "For picocom exit: Ctrl-A then Ctrl-X"
echo

if command -v picocom >/dev/null 2>&1; then
  exec picocom -b "$BAUD" --imap lfcrlf --logfile "$OUT" "$DEV"
fi

if command -v minicom >/dev/null 2>&1; then
  exec minicom -D "$DEV" -b "$BAUD" -C "$OUT"
fi

if command -v screen >/dev/null 2>&1; then
  # screen shows interactive console; log is saved too.
  exec screen -L -Logfile "$OUT" "$DEV" "$BAUD"
fi

if python3 -c 'import serial.tools.miniterm' >/dev/null 2>&1; then
  exec python3 -m serial.tools.miniterm --raw --eol lf "$DEV" "$BAUD"
fi

echo "No interactive serial terminal found (picocom/minicom/screen/pyserial miniterm)." >&2
echo "Install picocom for best experience: sudo apt install picocom" >&2
echo "Falling back to read-only capture (NO TX/input to device)." >&2
stty -F "$DEV" "$BAUD" cs8 -cstopb -parenb -ixon -ixoff -crtscts raw -echo
echo "Logging... Ctrl-C to stop." >&2
exec stdbuf -oL cat "$DEV" | tee "$OUT"
