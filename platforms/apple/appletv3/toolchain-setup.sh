#!/usr/bin/env bash
set -euo pipefail
# Setup Theos + iOS SDK + ldid for building TDG.ottbox ATV3 binaries.
# Artifacts go to the chosen work directory (default: platforms/apple/appletv3/toolchain).

WORK="${1:-$(cd "$(dirname "$0")" && pwd)/toolchain}"
mkdir -p "$WORK"

if [ ! -d "$WORK/theos" ]; then
  git clone --recursive https://github.com/theos/theos.git "$WORK/theos"
fi

if [ ! -d "$WORK/theos-sdks" ]; then
  git clone --depth 1 https://github.com/theos/sdks.git "$WORK/theos-sdks"
fi

ln -sfn "$WORK/theos-sdks/iPhoneOS9.3.sdk" "$WORK/theos/sdks/iPhoneOS9.3.sdk"

if [ ! -x "$WORK/bin/ldid" ]; then
  mkdir -p "$WORK/bin"
  curl -L -o "$WORK/bin/ldid" "https://github.com/ProcursusTeam/ldid/releases/download/v2.1.5-procursus7/ldid_linux_x86_64"
  chmod +x "$WORK/bin/ldid"
fi

echo "THEOS=$WORK/theos"
echo "SDK=$WORK/theos/sdks/iPhoneOS9.3.sdk"
echo "LDID=$WORK/bin/ldid"
echo "Done. For daemon build you also need an armv7 Mach-O linker (ld64) compatible with your clang."
