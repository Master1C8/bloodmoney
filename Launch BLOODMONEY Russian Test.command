#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
archive="${BLOODMONEY_ARCHIVE:-$HOME/Downloads/BLOODMONEY (1).zip}"
game=$(python3 localize.py verify --archive "$archive" --locale ru)
windows_game="Z:${game//\//\\}"
export CX_GRAPHICS_BACKEND=dxvk

exec '/Applications/CrossOver.app/Contents/SharedSupport/CrossOver/bin/wine' \
    --bottle 'BLOODMONEY' \
    --workdir "$windows_game" \
    --cx-app "$windows_game\\BLOODMONEY!.exe" \
    --user-data-dir="$windows_game\\.nw-profile" \
    --disable-direct-composition --use-angle=d3d11 --in-process-gpu "$@"
