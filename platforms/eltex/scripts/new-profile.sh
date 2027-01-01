#!/usr/bin/env bash
set -euo pipefail
MODEL="${1:-}"
[ -n "$MODEL" ] || { echo "usage: $0 NV-xxx"; exit 1; }
slug=$(echo "$MODEL" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]/-/g')
out="$(dirname "$0")/../profiles/eltex-${slug}.yaml"
if [ -e "$out" ]; then echo "exists: $out"; exit 1; fi
cat > "$out" <<YAML
id: eltex-${slug}
vendor: Eltex
model: ${MODEL}
family: Eltex NV series
status: placeholder
stock:
  os: TBD
  shell: unknown
  update: unknown
hardware:
  soc: unknown
  cpu: unknown
  ram: unknown
  storage: unknown
  video: unknown
  interfaces: []
tdg_ottbox:
  target: generic-arm-linux-or-android-app
  ui: webui + screen-ui
  modes:
    - tv
    - player
    - kiosk
  status: scaffold
  notes: "Fill after UART/dump/datasheet confirmation."
bringup:
  uart: TBD
  bootloader: TBD
  flash_layout: TBD
  root_access: TBD
  install_method:
    - TBD
YAML
echo "$out"
