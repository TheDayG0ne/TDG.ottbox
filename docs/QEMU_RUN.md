# Запуск TDG.ottbox в QEMU (VIP1003G)

## Артефакты

- Kernel (STLinux 2.6.23.17_stm23_A27, vip19x3 config): `src/kernel-out/vmlinux`
- Patched kernel (обход CPU ID panic для QEMU): `src/kernel-out/vmlinux-patched`
- Initramfs (BusyBox + web/screen UI): `src/initramfs.cpio.gz`
- QEMU machine: `qemu-bench` (`-M vip1003g`, PR OpenIPC/qemu-bench#583)

## Запуск

```bash
# console
./scripts/run-qemu-vip1003g.sh --console

# graphics + console
./scripts/run-qemu-vip1003g.sh --graphics
```

Переменные окружения: `QEMU`, `KERNEL`, `INITRD`, `WORK`, `DISPLAY_BACKEND`.

## Статус

- Bare-metal SH4 UART smoke-test в `-M vip1003g` проходит.
- Linux VIP19x3 kernel стартует (в trace видно `sh_cpu_init` -> PMB init), но до userspace/консоли в текущем MVP машины может не доходить.
- Для полного boot нужны доработки модели ST40/STi7105 в QEMU (PMB/IRQ/ILC/TMU/ASC/clocking).

## Web UI

После успешного boot initramfs поднимает httpd на `/www` (порт 80). В графическом режиме QEMU показывает экран (когда будет реализован видеовывод STi7105); serial console доступен в обоих режимах.
