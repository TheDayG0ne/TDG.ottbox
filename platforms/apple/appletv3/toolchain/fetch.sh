#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
. "$ROOT/manifest.env"

mkdir -p "$ROOT/sdks" "$ROOT/bin"

if [ ! -d "$ROOT/theos" ]; then
  git clone --recursive "$THEOS_REPO" "$ROOT/theos"
fi

if [ ! -d "$ROOT/sdks-repo" ]; then
  git clone --depth 1 "$SDKS_REPO" "$ROOT/sdks-repo"
fi

ln -sfn "$ROOT/sdks-repo/$IPHONEOS_SDK" "$ROOT/theos/sdks/$IPHONEOS_SDK"

if [ ! -x "$ROOT/bin/ldid" ]; then
  curl -L -o "$ROOT/bin/ldid" "$LDID_URL"
  chmod +x "$ROOT/bin/ldid"
fi

echo "THEOS=$ROOT/theos"
echo "SDK=$ROOT/theos/sdks/$IPHONEOS_SDK"
echo "LDID=$ROOT/bin/ldid"
