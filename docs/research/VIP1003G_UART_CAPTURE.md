# VIP1003G UART capture (real hardware)

When the real VIP1003G is connected over UART, capture the full boot log before interacting.

## Quick capture

```bash
./scripts/uart-capture.sh /dev/ttyUSB0 115200 ./tmp/vip1003g-uart-$(date +%Y%m%d-%H%M%S).log
```

Defaults (VIP1003G/STLinux bring-up): `115200 8N1`, no flow control.

## What to collect

- full boot log from power-on/reset (bootloader + kernel + userspace)
- bootloader prompt/banner and available commands
- kernel command line / mtd layout / active partition
- network config, init system, filesystem layout
- any crash/panic/watchdog/reset messages

## Notes

- Prefer `picocom` (logs cleanly). Script falls back to `minicom` or `stty+cat`.
- Save logs under `./tmp/` (gitignored) and summarize findings in `docs/research/`.
- Do not flash or write to the device without an explicit plan.
