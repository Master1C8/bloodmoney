#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
archive="${BLOODMONEY_ARCHIVE:-$HOME/Downloads/BLOODMONEY (1).zip}"
if [ "$#" -gt 0 ]; then
    locale="$1"
    shift
else
    choices=()
    for pack in locales/*.json; do
        code="${pack##*/}"
        choices+=("${code%.json}")
    done
    PS3="Select a locale: "
    select locale in "${choices[@]}"; do
        if [ -n "$locale" ]; then break; fi
        printf 'Choose a locale number.\n' >&2
    done
    if [ -z "${locale:-}" ]; then exit 1; fi
fi

game=$(python3 localize.py verify --archive "$archive" --locale "$locale")
windows_game="Z:${game//\//\\}"
export CX_GRAPHICS_BACKEND=dxvk

exec '/Applications/CrossOver.app/Contents/SharedSupport/CrossOver/bin/wine' \
    --bottle 'BLOODMONEY' \
    --workdir "$windows_game" \
    --cx-app "$windows_game\\BLOODMONEY!.exe" \
    --user-data-dir="$windows_game\\.nw-profile" \
    --disable-direct-composition --use-angle=d3d11 --in-process-gpu "$@"
