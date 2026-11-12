# BLOODMONEY! text localization

The builder targets SHROOMYCHRIST's Windows RPG Maker MV 1.0 release. It takes the
original itch.io ZIP and an explicit UTF-8 locale pack. It creates a separate
installation with Russian dialogue, narration, three endings, settings, and credits.
The Russian pack covers 201 translated slots and 13 credited names, titles or other
identifiers that retain their source spelling. It uses the bundled M+ 1m face for
Cyrillic and the ellipsis, with Comic Kids for the original Latin characters.
The builder requires the original ZIP.

Run from this directory with Python 3.9 or newer:

```bash
export BLOODMONEY_ARCHIVE="$HOME/Downloads/BLOODMONEY (1).zip"
python3 localize.py inventory --archive "$BLOODMONEY_ARCHIVE"
python3 -B -m unittest discover -s tests -v
python3 localize.py build --archive "$BLOODMONEY_ARCHIVE" --locale ru
python3 localize.py verify --archive "$BLOODMONEY_ARCHIVE" --locale ru
```

On this Mac, open **Launch BLOODMONEY Russian.command** after building.
Use **Launch BLOODMONEY Localized.command** to choose another built locale.
From Terminal, pass a locale code as the first argument to select it directly.
It uses the existing BLOODMONEY CrossOver bottle and the same graphics settings
as the English launcher. The Russian installation has its own NW.js profile and
game save directory. Allow time for the initial CrossOver start and game asset
preload. The original textures include English text on the title screen, shop
and signs. Voices use the original audio with Russian dialogue text.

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

Run `tests/run-crossOver-probe.command` on this Mac. It checks the verified
Russian build in a disposable copy with a separate NW.js profile and loads
the runtime diagnostic after `main.js`. It drives the Options and New Game
handlers, advances the first dialogue, sends each message group through the
actual window renderer, and runs the scrolling credits through the game
interpreter. The receipt records layout findings, font loading and progression.
See the [handoff](HANDOFF.md) for coverage and limitations.
