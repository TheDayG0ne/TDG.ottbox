# VIP19x3 QEMU: userspace TX on ttyAS0

## Symptom

With `-M vip1003g -nographic -kernel tmp/vmlinux-fixed5-vpnmask -initrd tmp/miniroot-good.cpio -append "console=ttyAS0,115200 rdinit=/init sh_mv=vip19x3 loglevel=7"`, kernel boot reaches:

- `Freeing unused kernel memory: 132k freed`
- no `Attempted to kill init`
- but no userspace output on ttyAS0 (init/busybox sh prompt invisible), then QEMU sits until timeout.

(`tmp/boot-miniroot-good2.log`, `tmp/boot-fix5-miniroot-good.log`)

## Cause

Kernel printk worked because the STM ASC kernel console path (`asc_console_write`/`asc_console_putchar`) polls TX status and writes TXBUF directly.

Userspace output uses the tty path:
- `write()` -> tty ldisc -> UART xmit circ_buf (syscall returns)
- `asc_start_tx()` enables `ASC_INTEN_THE` and waits for TX IRQ
- `asc_interrupt()` would drain chars via `asc_transmit_chars()`

QEMU `st-asc` stub (`qemu/qemu-bench/qemu-src/hw/sh4/sti7105.c`) had no IRQ delivery (and ILC is only a RAM stub), so the TX IRQ never fired and buffered userspace chars were never pushed to TXBUF. QEMU TX status always reported ready (`TE|THE`), so a direct kick is safe.

Evidence (QEMU exception trace `tmp/trace-miniroot-good2.log`): userspace `write`/`read` syscalls completed (fd=1 writes, then read on fd=0) but no chars reached serial output.

## Fix (minimal)

Kernel-side kick in STM ASC tty TX start (safe on real HW; drains once when FIFO ready):

`src/kernel-vip19x3/linux-sh4-2.6.32.59_stm24_0211/drivers/serial/stm-asc.c`

```c
if (!uart_circ_empty(xmit)) {
    asc_enable_tx_interrupts(port);
    /* QEMU bring-up: no working ILC->ASC TX IRQ delivery in vip1003g model.
     * Kick TX directly when FIFO is ready. */
    asc_transmit_chars(port);
}
```

Working test kernel (binary patch of the same tail-call on fixed5, because an in-tree rebuild from current source/config produced an unrelated early crash in `stm_pad_claim` during console setup):
- base: `tmp/vmlinux-fixed5-vpnmask`
- patched: `tmp/vmlinux-fixed8-asc-txkick` (`asc_start_tx` tail-calls `asc_transmit_chars`)

## Proof

Command:

```sh
cd /home/thedayg0ne/vip1003g_work
timeout 8 ./qemu/qemu-bench/qemu-src/build/qemu-system-sh4 -M vip1003g -nographic \
  -kernel tmp/vmlinux-fixed8-asc-txkick \
  -initrd tmp/miniroot-good.cpio \
  -append "console=ttyAS0,115200 rdinit=/init sh_mv=vip19x3 loglevel=7" \
  -serial mon:stdio > tmp/boot-fixed8-miniroot-good.log 2>&1
```

Visible userspace output (`tmp/boot-fixed8-miniroot-good.log` tail):

```
Freeing unused kernel memory: 132k freed
/init: line 2: echo: not found
BUSYBOX_ECHO_OK
Linux (none) 2.6.32.59_stm24_0211 #44 PREEMPT <timestamp_removed> sh4
init  bin   dev
/init: line 6: echo: not found

BusyBox v1.36.1 (2026-12-29 12:22:25 +07) built-in shell
```

Real initramfs also reaches userspace-visible output (`tmp/boot-fixed8-realinit.log` shows `/init.rc` messages such as `[: not found` / `echo: not found`).

## Status / next

- TX userspace output on ttyAS0: fixed.
- RX/interactive shell still limited by missing ASC RX IRQ/ILC wiring in QEMU (shell reads stdin; no input path modeled).
- Real initramfs executes but its script expects applets/environment not fully present/working in this bring-up; needs follow-up.
