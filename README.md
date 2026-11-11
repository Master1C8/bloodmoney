# BLOODMONEY! text localization

The builder targets SHROOMYCHRIST's Windows RPG Maker MV 1.0 release. It takes the
original itch.io ZIP and an explicit UTF-8 locale pack. It creates a separate
test installation. The installed English game and its saves stay in their
original location. Game art, textures, font binaries, audio, and executable files are
copied byte for byte. The Russian pack adds a font rule that uses the bundled
M+ 1m face for Cyrillic and keeps Comic Kids for Latin text. The ZIP is required and is not part of this repository.

Run from this directory with Python 3.9 or newer:

```bash
export BLOODMONEY_ARCHIVE="$HOME/Downloads/BLOODMONEY (1).zip"
python3 localize.py inventory --archive "$BLOODMONEY_ARCHIVE"
python3 -B -m unittest discover -s tests -v
python3 localize.py build --archive "$BLOODMONEY_ARCHIVE" --locale ru
python3 localize.py verify --archive "$BLOODMONEY_ARCHIVE" --locale ru
```

On this Mac, open **Launch BLOODMONEY Russian Test.command** after building.
It uses the existing BLOODMONEY CrossOver bottle and the same graphics settings
as the English launcher. The test installation has its own NW.js profile and
game save directory. Allow time for the initial CrossOver start and game asset
preload. To see the Cyrillic sample, choose **New Game**. **Settings**
shows the Russian option labels and help. The credits contain one test heading.
The menu artwork, remaining dialogue, voices, and credits remain in English.

## Locale packs

Run `inventory` to find the source string, exact field path and stable ID.
Dialogue and scrolling text use map, event, page (one-based), and command
index (zero-based). Options use the runtime symbol and display field.
Use the site locale code as the filename and the pack's `locale` value.
Follow the schema in `locales/ru.json`. Set `fontProfile` to null for stock
fonts, or to a supported profile after checking the locale in game. Each entry must carry the exact
English source and the target text. Slots omitted from a test pack stay
in English. A full release requires the separate editorial and coverage gates
in the [handoff](HANDOFF.md).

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
the runtime diagnostic after `main.js`. It drives the actual Options and New
Game scene handlers, advances the opening dialogue, and runs the original
scrolling-credit commands through the map renderer. It verifies that the
Cyrillic font face loads and writes
`probe-result.json` in that copy. The probe is not part of the player build.
