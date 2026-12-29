# QEMU smoke tests

## hello_sh4 (bare-metal)

Minimal SH4 bare-metal UART hello for the `vip1003g` qemu-bench machine.
Writes to ST ASC `ttyAS0` (0xFD031004) and loops.

Build (needs ST40 toolchain from `vip1003g-sdk`):
```bash
export PATH=/path/to/toolchain/st40/2.1.2.1/bin:$PATH
sh4-motorola-linux-uclibc-gcc -m4 -nostdlib -nostartfiles -ffreestanding -Os \
  -Wl,-T,link.ld -Wl,--build-id=none -o hello_sh4.elf hello_sh4.c
sh4-motorola-linux-uclibc-objcopy -O binary hello_sh4.elf hello_sh4.bin
```

Run in qemu-bench (after building qemu-system-sh4eb):
```bash
./qemu-src/build/qemu-system-sh4eb -M vip1003g -m 256M -nographic \
  -kernel hello_sh4.bin
```
