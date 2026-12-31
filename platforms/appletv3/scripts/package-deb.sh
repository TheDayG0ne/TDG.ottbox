#!/usr/bin/env bash
set -euo pipefail

# Skeleton packager for jailbroken Apple TV 3 (dpkg-deb).
# Expects built binaries in ../daemon and ../onscreen/.theos/_/ (Theos layout).

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${ROOT}/dist"
PKGROOT="${OUT}/pkgroot"
VERSION="${VERSION:-0.1.0}"

rm -rf "$PKGROOT"
mkdir -p "$PKGROOT/DEBIAN" "$PKGROOT/usr/local/bin" "$PKGROOT/usr/local/share/tdg-ottbox/webui" \
         "$PKGROOT/Library/LaunchDaemons" "$OUT"

cat > "$PKGROOT/DEBIAN/control" <<CONTROL
Package: ru.tdg.ottbox
Name: TDG.ottbox
Version: ${VERSION}
Section: Utilities
Architecture: iphoneos-arm
Maintainer: TheDayG0ne
Description: TDG.ottbox screen + web interface service for jailbroken Apple TV 3 (skeleton)
CONTROL

if [ -f "$ROOT/daemon/tdg-ottboxd" ]; then
  install -m 755 "$ROOT/daemon/tdg-ottboxd" "$PKGROOT/usr/local/bin/tdg-ottboxd"
fi
install -m 644 "$ROOT/launchd/ru.tdg.ottbox.daemon.plist" "$PKGROOT/Library/LaunchDaemons/ru.tdg.ottbox.daemon.plist"

# Shared web UI
cp -R "$ROOT/../../webui/"* "$PKGROOT/usr/local/share/tdg-ottbox/webui/" 2>/dev/null || true

dpkg-deb --build "$PKGROOT" "$OUT/ru.tdg.ottbox_${VERSION}_iphoneos-arm.deb"
echo "Built: $OUT/ru.tdg.ottbox_${VERSION}_iphoneos-arm.deb"
