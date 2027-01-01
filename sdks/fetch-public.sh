#!/usr/bin/env bash
set -euo pipefail

# Download public SDK sources into local workdir (NOT into git repo).
# Usage: ./sdks/fetch-public.sh [all|infomir|histb|sml482]

ROOT="${TDG_SDK_ROOT:-/home/thedayg0ne/vip1003g_work/sdk}"
mkdir -p "$ROOT"
WHAT="${1:-all}"

clone_or_update() {
  local url="$1" dir="$2"
  if [ -d "$dir/.git" ]; then
    echo "[update] $dir"
    git -C "$dir" pull --ff-only || true
  else
    echo "[clone] $url -> $dir"
    mkdir -p "$(dirname "$dir")"
    git clone --depth 1 "$url" "$dir"
  fi
}

case "$WHAT" in
  all|infomir)
    clone_or_update https://github.com/Nepose/MAG_Software_Portal "$ROOT/infomir/MAG_Software_Portal"
    ;;&
  all|histb)
    clone_or_update https://github.com/07bug/HiSTBLinuxV100R005C00SPC060 "$ROOT/histb/HiSTBLinuxV100R005C00SPC060"
    clone_or_update https://github.com/glinuz/hi3798mv100 "$ROOT/histb/hi3798mv100"
    ;;&
  all|sml482)
    clone_or_update https://github.com/sw3nlab/sml482hd "$ROOT/smartlabs/sml482hd"
    clone_or_update https://github.com/kilobyt1/sml482-gentoo "$ROOT/smartlabs/sml482-gentoo"
    ;;&
  all|infomir|histb|sml482) ;;
  *) echo "unknown target: $WHAT"; exit 2;;
esac

echo "Done. SDK root: $ROOT"
