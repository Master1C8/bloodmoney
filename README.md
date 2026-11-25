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
Localized builds apply a tighter line interval and a small left inset to the
bottom speech bubble on the booth map. This keeps the fourth line above the
painted outline and leaves room for glyphs with a negative left bearing.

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

On **64-bit Windows**, extract the entire `dist/installer/BLOODMONEY-Windows.zip`
archive and run **BLOODMONEY! Localization Installer.exe**. Keep the engine
executable alongside it. The installer looks next to itself and in
`%ProgramFiles%\BLOODMONEY`. If it needs a path, select the extracted
game folder or its **Click Me** subfolder.

Close BLOODMONEY!, select a language, and click **Install localization**. Use
**Launch game** after the installer finishes. To change languages, reopen the
installer and pick from its 30 languages. To return to English, pick
**English (original)**. The installer verifies the game build and the files it
will change, stores originals locally for restoration, and recovers interrupted
switches when it next runs. It leaves saves, voices, and artwork in place.
To update an existing localization, select its language again in the new
installer. The installer recognizes the previous booth layout and the original
VN Revival Greek dialogue when updating the same game folder.

In CrossOver, select **DXVK** under the bottle's **Advanced Settings → Graphics**
before launching the game. The installer supplies the game's graphics flags
when it detects Wine.

The build script cross-compiles for Windows using Go 1.26 or later, Python 3,
ImageMagick, and the x86-64 MinGW compiler and resource compiler. Stage the
pinned font files listed above and use the verified itch.io Windows ZIP.
See [the source archive](ARCHIVE.md) for the retained installer, pinned inputs
and verification evidence.

```bash
installer/build.sh "$BLOODMONEY_ARCHIVE"
(cd dist/installer && shasum -a 256 -c SHA256SUMS.txt)
```

Run `installer/test_engine.py` with the extracted Windows engine and the
original game ZIP to verify all locale switches on a disposable fixture. For
developer testing through the local BLOODMONEY CrossOver bottle, also pass
`--crossover /path/to/CrossOver/bin/wine`.
