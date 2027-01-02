# VIP1003G UART capture (real hardware)

When the real VIP1003G is connected over UART, capture the full boot log before interacting.

## Quick capture

```bash
# auto-detect (/dev/ttyUSB0, /dev/ttyACM0, etc.)
./scripts/uart-capture.sh auto 115200 ./tmp/vip1003g-uart-$(date +%Y%m%d-%H%M%S).log

# explicit device (CH9102 often appears as ttyACM0)
./scripts/uart-capture.sh /dev/ttyACM0 115200 ./tmp/vip1003g-uart-$(date +%Y%m%d-%H%M%S).log

# USB-UART adapter (ttyUSB0)
./scripts/uart-capture.sh /dev/ttyUSB0 115200 ./tmp/vip1003g-uart-$(date +%Y%m%d-%H%M%S).log
```

Defaults (VIP1003G/STLinux bring-up): `115200 8N1`, no flow control.

## Behavior

- Shows boot log in **real time** in the terminal.
- Keeps the UART console **interactive** (you can interrupt bootloader, enter shell, run `printenv` / `help` / etc.).
- Saves the session log to the output file at the same time (when using `picocom`/`minicom`/`screen`).

## What to collect

- full boot log from power-on/reset (bootloader + kernel + userspace)
- bootloader prompt/banner and available commands
- bootloader env (`printenv` / equivalent)
- kernel command line / mtd layout / active partition
- network config, init system, filesystem layout
- any crash/panic/watchdog/reset messages

## Notes

- CH9102 USB-UART adapters may show up as `/dev/ttyACM0` (or `ttyUSB*` depending on driver) — script supports both.
- Prefer `picocom` (interactive + logfile). Script falls back to `minicom`, `screen`, or `python3 -m serial.tools.miniterm`.
- Save logs under `./tmp/` (gitignored) and summarize findings in `docs/research/`.
- Do not flash or write to the device without an explicit plan.
