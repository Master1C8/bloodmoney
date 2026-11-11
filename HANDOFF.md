# BLOODMONEY! localization checkpoint

2026-11-12 · SHROOMYCHRIST Windows 1.0 · Standard localization · First test locale: Russian (`ru`).
Project: `/Users/antonkrutov/Desktop/bloodmoney`; VN Revival slug: `bloodmoney`.
Scope: build and test the text adapter. The probe is not a translated game release.
The owner excluded texture translation. The original ZIP SHA-256 is
`759466c3685fa2082d88a0a41e25db5afdbcedd25f8b10e1d07345ce98d8eba8`.

| Shared process reference | SHA-256 |
| --- | --- |
| `~/.codex/instructions/game-localization-prompt.md` | `68acfd48b4408a53af62bc0b021f355f25d089d784d417fe24f30fba3be935dd` |
| `~/.codex/instructions/game-localization-audit-workflow.md` | `37ff4269163b17cab4030c2d1c78651f7a79b9c8be3d569a2b9ea7f17748a5dc` |
| `~/.codex/skills/vn-localization/references/CHECKPOINT.md` | `de6fcd0119aceda9edeed0850eaa659b10aaf8e7cfc7e7c22ce7c627c9849b25` |
| `~/.codex/skills/vn-localization/references/ROUTING.md` | `75fac761503c8cfdeee6281629fa158ce6661f8acaf02e225cee4a66861aa093` |
| `~/.codex/skills/vn-localization/references/EARLY-PROBE.md` | `834ea4fe965447f00c59680d149fc1445fe08b8f042f30c99a0504354c9bc237` |

| Fixed stage | Project binding and current evidence |
| --- | --- |
| scope | Passed for the adapter and Russian test. Locale selects `locales/ru.json`; MV's original system locale and graphics configuration remain unchanged. |
| probe | See feasibility matrix below. The probe checks Cyrillic through existing rendering paths. |
| source | `localize.py inventory` covers 168 dialogue strings, 37 scrolling strings and nine settings strings within the implemented adapter. Generated inventory SHA-256 `1dc6ef6fcf84ae36711c2b1dcc8ecb8eb346e7c795ab1b9055daa4b0a0ace4bd`. This includes four debug dialogue strings; 11 blank scrolling lines are preserved exactly. The full game-wide release inventory and special-scene decisions are not yet certified. |
| glossary | Passed locally against VN Revival's reviewed 41-ID standard source and Russian layer. Parsed source SHA-256 `948af1e6c8f5806d9ad831a16cc8716136aa3720e074b8be48054350b1e0ebbc`; Russian compact layer SHA-256 `6171560fb0275e1a92ef24bebfca7fe82acb9bc19ce687b794ea764e54c01499`. Harvey uses masculine agreement; the player and Doctor Farfenfarffer use neutral wording where the source gives no cue. |
| translate-edit | Not started for the game-wide corpus. The test pack contains nine settings strings and two synthetic samples. |
| editorial | Not run on a full translation. High-risk regression surfaces include numeric amounts and HUD, escape codes and control placement, neutral character address, ending transitions, credits, and frozen image text. |
| resources | Original font binaries, textures and voices preserved. Comic Kids lacks Cyrillic; the Russian pack binds the game’s bundled M+ 1m face to U+0400–045F in `GameFont`. Final font fit and glyph coverage need review against a full corpus. Texture localization is out of scope by owner instruction. |
| package | Passed for `dist/ru-6faf452f6f4ece32` via `localize.py build` and `verify`. All 485 archive game files verified, only three text files and the font stylesheet changed. Five archive-bound regression checks passed. RU pack SHA-256 `53e92a25784da5d6cbad8ef86c3730cdabb4c01617504d9662b1c0fa20479509`. |
| runtime | See feasibility matrix. The player build uses a separate NW.js profile and save path. |
| screenshot-upload | Not run; outside scope. |
| screenshot-review | Not run; no screenshots uploaded. |
| delivery | Separate local test launcher; full Russian translation and mod publication are outside the test scope. |

| Locale | Phase | Translated and edited / total | Glossary | Editorial | Fonts | Textures | Build | Runtime | Visual | Screenshot upload/review | Release | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ru` | probe | Full translation not started; 11 pilot slots | passed locally | not-run | needs-review | unchanged by request | passed (pilot) | passed for the three isolated paths | not-run | not-run | not-run | Complete release inventory and locale decisions before full translation. |

## Feasibility matrix

All rows use the pinned ZIP, Russian pack and verified CrossOver launch flags.
The source M+ 1m file SHA-256 is `7f2096495dab49c7150cd0609f2f8d6b03ebf2fa7561ea34b3cca1e09eb0bae5`.
The engine reports RPG Maker MV 1.6.1 and NW.js 0.100.0.
Windows on native hardware has not been checked. Runtime receipt:
`dist/probe.GYHykrSE/probe-result.json`, SHA-256
`ee1b3e212e67ebcea485bd2f24ad25422dc5725292e14550beec7db610a7ae43`.
Probe code SHA-256 `b42a79c0c728458440d90547796c64c046b22d1a581ef5f4b138a8043cd97844`.
No visual screenshot acceptance was performed.

| Requirement | Actual path | Static evidence | Runtime / visual evidence |
| --- | --- | --- | --- |
| Cyrillic including ё, mixed with digits and punctuation | Intro Map002 event 1, RPG Maker MV message window | Reinserted exactly; controls and neighboring English text preserved | CrossOver WebGL rendered the sample and advanced to the next original line. Measured right edge 1028 px in a 1044 px message bitmap. |
| Cyrillic labels and help, preserved icon escapes | YEP Options Core | All nine intended fields round-tripped; non-display JS unchanged | CrossOver loaded the bundled Cyrillic face, drew the master volume label and showed the Russian help. |
| Cyrillic text in scrolling credits | Map006 event 1, scroll window | One heading round-tripped; blank lines and credit commands preserved | The real interpreter and scroll window drew and advanced the localized heading from the shipped Map006 commands. The ending route and map transfer were outside this isolated pass. |

## Site status

On 2026-11-12 the owner authorized publication of the canonical English
glossary and all 30 translations. The source plan added 41 entries and the
production publisher verified the resulting source fingerprint
`948af1e6c8f5806d9ad831a16cc8716136aa3720e074b8be48054350b1e0ebbc`.
The verified backup digest is
`c9928a87e5ca55003548de01e4da0cb86ddb6c2597387eee60a1c914dc8b3ed7`.

All 30 translations returned `applied` with 41 entries each. A separate
verification pass returned `current` for every locale, confirming the stored
entry IDs, terms, and meanings against the reviewed translation file
(SHA-256 `10ea6026124f670c3ed49953d24b5c747a30928fd54d632e7fa344935a9e87e3`).
