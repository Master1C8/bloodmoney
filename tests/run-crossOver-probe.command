#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")/.."
archive="${BLOODMONEY_ARCHIVE:-$HOME/Downloads/BLOODMONEY (1).zip}"
game=$(python3 localize.py verify --archive "$archive" --locale ru)
probe=$(mktemp -d "$PWD/dist/probe.XXXXXXXX")
python3 - "$game" "$probe" <<'PY'
from pathlib import Path
import shutil
import sys

source, probe = map(Path, sys.argv[1:])
for entry in source.iterdir():
    if entry.name.startswith(".") or entry.suffix in (".log", ".dxvk-cache"):
        continue
    if entry.is_dir():
        ignored = shutil.ignore_patterns("save") if entry.name == "www" else None
        shutil.copytree(entry, probe / entry.name, ignore=ignored)
    else:
        shutil.copy2(entry, probe / entry.name)
index = probe / "www/index.html"
page = index.read_text()
if page.count("</body>") != 1:
    raise ValueError("Unexpected game HTML")
index.write_text(page.replace("</body>", '<script src="runtime-probe.js"></script></body>'))
shutil.copy2("tests/runtime-probe.js", probe / "www/runtime-probe.js")
PY
printf 'Probe working folder: %s\n' "$probe"
windows_game="Z:${probe//\//\\}"
export CX_GRAPHICS_BACKEND=dxvk
'/Applications/CrossOver.app/Contents/SharedSupport/CrossOver/bin/wine' \
    --bottle 'BLOODMONEY' \
    --workdir "$windows_game" \
    --cx-app "$windows_game\\BLOODMONEY!.exe" \
    --user-data-dir="$windows_game\\.nw-profile" \
    --disable-direct-composition --use-angle=d3d11 --in-process-gpu \
    --enable-logging=stderr >"$probe/wine.log" 2>&1
python3 - "$probe/probe-result.json" <<'PY'
import json
import sys

with open(sys.argv[1]) as source:
    result = json.load(source)
print(json.dumps(result, ensure_ascii=False, indent=2))
sys.exit(0 if result["status"] == "pass" else 1)
PY
