#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")/.."
archive="${BLOODMONEY_ARCHIVE:-$HOME/Downloads/BLOODMONEY (1).zip}"
locale="${BLOODMONEY_PROBE_LOCALE:-ru}"
game=$(python3 localize.py verify --archive "$archive" --locale "$locale")
mode="${BLOODMONEY_PROBE_MODE:-localization}"
case "$mode" in
    localization) script=tests/runtime-probe.js ;;
    renderer|renderer-cjk) script=tests/script-renderer-probe.js ;;
    renderer-shaping) script=tests/shaping-renderer-probe.js ;;
    *) printf 'Unknown probe mode\n' >&2; exit 2 ;;
esac
probe=$(mktemp -d "$PWD/dist/probe.XXXXXXXX")
python3 - "$game" "$probe" "$script" "locales/$locale.json" "$mode" <<'PY'
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import sys

source, probe, script, pack = map(Path, sys.argv[1:5])

def copy_game_file(src, dst):
    if sys.platform == "darwin":
        # APFS clones keep the probe's writes independent without duplicating large media.
        subprocess.run(["/bin/cp", "-cp", src, dst], check=True)
        return dst
    return shutil.copy2(src, dst)

for entry in source.iterdir():
    if entry.name.startswith(".") or entry.suffix in (".log", ".dxvk-cache"):
        continue
    if entry.is_dir():
        ignored = shutil.ignore_patterns("save") if entry.name == "www" else None
        shutil.copytree(entry, probe / entry.name, ignore=ignored, copy_function=copy_game_file)
    else:
        copy_game_file(entry, probe / entry.name)
index = probe / "www/index.html"
page = index.read_text()
if page.count("</body>") != 1:
    raise ValueError("Unexpected game HTML")
index.write_text(page.replace("</body>", '<script src="runtime-probe.js"></script></body>'))
shutil.copy2(script, probe / "www/runtime-probe.js")
shutil.copy2(pack, probe / "www/probe-pack.json")
def stage_fonts(manifest, records):
    for record in records:
        asset = Path(manifest["directory"]) / record["file"]
        payload = asset.read_bytes()
        if hashlib.sha256(payload).hexdigest() != record["sha256"]:
            raise ValueError(f"Unexpected probe font input: {asset}")
        (probe / "www/fonts" / asset.name).write_bytes(payload)

if sys.argv[5] == "renderer-cjk":
    manifest = json.loads(Path("renderers/cjk-fonts.json").read_bytes())
    stage_fonts(manifest, (*manifest["fonts"].values(), manifest["license"]))
    for renderer in ("cjk-lines.js", "cjk-message.js"):
        shutil.copy2("renderers/" + renderer, probe / "www" / renderer)
elif sys.argv[5] == "renderer-shaping":
    manifest = json.loads(Path("renderers/shaping-fonts.json").read_bytes())
    stage_fonts(manifest, (record for script in manifest["scripts"].values() for record in script.values()))
    for renderer in ("shaped-lines.js", "shaped-message.js"):
        shutil.copy2("renderers/" + renderer, probe / "www" / renderer)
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
    --disable-background-networking --disable-background-timer-throttling \
    --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --no-first-run \
    --enable-logging=stderr --log-level=1 >"$probe/wine.log" 2>&1
python3 - "$probe/probe-result.json" <<'PY'
import json
import sys

with open(sys.argv[1]) as source:
    result = json.load(source)
print(json.dumps(result, ensure_ascii=False, indent=2))
sys.exit(0 if result["status"] == "pass" else 1)
PY
