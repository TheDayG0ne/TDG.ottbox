#!/usr/bin/env bash
set -euo pipefail
# Build and install on a jailbroken Apple TV 3 over SSH.
# Usage: ATV3_HOST=root@apple-tv.local ./platforms/apple/appletv3/scripts/build-on-device.sh

HOST="${ATV3_HOST:-root@apple-tv.local}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

ssh "$HOST" 'mkdir -p /tmp/tdg-build'
scp "$ROOT/daemon/main.c" "$ROOT/daemon/Makefile" "$HOST:/tmp/tdg-build/"
scp -r "$ROOT/../../webui" "$HOST:/tmp/tdg-build/webui"
scp "$ROOT/launchd/ru.tdg.ottbox.daemon.plist" "$HOST:/tmp/tdg-build/"

ssh "$HOST" 'set -e
  cd /tmp/tdg-build
  cc -O2 -Wall -Wextra -std=c11 -o tdg-ottboxd main.c
  mkdir -p /usr/local/bin /usr/local/share/tdg-ottbox/webui /Library/LaunchDaemons
  cp tdg-ottboxd /usr/local/bin/tdg-ottboxd
  chmod 755 /usr/local/bin/tdg-ottboxd
  rm -rf /usr/local/share/tdg-ottbox/webui/*
  cp -R webui/* /usr/local/share/tdg-ottbox/webui/
  cp ru.tdg.ottbox.daemon.plist /Library/LaunchDaemons/
  launchctl unload /Library/LaunchDaemons/ru.tdg.ottbox.daemon.plist 2>/dev/null || true
  launchctl load -w /Library/LaunchDaemons/ru.tdg.ottbox.daemon.plist
  echo "TDG.ottbox installed. Check: http://$(ipconfig getifaddr en0 2>/dev/null || echo apple-tv-ip):8080/"
'
