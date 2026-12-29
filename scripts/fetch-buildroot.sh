#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BR_VERSION="${BR_VERSION:-2024.02.9}"
BR_DIR="${BR_DIR:-$ROOT/third_party/buildroot}"
mkdir -p "$ROOT/third_party"
if [ -d "$BR_DIR/.git" ]; then
  echo "Buildroot already present: $BR_DIR"
  exit 0
fi
if [ -d "$BR_DIR" ]; then
  echo "Directory exists but is not a git repo: $BR_DIR" >&2
  exit 1
fi
git clone --depth 1 --branch "$BR_VERSION" https://git.busybox.net/buildroot "$BR_DIR"
echo "Buildroot cloned to $BR_DIR"
