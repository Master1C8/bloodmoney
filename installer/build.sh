#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")/.."
root="$PWD"
archive="${1:-${BLOODMONEY_ARCHIVE:-$HOME/Downloads/BLOODMONEY (1).zip}}"
out="$root/dist/installer"
build="$root/dist/installer-build"
go_bin="${GO_BIN:-go}"
windows_cc="${WINDOWS_CC:-x86_64-w64-mingw32-gcc}"
windows_rc="${WINDOWS_WINDRES:-x86_64-w64-mingw32-windres}"
for tool in "$go_bin" "$windows_cc" "$windows_rc" magick; do
    command -v "$tool" >/dev/null || { printf 'Missing build tool: %s\n' "$tool" >&2; exit 1; }
done
mkdir -p "$build" "$out"
python3 -B installer/payload.py "$archive" "$build"
export GOTOOLCHAIN=local CGO_ENABLED=0
(
    cd installer/engine
    GOOS=windows GOARCH=amd64 "$go_bin" build -trimpath -ldflags="-s -w -H=windowsgui" \
        -o "$build/localization-engine.exe" .
)
win_name="BLOODMONEY! — VN Revival Windows"
package="BLOODMONEY-Windows.zip"
work="$(mktemp -d "$build/package.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT
windows="$work/$win_name"
mkdir -p "$windows"

artwork="$root/installer/windows/artwork"
magick "$build/GameIcon.png" -define icon:auto-resize=256,128,64,48,32,16 "$work/Installer.ico"
magick "$artwork/sidebar.png" -resize 136x136 -alpha off -type TrueColor "BMP3:$work/Sidebar.bmp"
cp installer/windows/Installer.{rc,manifest} "$work/"
(cd "$work" && "$windows_rc" Installer.rc -O coff -o InstallerResources.o)
"$windows_cc" -std=c11 -O2 -Wall -Wextra -Werror -municode -mwindows -I"$build" \
    installer/windows/Installer.c "$work/InstallerResources.o" \
    -o "$windows/BLOODMONEY! Localization Installer.exe" -lcomctl32 -lshell32 -lole32 -lgdi32
cp "$build/localization-engine.exe" "$windows/"
printf '%s\r\n' 'BLOODMONEY! localization installer' \
    'Extract this entire ZIP and open BLOODMONEY! Localization Installer.exe.' \
    'Close the game, select its extracted Windows folder and choose a language.' \
    'Choose English (original) to restore the original files.' > "$windows/Read Me.txt"
(cd "$work" && zip -q -r "$package" "$win_name")
test "$(wc -c < "$work/$package")" -lt 100000000
unzip -tq "$work/$package"
(cd "$work" && shasum -a 256 "$package" > SHA256SUMS.txt)
mv -f "$work/$package" "$work/SHA256SUMS.txt" "$out/"
ls -lh "$out/$package" "$out/SHA256SUMS.txt"
