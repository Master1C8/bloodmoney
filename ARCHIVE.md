# BLOODMONEY! source archive

The private `Master1C8/bloodmoney` repository retains the editable localization
for 30 languages, its source inventory adapter, renderer pins, installer
source, tests and editorial evidence. See [HANDOFF.md](HANDOFF.md) for the
locale decisions and prior checks. The canonical and localized glossaries
are maintained in `Master1C8/SiteForMods` under `data/games/bloodmoney`.

## Released artifact

- GitHub release: [installer-v1.0.0](https://github.com/Master1C8/bloodmoney/releases/tag/installer-v1.0.0).
- Release tag points to source revision `8c48c072ae5d527d8c067dfb1a9278f3992a3e6f`.
- `BLOODMONEY-Windows.zip`, 22,998,013 bytes.
  SHA-256 `c80dc117e50c7d0f2ba02792a2de83c9eccac2bb6b8e3e13a9a75a8e7b6b6f4f`.
- `SHA256SUMS.txt`, 89 bytes.
  SHA-256 `283d2a3368aa5ca4ef79feb826b1d7754b6af61a1d0cdcb296e2bf69013a32a2`.

## Restore and build

1. Check out the private repository. For the delivered source, use the
   `installer-v1.0.0` tag. Download both release assets and run
   `shasum -a 256 -c SHA256SUMS.txt` in their directory.
2. Download the developer's [BLOODMONEY! Windows ZIP](https://shroomychrist-studios.itch.io/bloodmoney)
   from itch.io. The verified file was upload 14583675, 304,734,187 bytes.
   Its SHA-256 is `759466c3685fa2082d88a0a41e25db5afdbcedd25f8b10e1d07345ce98d8eba8`.
   The normal build requires those exact bytes.
3. Restore each `file` from its pinned `url` to the `directory` in
   [shaping-fonts.json](renderers/shaping-fonts.json) and
   [cjk-fonts.json](renderers/cjk-fonts.json). Include the license files.
   Compare each file with the manifest's SHA-256 before building.
4. Install Python 3.9 or later, Go 1.26 or later, ImageMagick and the x86-64
   MinGW compiler and resource compiler. The verified macOS ARM64 Go archive
   was [go1.26.11.darwin-arm64.tar.gz](https://go.dev/dl/go1.26.11.darwin-arm64.tar.gz),
   SHA-256 `e3a42e67a7a8acf450ebada2b074c7ca863000ca514907b7185b45e8f5cdff57`.
   The other tested versions were Python 3.9.6, ImageMagick 7.1.2-32 and
   MinGW GCC 16.2.0. Set `GO_BIN` to the restored Go executable if it
   is outside your PATH.
5. Run the normal build from the checkout.

   ```sh
   python3 -B -m unittest discover -s tests -v
   installer/build.sh /absolute/path/to/BLOODMONEY.zip
   (cd dist/installer && shasum -a 256 -c SHA256SUMS.txt)
   ```

## Verification retained

On November 12, 2026, a clean export of the tagged source built with a fresh
Go cache, downloaded font inputs and the verified itch.io archive. All 11
tests passed. The rebuilt installer ZIP passed its generated checksum. All
254 member files of its embedded localization ZIP matched those embedded
in the published installer. The localization manifest SHA-256 was
`b575230e174b2c6cec8d6e751ddf1761e6ec486756f374bb9f43c527d16a1b73`.
ZIP entry timestamps differ across builds. The original release ZIP remains
available byte for byte from GitHub.

The published Windows installer successfully applied Russian to a fresh
installation in Windows 11 ARM64 under Parallels. All 30 expected file
states matched. The settings screen displayed Russian. The title menu
rendered `NEW GAME` and `SETTINGS` in English because the original title
textures are retained. The localized main-menu check failed.

VN Revival stores four gameplay screenshots per target language, 120 in
total. The uploaded files and order were verified. Full visual acceptance
of the gallery remains pending. The public release and gallery are
available from the [BLOODMONEY! game card](https://vnrevival.fun/share/bloodmoney).
