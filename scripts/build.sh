#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BR_DIR="${BR_DIR:-$ROOT/third_party/buildroot}"
DEFCONFIG="${1:-}"
if [ -z "$DEFCONFIG" ]; then
  echo "Usage: $0 <defconfig>" >&2
  echo "Available configs:" >&2
  ls -1 "$ROOT/buildroot-external/configs" >&2
  exit 1
fi
if [ ! -d "$BR_DIR" ]; then
  echo "Buildroot not found. Run ./scripts/fetch-buildroot.sh first." >&2
  exit 1
fi
OUT="$ROOT/output/$DEFCONFIG"
mkdir -p "$OUT"
make -C "$BR_DIR" O="$OUT" BR2_EXTERNAL="$ROOT/buildroot-external" "$DEFCONFIG"
make -C "$BR_DIR" O="$OUT" BR2_EXTERNAL="$ROOT/buildroot-external" -j"$(nproc)"
echo "Build output: $OUT/images"
