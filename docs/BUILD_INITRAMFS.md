# VIP1003G QEMU initramfs (BusyBox + web UI)

## Inputs
- Toolchain: `/home/thedayg0ne/vip1003g_work/sdk/toolchain/st40/2.1.2.1/bin/sh4-motorola-linux-uclibc-gcc` (GCC 4.3.4, SH4, uClibc)
- 32-bit libz workaround (needed to run 32-bit toolchain binaries on this host):  
  `export LD_LIBRARY_PATH=/home/thedayg0ne/vip1003g_work/tmp/zlib_extract/usr/lib/i386-linux-gnu:$LD_LIBRARY_PATH`
- BusyBox source: `/home/thedayg0ne/vip1003g_work/src/busybox-1.36.1.tar.bz2` (extracted to `/home/thedayg0ne/vip1003g_work/src/busybox-1.36.1`)
- Web UI: `/home/thedayg0ne/vip1003g_work/src/webui/` (index.html, style.css, app.js, assets/)

## BusyBox build (static, SH4)

The ST40/uClibc sysroot shipped without kernel `asm/` and `linux/` headers. A small header overlay was created (symlinks only) to supply them for the build:
- `/home/thedayg0ne/vip1003g_work/tmp/khdrs/asm` -> `/usr/lib/linux/uapi/sh/asm` (host SH UAPI headers)
- `/home/thedayg0ne/vip1003g_work/tmp/khdrs/asm-generic` -> `/usr/x86_64-linux-gnu/include/asm-generic`
- `/home/thedayg0ne/vip1003g_work/tmp/khdrs/linux` -> `/usr/include/linux`

Commands:

```sh
cd /home/thedayg0ne/vip1003g_work/src
tar -xjf busybox-1.36.1.tar.bz2
cd busybox-1.36.1

export PATH=/home/thedayg0ne/vip1003g_work/sdk/toolchain/st40/2.1.2.1/bin:$PATH
export LD_LIBRARY_PATH=/home/thedayg0ne/vip1003g_work/tmp/zlib_extract/usr/lib/i386-linux-gnu:$LD_LIBRARY_PATH
export CROSS_COMPILE=sh4-motorola-linux-uclibc-

make allnoconfig
# then applied a minimal config (python one-liner) enabling: CONFIG_STATIC=y, ash (+ ASH_INTERNAL_GLOB),
# mount/umount, coreutils (ls/cp/mv/rm/cat/echo/...), ifconfig/ip/route/ping, telnetd, httpd,
# init/getty/halt/poweroff/reboot, wget/tar/gzip/cpio/vi, etc.  Disabled TC and SHA*_HWACCEL.
# Important for this uClibc: CONFIG_ASH_INTERNAL_GLOB=y (uClibc glob() is buggy; ash #errors without it).
yes "" | make oldconfig

make -j4 EXTRA_CFLAGS="-I/home/thedayg0ne/vip1003g_work/tmp/khdrs"
```

### Build notes / fixes
- `CONFIG_STATIC=y` set; linked static (`-static` via busybox kbuild). Final link: `crypt`.
- `CONFIG_TC` disabled (commonly problematic / not needed).
- `CONFIG_SHA1_HWACCEL/CONFIG_SHA256_HWACCEL/CONFIG_SHA3_HWACCEL` disabled.
- `CONFIG_ASH_INTERNAL_GLOB=y` required: ash refuses to build against uClibc without it.
- Minimal config chosen (instead of defconfig) to avoid old-uClibc/header incompatibilities (nand/mtd, ping6 icmp6 headers, stat nanosecond fields, etc.). The resulting applet set covers the initramfs/QEMU needs.

### Result
- Binary: `/home/thedayg0ne/vip1003g_work/src/busybox-1.36.1/busybox`
- `file`: ELF 32-bit LSB executable, Renesas SH, version 1 (SYSV), **statically linked**, stripped
- `readelf`: Machine=Renesas / SuperH SH, Flags=0x9 sh4, Entry=0x400f50
- Size: ~590K (stripped)

## Initramfs

Tree: `/home/thedayg0ne/vip1003g_work/src/initramfs/`

Contents:
- `/bin/busybox` (+ minimal boot symlinks: sh/ash/mount/umount/mkdir/switch_root; full applet symlinks installed at boot via `busybox --install -s`)
- `/init` (executable): mounts proc/sys/devtmpfs/devpts/tmp, sets hostname `vip1003g`, brings up `lo` and `eth0` (10.0.2.15/24, gw 10.0.2.2 for QEMU user-net), starts `telnetd -l /bin/sh -p 23` and `httpd -h /www -p 80`, then drops to an interactive shell on console (cttyhack/setsid when available, fallback to `sh </dev/console`).
- `/www/` web UI copied from `/home/thedayg0ne/vip1003g_work/src/webui/` (index.html, style.css, app.js, assets/, README.md)
- `/etc/profile`, `/etc/hosts`, `/etc/passwd`, `/etc/group`
- dirs: `/dev,/proc,/sys,/tmp,/root,/usr/bin,/usr/sbin,/sbin`

Device nodes (`/dev/console`, `/dev/null`, `/dev/tty`, `/dev/zero`) were created and packed inside a single `fakeroot` session so they are stored as proper device nodes in the cpio.

### Pack command
```sh
cd /home/thedayg0ne/vip1003g_work/src/initramfs
rm -f dev/console dev/null dev/tty dev/zero
fakeroot sh -c '
  set -e
  mknod -m 600 dev/console c 5 1
  mknod -m 666 dev/null c 1 3
  mknod -m 666 dev/tty c 5 0
  mknod -m 666 dev/zero c 1 5
  find . -print0 | cpio --null -H newc -o | gzip -9 > /home/thedayg0ne/vip1003g_work/src/initramfs.cpio.gz
'
```

## Output / deliverable
- Initramfs image: `/home/thedayg0ne/vip1003g_work/src/initramfs.cpio.gz` (cpio newc, gzip; ~482K)
- Suitable for: `qemu-system-sh4 ... -initrd /home/thedayg0ne/vip1003g_work/src/initramfs.cpio.gz` (with a SH4 kernel; kernel cmdline e.g. `rdinit=/init console=...`)

## Quick sanity checks
```sh
file /home/thedayg0ne/vip1003g_work/src/busybox-1.36.1/busybox
gzip -dc /home/thedayg0ne/vip1003g_work/src/initramfs.cpio.gz | cpio -t | grep -E 'init|bin/busybox|www/index.html|dev/console'
```
