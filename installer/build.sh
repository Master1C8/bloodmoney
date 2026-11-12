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
for tool in "$go_bin" "$windows_cc" "$windows_rc" magick swiftc; do
    command -v "$tool" >/dev/null || { printf 'Missing build tool: %s\n' "$tool" >&2; exit 1; }
done
mkdir -p "$build" "$out"
python3 -B installer/payload.py "$archive" "$build"
export GOTOOLCHAIN=local CGO_ENABLED=0
(
    cd installer/engine
    for arch in arm64 amd64; do
        GOOS=darwin GOARCH="$arch" "$go_bin" build -trimpath -ldflags="-s -w" \
            -o "$build/engine-$arch" .
    done
    GOOS=windows GOARCH=amd64 "$go_bin" build -trimpath -ldflags="-s -w -H=windowsgui" \
        -o "$build/localization-engine.exe" .
)
app_name="BLOODMONEY! — VN Revival.app"
win_name="BLOODMONEY! — VN Revival Windows"
work="$(mktemp -d "$build/package.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT
app="$work/$app_name"
macos="$app/Contents/MacOS"
resources="$app/Contents/Resources"
windows="$work/$win_name"
mkdir -p "$macos" "$resources" "$windows" "$work/App.iconset"
cp installer/macos/InstallerApp.swift "$work/"
for arch in arm64 x86_64; do
    swiftc -target "${arch}-apple-macosx14.0" -swift-version 6 -parse-as-library \
        "$work/InstallerApp.swift" -o "$work/Installer-$arch"
done
lipo -create "$work/Installer-arm64" "$work/Installer-x86_64" -output "$macos/BloodmoneyInstaller"
lipo -create "$build/engine-arm64" "$build/engine-amd64" -output "$macos/localization-engine"
cp installer/macos/Info.plist "$app/Contents/"
cp "$build/Languages.json" "$resources/"
for size in 16 32 128 256 512; do
    for scale in 1 2; do
        pixels=$((size * scale))
        suffix=""
        if [[ "$scale" == 2 ]]; then suffix="@2x"; fi
        magick "$build/GameIcon.png" -resize "${pixels}x${pixels}" -background none -gravity center \
            -extent "${pixels}x${pixels}" "$work/App.iconset/icon_${size}x${size}${suffix}.png"
    done
done
iconutil -c icns "$work/App.iconset" -o "$resources/App.icns"
codesign --force --sign - "$macos/localization-engine"
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
ditto -c -k --keepParent "$app" "$work/BLOODMONEY-Mac-CrossOver.zip"

magick "$build/GameIcon.png" -define icon:auto-resize=256,128,64,48,32,16 "$work/Game.ico"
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
(cd "$work" && zip -q -r BLOODMONEY-Windows.zip "$win_name")
test "$(stat -f '%z' "$work/BLOODMONEY-Mac-CrossOver.zip")" -lt 100000000
test "$(stat -f '%z' "$work/BLOODMONEY-Windows.zip")" -lt 100000000
for name in BLOODMONEY-Mac-CrossOver.zip BLOODMONEY-Windows.zip; do
    unzip -tq "$work/$name"
done
for name in BLOODMONEY-Mac-CrossOver.zip BLOODMONEY-Windows.zip; do
    mv -f "$work/$name" "$out/$name"
done
(cd "$out" && shasum -a 256 BLOODMONEY-Mac-CrossOver.zip BLOODMONEY-Windows.zip > SHA256SUMS.txt)
ls -lh "$out"
