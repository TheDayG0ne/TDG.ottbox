#!/usr/bin/env python3
"""Apply temporary VIP19x3 QEMU bring-up binary patches to a relinked vmlinux.

Patches (SH4 little-endian):
- stm_pad_claim: return 1 (non-NULL) so ASC pad claim check passes in QEMU
- init_jffs2_fs: return 0
- stm_afm_nand_init: return 0
- movca.l r0,@rn -> mov.l r0,@rn in executable sections (QEMU movca.l hang workaround)

This is a temporary hack for QEMU bring-up only.
"""
import argparse, os, re, subprocess, sys

PATCHES = {
    "stm_pad_claim": bytes([0x01, 0xE0, 0x0B, 0x00, 0x09, 0x00]),      # mov #1,r0; rts; nop
    "init_jffs2_fs": bytes([0x00, 0xE0, 0x0B, 0x00, 0x09, 0x00]),      # mov #0,r0; rts; nop
    "stm_afm_nand_init": bytes([0x00, 0xE0, 0x0B, 0x00, 0x09, 0x00]),  # mov #0,r0; rts; nop
}

def read_sections(readelf, path):
    out = subprocess.check_output([readelf, "-S", path], text=True)
    sections = []
    for line in out.splitlines():
        m = re.search(r"\[\s*\d+\]\s+(\S+)\s+\S+\s+([0-9a-fA-F]+)\s+([0-9a-fA-F]+)\s+([0-9a-fA-F]+)", line)
        if m:
            sections.append((m.group(1), int(m.group(2),16), int(m.group(3),16), int(m.group(4),16)))
    return sections

def vma_to_off(sections, vma):
    for name, addr, off, size in sections:
        if size > 0 and addr <= vma < addr + size:
            return off + (vma - addr), name
    return None, None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("vmlinux")
    ap.add_argument("--nm", default="sh4-motorola-linux-uclibc-nm")
    ap.add_argument("--readelf", default="readelf")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    nm_out = subprocess.check_output([args.nm, "-n", args.vmlinux], text=True)
    syms = {}
    for line in nm_out.splitlines():
        parts = line.strip().split()
        if len(parts) == 3:
            syms[parts[2]] = int(parts[0], 16)
    sections = read_sections(args.readelf, args.vmlinux)
    data = bytearray(open(args.vmlinux, "rb").read())

    for name, patch in PATCHES.items():
        if name not in syms:
            print(f"MISSING SYMBOL: {name}", file=sys.stderr)
            sys.exit(2)
        vma = syms[name]
        off, sec = vma_to_off(sections, vma)
        if off is None:
            print(f"NO SECTION FOR: {name} {hex(vma)}", file=sys.stderr)
            sys.exit(3)
        old = bytes(data[off:off+len(patch)])
        print(f"{name} vma={hex(vma)} sec={sec} off={hex(off)} old={old.hex()} new={patch.hex()}")
        data[off:off+len(patch)] = patch

    # movca.l r0,@rn (C3 0n LE bytes) -> mov.l r0,@rn (02 2n) in executable sections.
    # QEMU SH4 movca.l emulation can hang (observed in memset during VIP19x3 bring-up).
    movca = 0
    for name, addr, off, size in sections:
        # detect executable by reading flags via readelf -S is awkward here; use common names
        if not (name.startswith('.text') or name.startswith('.init.text') or name.startswith('.exit.text') or name == '.uncached'):
            continue
        end = off + size
        i = off
        while i + 1 < end:
            if data[i] == 0xC3 and (data[i + 1] & 0xF0) == 0x00:
                n = data[i + 1] & 0x0F
                data[i] = 0x02
                data[i + 1] = 0x20 | n
                movca += 1
                i += 2
            else:
                i += 2
    print(f"movca.l patched: {movca} (exec sections)")

    if not args.dry_run:
        open(args.vmlinux, "wb").write(data)
        print("patched")
    else:
        print("dry-run")

if __name__ == "__main__":
    main()
