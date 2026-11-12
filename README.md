# BLOODMONEY! text localization

The builder targets SHROOMYCHRIST's Windows RPG Maker MV 1.0 release. It takes the
original itch.io ZIP and an explicit UTF-8 locale pack. It creates a separate
installation for each of the 30 VN Revival locales, with localized dialogue,
narration, three endings, settings, and credits. Each pack accounts for 214
source text slots. The builder requires the original ZIP.

Run from this directory with Python 3.9 or newer:

```bash
export BLOODMONEY_ARCHIVE="$HOME/Downloads/BLOODMONEY (1).zip"
python3 localize.py inventory --archive "$BLOODMONEY_ARCHIVE"
python3 -B -m unittest discover -s tests -v
python3 localize.py build --archive "$BLOODMONEY_ARCHIVE" --locale ru
python3 localize.py verify --archive "$BLOODMONEY_ARCHIVE" --locale ru
```

On this Mac, open **Launch BLOODMONEY Localized.command** and choose a locale.
From Terminal, pass a locale code as the first argument to select it directly.
**Launch BLOODMONEY Russian.command** selects Russian. Each installation has
its own NW.js profile and save directory in the existing BLOODMONEY CrossOver
bottle. The title screen, shop, and signs use the original English textures.
Voices use the original audio with localized dialogue text.

## Locale packs

Run `inventory` to find the source string, exact field path and stable ID.
Dialogue and scrolling text use map, event, page (one-based), and command
index (zero-based). Options use the runtime symbol and display field.
Use the site locale code as the filename and the pack's `locale` value.
Follow the schema in `locales/ru.json`. Set `fontProfile` to null for stock
fonts, or to a supported profile after checking the locale in game. Each entry
must carry the exact English source and the target text. Schema 2 accounts for
every source slot in `entries` or in `keep` with the original text and a reason.
Schema 1 is available for partial probes.

Arabic, Persian, Hebrew, Hindi, and Thai use the `noto-shaped` profile.
Stage the font and OFL license for the locale's script in the directory
listed in [the font manifest](renderers/shaping-fonts.json). The manifest
gives the pinned URLs and SHA-256 hashes. The builder verifies both files,
packages the renderer, and loads the shaped face alongside the original
game font.

Japanese, Korean, Simplified Chinese, and Traditional Chinese use the
`noto-cjk` profile. Stage the matching font and OFL license from the
[CJK font manifest](renderers/cjk-fonts.json) before rebuilding.

The builder rejects an unsupported archive, unknown locale pack or ID,
duplicates, stale source, and changed engine controls. It reopens each
serialized patch, compares each target, and checks every protected value
after undoing only the authorized replacements. It validates each resulting
game file before promoting the new directory into `dist/`. It refuses to
replace an existing build; input changes create a new build directory. An
unchanged pack can be reverified without recreating the test installation.

RPG Maker MV event commands 401 and 405 carry dialogue and scrolling text.
YEP Options Core decodes its labels and help from nested JSON in `plugins.js`.
The adapter decodes those fields without running the JavaScript. It preserves
event commands, conditions, plugin scripts and inactive records. Blank scroll
lines and default engine strings unused by these paths remain untouched.
The pinned source and layout checks apply only to this release.

## Runtime probe

Run `BLOODMONEY_PROBE_LOCALE=ru tests/run-crossOver-probe.command` on this Mac.
Replace `ru` with the desired locale code. It checks the verified
build in a disposable copy with a separate NW.js profile and loads
the runtime diagnostic after `main.js`. It drives the Options and New Game
handlers, advances the first dialogue, sends each message group through the
actual window renderer, and runs the scrolling credits through the game
interpreter. The receipt records layout findings, font loading and progression.
See the [handoff](HANDOFF.md) for coverage and limitations.

## Localization installer

Use the macOS or Windows archive in `dist/installer/`. Both include all 30
languages and an **English (original)** option.

- **macOS 14 or later** — Extract `BLOODMONEY-Mac-CrossOver.zip` and open
  **BLOODMONEY! — VN Revival.app**. It looks for the original Windows game in
  the BLOODMONEY CrossOver bottle. Use **Game folder…** if the game is elsewhere.
  The macOS app uses CrossOver to run the Windows game.
- **Windows 10 or 11 (64-bit)** — Extract the entire
  `BLOODMONEY-Windows.zip` archive and run **BLOODMONEY! Localization
  Installer.exe**. Keep the engine executable alongside it. Select the
  extracted **Click Me** folder if the installer is outside the game folder.

Close BLOODMONEY!, select a language, and click **Install localization**. Use
**Launch game** after the installer finishes. To change languages, reopen the
installer or select **Change language** on macOS. To return to English, pick
**English (original)**. The installer verifies the game build and the files it
will change, stores originals locally for restoration, and recovers interrupted
switches when it next runs. It leaves saves, voices, and artwork in place.

Rebuild on macOS with Command Line Tools for Xcode, Go 1.26 or later, Python 3,
ImageMagick and the x86-64 MinGW compiler and resource compiler. Stage the pinned
font files listed above. The only game input is the verified itch.io Windows ZIP.

```bash
installer/build.sh "$BLOODMONEY_ARCHIVE"
python3 -B installer/test_engine.py dist/installer-build/engine-arm64 "$BLOODMONEY_ARCHIVE"
(cd dist/installer && shasum -a 256 -c SHA256SUMS.txt)
```

Use `engine-amd64` instead of `engine-arm64` when running the engine test on
an Intel Mac. The local Mac bundle uses an ad hoc signature. The Windows
installer uses a native Win32 front end.
