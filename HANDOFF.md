# BLOODMONEY! localization checkpoint

2026-11-12 · SHROOMYCHRIST Windows 1.0 · Standard localization · Russian localization (`ru`).
Project: `/Users/antonkrutov/Desktop/bloodmoney`; VN Revival slug: `bloodmoney`.
Scope: local Russian delivery for all editable in-game text.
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
| scope | Passed for the Russian text localization. Locale selects `locales/ru.json`; MV's original system locale and graphics configuration remain unchanged. |
| probe | See the pilot feasibility evidence below. The probe checks Cyrillic through existing rendering paths. |
| source | `localize.py inventory` covers 168 dialogue strings, 37 scrolling strings and nine settings strings within the implemented adapter. Generated inventory SHA-256 `1dc6ef6fcf84ae36711c2b1dcc8ecb8eb346e7c795ab1b9055daa4b0a0ace4bd`. Includes four debug dialogue strings and 11 blank scrolling lines outside the nonempty denominator. Inspected all six maps, common events, active plugins, default system terms, art, and voice bindings. Common events drive the shop and other mechanics without additional display strings. Title commands, the medical bill, booth and shop signs, shop items, and game-over artwork use original textures. See [scene decisions](localization-cases.json). |
| glossary | Passed locally against VN Revival's reviewed 41-ID standard source and Russian layer. Parsed source SHA-256 `948af1e6c8f5806d9ad831a16cc8716136aa3720e074b8be48054350b1e0ebbc`; Russian compact layer SHA-256 `6171560fb0275e1a92ef24bebfca7fe82acb9bc19ce687b794ea764e54c01499`. Harvey uses masculine agreement; the player and Doctor Farfenfarffer use neutral wording where the source gives no cue. |
| translate-edit | Complete for the scoped corpus. Translated 168 dialogue lines, 24 scrolling strings and nine settings strings. Kept 13 titles and contributor or track names with explicit reasons. Schema 2 requires all 214 nonempty IDs to be accounted for. |
| editorial | Complete author semantic comparison and clean independent delta review on the final pack. See [editorial evidence](#editorial-evidence). |
| resources | Original font binaries, textures and voices preserved. Comic Kids lacks Cyrillic; the Russian pack binds the game’s bundled M+ 1m face to U+0400–045F and U+2026 in `GameFont`. Font rendering checks are recorded under Runtime evidence. Texture localization is out of scope by owner instruction. |
| package | `localize.py build` and `verify` validate the pinned archive, complete coverage, exact protected values, and deployed bytes. See build receipt below. |
| runtime | The player build uses a separate NW.js profile and save path. Runtime evidence below distinguishes actual rendering and dialogue advance from full route playthrough. |
| screenshot-upload | Not run; outside scope. |
| screenshot-review | Not run; no screenshots uploaded. |
| delivery | Open `Launch BLOODMONEY Russian.command` for the local CrossOver build. |

| Locale | Phase | Translated and edited / total | Glossary | Editorial | Fonts | Textures | Build | Runtime | Visual | Screenshot upload/review | Release |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ru` | delivery | 201/201 plus 13 preserved identities | verified | author and independent review passed | see below | source art by scope | see below | see below | not-run | not-run | local |

## Editorial evidence

The author reviewed all 201 translated slots and 13 preserved identities.
Independent reviewer `russian_diff_review` (`gpt-6.1-sol`, high, session
`01a1cd0a-4dce-77b1-8bb0-d0db42b0d993`) reviewed the 87-ID [initial closure](review/ru-c01.json).
The [first correction cycle](review/ru-c02.json) covers 33 delta IDs and
accounts for the eight missed regression dependencies. The [final correction
cycle](review/ru-c03.json) independently passed all eight delta IDs on pack
SHA-256 `aae26c5febab681649a1490249d771a243664bcf1dc709d17a9d1ce6229ac808`
and delta SHA-256 `8ad6069e9e4f2837ed1cf18bb6aa0babda32e0a352ed29f79c1f1a4be093b72b`.
The final audit compared the revised wording, protected controls, neutral
player address, and immediate scene dependencies.

## Build and runtime evidence

Build `dist/ru-df8f4da63d712bcf` contains the edited Russian pack, SHA-256
`aae26c5febab681649a1490249d771a243664bcf1dc709d17a9d1ce6229ac808`. The archive verifier checked all 485 files
against the expected output, including eight permitted changes. Seven regression
tests passed. The bundled fonts cover all assigned code points.

The final CrossOver probe passed with RPG Maker MV 1.6.1, NW.js 0.100.0 and
WebGL at 1280 × 720. It opened settings and the introduction, advanced the
dialogue, and rendered all 168 dialogue rows in 166 message groups. The probe
detected no horizontal overflow or additional pages. The original scrolling
event rendered the Russian credits and advanced the scroll. All eight tested
localized files matched the player build byte for byte. Complete gameplay
through every branch remains outside this runtime probe.

Runtime receipt `dist/probe.Lu1LICVa/probe-result.json`, SHA-256 `81a8aa9066fceb4950ecb14f11683b8271e0dfcbd608484de11b946838658ae0`.
Probe source SHA-256 `b96886bd07c703de38f36d9862b2f5366caa242abbe0794359ef12f380969ebf`.

## Pilot feasibility evidence

The earlier pilot used the pinned ZIP and verified CrossOver launch flags.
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

## Multilingual queue

The active local delivery covers all 30 locale IDs in VN Revival's reviewed
BLOODMONEY! glossary catalog. The verified Russian pack above is retained.
Spanish for Spain (`es`) has passed local editorial, build and runtime checks.
All 214 inventory IDs are accounted for with 197 translations and 17 preserved
strings. The approved 41-entry glossary layer SHA-256 is
`b0bcde8d0c267992dd245fc47c02d677f3496a67722f37467609c7b73d7414c0`.
The author reviewed the entire pack. Independent reviewer `spanish_diff_review`
(`gpt-6.1-sol`, high, session `01a1cd1e-2f03-7ac1-b727-32a72faca573`)
reviewed the [76-ID closure](review/es-c01.json), the
[14-ID correction delta](review/es-c02.json), and the
[three-ID final delta](review/es-c03.json), which passed.

Build `dist/es-21b61c9c806a5673` has pack SHA-256
`faac33918a7e2d258f283152c4e480dd3ef6f85cde30ce3215342dfe7bb320ef`. The verifier checked all 485 files. The bundled
Latin and M+ 1m faces cover the pack. CrossOver rendered 168 dialogue rows
without overflow or extra pages, advanced the introduction, and displayed
settings, help, and scrolling credits. Its eight localized files match the
player build byte for byte. Runtime receipt `dist/probe.ULQikw4q/probe-result.json`, SHA-256
`cdd0cbc2a8712744f2834b8c57cc349ea239eabfb2eb1c42f1f4886f2b29f9c6`. Run local QA with
`BLOODMONEY_PROBE_LOCALE=es tests/run-crossOver-probe.command`.

The locale picker is `Launch BLOODMONEY Localized.command`. The Russian
shortcut uses the same launcher and selects `ru` directly.

Latin American Spanish (`es-419`) passed its own editorial, build and runtime
checks. It accounts for all 214 inventory IDs with 197 translations and 17
preserved strings. Its approved glossary layer SHA-256 is
`8cb228a5eb04b1973278981258c3ddeca3dd7bdf7abc37187a0f96761580e198`.
Independent reviewer `latam_diff_review` (`gpt-6.1-sol`, high, session
`01a1cd27-1e11-7df1-8035-d46eb5fdb8b5`) reviewed the
[161-ID closure](review/es-419-c01.json), [22-ID correction delta](review/es-419-c02.json)
and [three-ID final delta](review/es-419-c03.json), which passed.

Build `dist/es-419-f7122717b1d8e573`, pack SHA-256 `7cfff8c0978557b480c84abb072cc894c8229e491a7b2201fb5afb6576242065`.
The archive verifier checked all 485 files. CrossOver drew 168 dialogue rows
without overflow or extra pages and verified introductory progression, settings,
and scrolling credits. The eight localized files match the player build. Runtime
receipt `dist/probe.X07mm6MH/probe-result.json`, SHA-256 `c2e23804530d9127698def595bff05472fe8cb2ac90a5559b8882e372d0de71e`.

Brazilian Portuguese (`pt-BR`) passed editorial review, packaging, and runtime
checks. It accounts for all 214 inventory IDs with 195 translations and 19
preserved strings. The 41-entry glossary layer SHA-256 is
`48c8150ac94a78f13aee3bbf9924e9e36eb270e2ab874cb255f208d8599e0902`.
The full English Doctor Farfenfarffer credit is retained because the original
title carries no gender and the localized glossary title uses masculine
agreement.
Independent reviewer `ptbr_diff_review` (`gpt-6.1-sol`, high, session
`01a1cd32-8b5a-7811-a79e-617955b8d199`) reviewed the
[214-ID closure](review/pt-BR-c01.json) and passed the
[19-ID correction delta](review/pt-BR-c02.json).

Build `dist/pt-BR-4b3c0758f62962ef`, pack SHA-256
`e5860401ee5ad68102ccbdf6242fe0904f55160ba59c28406998cf37b3af3ae3`.
The archive verifier checked 485 files and seven unit tests passed. The
original Comic Kids face covers all 92 printable code points in the pack.
CrossOver rendered all 168 dialogue rows without overflow or extra pages,
advanced the introduction, and displayed settings, help, and scrolling
credits. The seven localized files match the player build byte for byte.
The probe injects dialogue groups into the game windows for layout checks.
It does not play through every story route.
Runtime receipt `dist/probe.52UtISph/probe-result.json`, SHA-256
`73d696fa078d96944301e8f125f136e2e6168d8697ad6bbe3978a65d89ea1b18`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=pt-BR tests/run-crossOver-probe.command`.

French (`fr`) passed independent review, packaging, and runtime checks.
It accounts for all 214 inventory IDs with 196 translations and 18 preserved
strings. The approved French glossary layer SHA-256 is
`ef3b97841f6024a1146979df02f1e9bb3822e74b03138437cddc9b8bb83d9afc`.
The narrator uses `vous` and Harvey uses `tu`. The fake-out uses
« C’était du bluff. » to retain the deception without gendered agreement.
The original English Doctor credit preserves the full name and unspecified
gender. Independent reviewer `french_diff_review` (`gpt-6.1-sol`, high,
session `01a1cd3b-440c-7483-bf3a-0bb43dc09dbb`) reviewed the
[214-ID closure](review/fr-c01.json) and passed the
[46-ID correction delta](review/fr-c02.json).

Build `dist/fr-ad73e8460b278fcb`, pack SHA-256
`d206f563c29db7d9cfcb03a8df6e5be4aa56b17b4084bcca115bff44d424c35d`.
The verifier checked all 485 files. The shipped Comic Kids font covers all
95 used code points checked, including the nonbreaking spaces in the four
amounts. The seven changed files match the tested game. CrossOver rendered
168 dialogue rows, advanced the introduction and displayed settings, help,
and scrolling credits. The probe detected no overflow or extra pages and
measured the nominal sprite positions of all nine shaking-text groups.
Full route playthrough remains outside the probe.
Runtime receipt `dist/probe.VBdeUIt4/probe-result.json`, SHA-256
`08eb2692401211142cb8a541e7f0ad9c28140bc1e3faa49855741700408ac9ca`.
Probe source SHA-256 `0d8e7d0836eb0a47785ef1fb4f3ac104353fadf469f11a5577d3325dab6b3ad8`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=fr tests/run-crossOver-probe.command`.

German (`de`) passed editorial review, packaging, and runtime checks. It
accounts for 194 translations and 20 preserved strings. The approved glossary
layer SHA-256 is
`fb629a21bc0e1554bc99976fc6c57c67500a6c9690f5ef4630eb262e7544d6a8`.
Harvey addresses the player as `Klick-Ass` at the stand, during his plea, and
after the reversal to carry the recurring address without assigning gender.
The full English Doctor credit preserves the original name and unspecified
gender. Independent reviewer `german_diff_review` (`gpt-6.1-sol`, high,
session `01a1cd47-70d5-7ff1-850f-953bb52ba1a9`) reviewed the
[214-ID closure](review/de-c01.json) and passed the
[33-ID correction delta](review/de-c02.json).

Build `dist/de-fb4fb6a3ac503ec0`, pack SHA-256
`0fc0d3ebb9e5a4e539c9b7c07a443df309b3107786f3059b7718fddb64fdae34`.
All 485 files passed archive verification. The original Comic Kids face
covers all 84 printable code points. CrossOver rendered 168 dialogue rows
including nine shaking-text groups with no overflow or extra pages, advanced
the introduction, and displayed settings, help, and scrolling credits. All
seven changed files match the tested game. The probe covers message groups,
and complete story playthroughs remain outside this check.
Runtime receipt `dist/probe.6Dqraf2U/probe-result.json`, SHA-256
`396e6d76da091b3a2a95fb41df0b9d62a3e9e5a3a4063fe1ae5b01437722698e`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=de tests/run-crossOver-probe.command`.

Italian (`it`) passed editorial review, packaging, and runtime checks. It
accounts for 194 translations and 20 preserved strings. The approved Italian
glossary layer SHA-256 is
`9f3bf3262ad772556c2f8231a2da2a7f70e4c8bb60db1bbad2a94da8404550e3`.
Harvey’s fake-out uses « Ci hai creduto, eh? » to convey the deception without
gendered agreement. The English Doctor credit preserves the full name and
unspecified gender. Independent reviewer `italian_diff_review` (`gpt-6.1-sol`,
high, session `01a1cd50-e6b4-7993-a3ff-e6b371dcb196`) reviewed the
[214-ID closure](review/it-c01.json) and passed the
[17-ID correction delta](review/it-c02.json).

Build `dist/it-c1df20a977a0c4ac`, pack SHA-256
`f7b1548acecae37611cf977dc57333f8687580c7153313ea39ad1b59865cb4ff`.
All 485 files passed archive verification. The original Comic Kids face
covers all 86 printable code points. CrossOver rendered 168 dialogue rows
including nine shaking-text groups without overflow or extra pages, advanced
the introduction, and displayed settings, help, and scrolling credits. All
seven changed files match the tested game. Complete story playthroughs remain
outside the probe.
Runtime receipt `dist/probe.HV4gZLl0/probe-result.json`, SHA-256
`ff3571bcf76762ebbc5334fdfaf891087a7068ef4395cbd155963116f116acb6`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=it tests/run-crossOver-probe.command`.

Dutch (`nl`) passed editorial review, packaging, and runtime checks. It
accounts for 194 translations and 20 preserved strings. The approved glossary
layer SHA-256 is
`0e65525a19530e42635afc4264b782cf969d6448f962bf24e5516d87dc7912d3`.
Harvey’s recurring address uses `maatje` in the pitch, plea, and reversal.
The credit uses the approved neutral Dutch title `Dokter Farfenfarffer` and
retains Noel Thrappas. Independent reviewer `dutch_diff_review`
(`gpt-6.1-sol`, high, session `01a1cd5b-6973-7482-916e-142b5888dd20`)
reviewed the [214-ID closure](review/nl-c01.json) and passed the
[six-ID correction delta](review/nl-c02.json).

Build `dist/nl-087e86776a6f3eb6`, pack SHA-256
`ef386137d4d2798a3656b142f683672f9087d665f05555e852560df1598f7db0`.
All 485 files passed archive verification. Comic Kids covers all 77
printable code points. CrossOver rendered 168 dialogue rows, including nine
shaking-text groups, with no overflow or extra pages. The introduction
advanced and the settings, help, and scrolling credits rendered. All seven
changed files match the tested game.
Runtime receipt `dist/probe.2ajlv1ao/probe-result.json`, SHA-256
`464938e86f6828f4bea26523d4029d9bfec66dc16a830d1c8d3077fb52384763`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=nl tests/run-crossOver-probe.command`.

Polish (`pl`) passed editorial review, packaging, and runtime checks. It
accounts for 196 translations and 18 preserved strings. The approved glossary
layer SHA-256 is
`f558282d919d3ffc6fecd73daee677249710ea6dd43e0ae172bfc47b30ae4864`.
Harvey uses `złotko` in the pitch, plea, and reversal without assigning
the player a gender. The full English Doctor credit retains both names
and the character’s unspecified gender. Independent reviewer
`polish_diff_review` (`gpt-6.1-sol`, high, session
`01a1cd6a-9e39-7451-8fe1-4d70b3d09f13`) reviewed the
[214-ID closure](review/pl-c01.json) and passed the
[31-ID correction delta](review/pl-c02.json).

Build `dist/pl-15ea316128a5edb5`, pack SHA-256
`67596cf6a58f5353b049ebcab045f22bcebdcaeffeed0dc8aabb8b70c262dd41`.
All 485 files passed archive verification. The `bundled-latin-extended`
profile assigns U+0100–017F to the original M+ 1m face. Both shipped faces
loaded in CrossOver and cover all 92 used code points, including 14 drawn
from M+ 1m. All 168 dialogue rows fit, including the nine shaking-text
groups. The introduction advanced and settings, help, and scrolling credits
rendered. The eight localized files and both font files match the tested game.
Runtime receipt `dist/probe.5QbJXZlg/probe-result.json`, SHA-256
`5660ddd2f4b50c7f31e023ee84af75aaf17bc30cd5b0df957287b9a2e6e76a13`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=pl tests/run-crossOver-probe.command`.

Build keys now use the locale pack and packaged file bytes. The packer
reused all eight previously accepted build folders after matching their
localized files and verifying the full archive. All nine unit tests passed.

Czech (`cs`) passed editorial review, packaging, and runtime checks. It
accounts for 195 translations and 19 preserved strings. The approved glossary
layer SHA-256 is
`81236780c32ff7c572973f53d50dd61f885951d5bc1182e4886dca36e258f60e`.
Harvey uses `zlatíčko` in the pitch, plea, and reversal. The full English
Doctor credit retains both names and the character’s unspecified gender.
The final sales line refers to satisfaction with Harvey’s services, so it
also fits the route where the player reaches the threshold without a purchase.
Independent reviewer `czech_diff_review` (`gpt-6.1-sol`, high, session
`01a1cd79-0652-7f32-b40b-5b561ed07916`) reviewed the
[214-ID closure](review/cs-c01.json), [22-ID correction delta](review/cs-c02.json),
and passed the [two-ID final delta](review/cs-c03.json).

Build `dist/cs-4f3b3cc247db0d3e`, pack SHA-256
`71de91b5f90a384554bc41d5e74e3a7882f94610e12ac6e2c38d66fe77442f35`.
All 485 files passed archive verification. CrossOver loaded both game fonts
and their assigned ranges cover all 98 used code points, including 14 drawn
from M+ 1m. All 168 dialogue rows fit, including nine shaking-text groups.
The introduction advanced and settings, help, and scrolling credits rendered.
The eight localized files and both font files match the tested game.
Runtime receipt `dist/probe.aBzBqaJW/probe-result.json`, SHA-256
`551139ca06f62d71ad872224222f7bee3fd4aaf00a2350818a54de0c97b9a9d3`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=cs tests/run-crossOver-probe.command`.

Japanese (`ja`) passed editorial review, packaging, and runtime checks. It
accounts for 201 translations and 13 preserved strings. The approved
glossary layer SHA-256 is
`d381e418fd7f9245cf9338371d3e63ae8c9a11556625ec00808b18639aaf796f`.
Harvey uses `相棒` in the pitch, plea, and reversal. The Doctor uses the
approved neutral title `ファーフェンファーファー医師` and retains Noel Thrappas.
The first CrossOver run stopped on a scream whose repeated small kana formed
an unbreakable unit wider than the message window. Shortening the repeat
kept the sustained scream and passed the final layout and editorial checks.
Independent reviewer `japanese_diff_review` (`gpt-6.1-sol`, high, session
`01a1cd87-3a7d-7a71-94f4-9cea8ea185c9`) reviewed the
[214-ID closure](review/ja-c01.json) and passed the
[31-ID correction delta](review/ja-c02.json).

Build `dist/ja-75330b77d6f8796c`, pack SHA-256
`d4c326e175808dbcf719896c90f3ee3205a51797d64b41196630a30024b640c3`.
The verifier checked all 490 files. CrossOver loaded `BLOODMONEYCjk` and
the pinned Noto Sans JP face, whose cmap covers all 546 used code points.
All 168 dialogue rows and nine shaking groups fit with no overflow,
extra pages, or drawing-order errors. The courtroom fragments joined
without a space. The introduction advanced, settings and help displayed,
and credits scrolled. All 13 patched or added files match the tested game.
Runtime receipt `dist/probe.IuiYVM3z/probe-result.json`, SHA-256
`26eae4c3c292d2b79d7f7a03f9bb427222089f7158d49442116166f1bf7e383f`.
Probe source SHA-256 `fe05162eff90e053bbee04d145d9d4c33e7b1a3905fc4ebb8c531fc2d515a4e1`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=ja tests/run-crossOver-probe.command`.

Korean (`ko`) passed editorial review, packaging, and runtime checks. It
accounts for 201 translations and 13 preserved strings. The approved glossary
layer SHA-256 is
`97c0cdf15c3c252e2f3879febfb3f79ce6a88e1c3847719b2b9eaa5c37844ede`.
Harvey uses `친구야` in the pitch, plea, and reversal. The credits use the
approved neutral title `파펜파퍼 의사` and retain Noel Thrappas. The courtroom
fragments preserve one authored space. Independent reviewer
`korean_diff_review` (`gpt-6.1-sol`, high, session
`01a1cd94-0a98-76e2-90f0-c7b1d36d1ac2`) reviewed the
[214-ID closure](review/ko-c01.json) and passed the
[20-ID correction delta](review/ko-c02.json).

Build `dist/ko-b8e6f795f89e5d6a`, pack SHA-256
`5094a92b848891a94efbdab634ce7aaced3ff5d8ef2790c9934c19508c557318`.
The verifier checked all 490 files. CrossOver loaded `BLOODMONEYCjk` and
Noto Sans KR, whose cmap covers all 557 used code points. All 168 dialogue
rows and nine shaking groups fit with no overflow, extra pages, or
drawing-order errors. The introduction advanced, settings and help
displayed, and credits scrolled. All 13 patched or added files match the
tested game.
Runtime receipt `dist/probe.IN4cEdak/probe-result.json`, SHA-256
`8bd425fe8954363a58768b4c0c7adfd54e8b6fc3f0bd24e50773cb254f83054c`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=ko tests/run-crossOver-probe.command`.

Simplified Chinese (`zh`) passed editorial review, packaging, and runtime
checks. It accounts for 201 translations and 13 preserved strings. The
approved glossary layer SHA-256 is
`da11b60edcd1da6e7adf1b039a05735b4733501ef1814387ea51c467cf49ca3c`.
Harvey uses `朋友` in the pitch, plea, and reversal. The credits use the
approved neutral title `法芬法弗医生` and retain Noel Thrappas. The courtroom
fragments join without a space. Independent reviewer
`simplified_chinese_diff_review` (`gpt-6.1-sol`, high, session
`01a1cd9d-ff1b-71f2-a31d-cfb16bb399ba`) reviewed the
[214-ID closure](review/zh-c01.json) and passed the
[28-ID correction delta](review/zh-c02.json).

Build `dist/zh-17cac44ad8fe1073`, pack SHA-256
`b0276150291e7820a401142d1ecebd7f9d4fe06a3a78626415536b6dd7b9dfb4`.
The verifier checked all 490 files. CrossOver loaded `BLOODMONEYCjk` and
Noto Sans SC, whose cmap covers all 687 used code points. All 168 dialogue
rows and nine shaking groups fit with no overflow, extra pages, or
drawing-order errors. The introduction advanced, settings and help
displayed, and credits scrolled. All 13 patched or added files match the
tested game.
Runtime receipt `dist/probe.ikYiLeOV/probe-result.json`, SHA-256
`7f43874ed4aa1b15592be7b46e267550b024d91a659535e8831862594df2fd0c`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=zh tests/run-crossOver-probe.command`.

Traditional Chinese (`zh-TW`) passed editorial review, packaging, and runtime
checks. It accounts for 201 translations and 13 preserved strings. The
approved glossary layer SHA-256 is
`2564bfed60abdd1013bcd10da9d3ea1deca61b4ffd2c541a93b207d6e0b6fc56`.
The pack uses Taiwanese terminology including `法芬法弗醫師` and
`無期徒刑`. Harvey uses `朋友` in the pitch, plea, and reversal.
The two courtroom fragments join without a space. Independent reviewer
`traditional_chinese_diff_review` (`gpt-6.1-sol`, high, session
`01a1cdaa-4d03-74f0-ad51-5119cf6bd06c`) reviewed the
[214-ID closure](review/zh-TW-c01.json) and passed the
[24-ID correction delta](review/zh-TW-c02.json). The delta covered four
corrections and 20 context rows.

Build `dist/zh-TW-4d1a35764365abd1`, pack SHA-256
`462f99a6841acc641e119c0807d38ddd5ed4b3f9d7aaaa410f3495dd0df6090b`.
The verifier checked 490 files. CrossOver loaded `BLOODMONEYCjk` and
Noto Sans TC, whose cmap covers all 674 used code points. All 168 dialogue
rows and nine shaking groups fit with no overflow, extra pages, or
drawing-order errors. The introduction advanced, settings and help
displayed, and credits scrolled. All 13 patched or added files match the
tested game. Runtime receipt `dist/probe.U5Qdycpf/probe-result.json`,
SHA-256 `60a8a834908e6f50e498cb303a437f34447c2d9a5fc41c28bcd8635c95738853`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=zh-TW tests/run-crossOver-probe.command`.

Turkish (`tr`) passed editorial review, packaging, and runtime checks
with 198 translations and 16 preserved strings. The approved glossary layer SHA-256 is
`1d8297f8927e091e3d30dcfac6ee83d5f389c5401dfa9270a5bd2ee802f778a2`.
The four spoken amounts use Turkish grouping (`25.000`). The offer distinguishes
the hammer condition from the two stop-now repetitions. The two courtroom
fragments retain one separator. Independent reviewer `turkish_diff_review`
(`gpt-6.1-sol`, high, session `01a1cdb1-f9bc-7db0-a10f-d3241b0b50e9`)
reviewed the [214-ID closure](review/tr-c01.json), the
[34-ID correction delta](review/tr-c02.json), and the
[five-ID final delta](review/tr-c03.json), which passed.

Build `dist/tr-61cf9c9fb5d16b47`, pack SHA-256
`0c1d587a2e933970e57ba93f3285487e3d44be004acaf358fa457f4420582b90`.
All 485 files passed archive verification. Comic Kids and M+ 1m cover all
77 used code points, including six in the Latin-extended font range. The
first CrossOver attempt failed in NW.js window startup before the probe ran.
The final isolated launch loaded both font faces, rendered all 168 dialogue
rows and nine shaking groups with no overflow or extra pages, and advanced
the introduction. Settings and help displayed, and credits scrolled. All
eight patched files match the tested game.
Runtime receipt `dist/probe.Ppq7Cseh/probe-result.json`, SHA-256
`e50feed4071ff33ddd8f5420f5a6c5454a497ab996481a7efa9c205bf1a0ca05`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=tr tests/run-crossOver-probe.command`.

Ukrainian (`uk`) passed editorial review, packaging, and runtime checks
with 201 translations and 13 preserved strings.
The approved glossary layer SHA-256 is
`f241439e02bc62a9180d1058098444644c42d3f51a72cb6bd6482b31f1b800f8`.
The four spoken amounts use a nonbreaking separator. The player and
doctor use neutral wording, and the courtroom fragments retain one
separator. Independent reviewer `ukrainian_diff_review` (`gpt-6.1-sol`,
high, session `01a1cdc0-7a8b-7e32-b0de-109abe5a3f91`) reviewed the
[214-ID closure](review/uk-c01.json) and passed the
[75-ID correction delta](review/uk-c02.json), including 20 corrections.

Build `dist/uk-a4f5e5e2e7677c54`, pack SHA-256
`0fb300589ee8a3f58fcebb59335574e9acc66c9b5b46a414e6ccd79ac2463d2f`.
The verifier checked 485 files. Comic Kids and M+ 1m cover all 128 used
code points, including `ґ` through the Ukrainian font profile. CrossOver
loaded both faces and rendered all 168 dialogue rows and nine shaking
groups with no overflow, extra pages, or drawing-order errors. The intro
advanced, settings and help displayed, and credits scrolled. All eight
patched files match the tested game.
Runtime receipt `dist/probe.00SWhdkh/probe-result.json`, SHA-256
`3f7c656f747e1e02912e68689fc2b56482cab63f19880be2b64e0b224fcbf680`.
The [runtime probe](tests/runtime-probe.js) now checks left-to-right
drawing order on every covered player pack. It compares normal bitmap
and shaking sprite draws in their original order. Probe source SHA-256
`b214f6ddc2b04a5ca892ef927da69754ea562fcd9207e46eed0d179b048de220`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=uk tests/run-crossOver-probe.command`.

Bulgarian (`bg`) passed editorial review, packaging, and runtime checks
with 201 translations and 13 preserved strings.
The approved glossary layer SHA-256 is
`c5c373eb95287e730f08efd818343b7f3fa08811bce8f9a5d52a116a94da2ede`.
The pack uses `приятелче` in the pitch, plea, and reversal and preserves
neutral player and doctor wording. All four amounts use a nonbreaking
separator. The courtroom fragments join with one space. Independent reviewer
`bulgarian_diff_review` (`gpt-6.1-sol`, high, session
`01a1cdcb-fea3-7541-a81d-f5906ae8d138`) reviewed the
[214-ID closure](review/bg-c01.json) and passed the
[28-ID correction delta](review/bg-c02.json), including six corrections.

Build `dist/bg-ba4c24afbf689aeb`, pack SHA-256
`1e2927f918eae151f9bc26de70ea74ad05405480a92bee5c5b7f761f54754fbe`.
All 485 files passed archive verification. Comic Kids and M+ 1m cover
all 120 used code points. CrossOver rendered 168 dialogue rows and nine
shaking groups with no overflow, extra pages, or drawing-order errors.
The intro advanced, settings and help displayed, and credits scrolled.
All eight patched files match the tested game.
Runtime receipt `dist/probe.6ge00yY9/probe-result.json`, SHA-256
`98ec6b4a4600e17e32972f8370f9552768a0acfdef9ba7b66b7d961c544cf0ae`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=bg tests/run-crossOver-probe.command`.

Serbian Cyrillic (`sr`) passed editorial review, packaging, and runtime
checks with 201 translations and 13 preserved strings.
The approved glossary layer SHA-256 is
`67e8587ae8b98808225b5fb8d62ed5d1d9a9ae2da6925dd1d277b220c214103e`.
The amounts use a nonbreaking separator, the player and doctor retain
neutral wording, and the courtroom fragments join with one space.
Independent reviewer `serbian_diff_review` (`gpt-6.1-sol`, high, session
`01a1cdd6-0adf-7300-ae91-50608a4e7c27`) reviewed the
[214-ID closure](review/sr-c01.json) and passed the
[29-ID correction delta](review/sr-c02.json), including eight corrections.

Build `dist/sr-b67fe1734fad4f8f`, pack SHA-256
`266da92cf44ea3cec49338f4cd70d065bed61329d7f5e61e9f924d9c5c90640f`.
All 485 files passed archive verification. Comic Kids and M+ 1m cover all
121 used code points. CrossOver rendered 168 dialogue rows and nine
shaking groups without overflow, extra pages, or drawing-order errors.
The intro advanced, settings and help displayed, and credits scrolled.
All eight patched files match the tested game.
Runtime receipt `dist/probe.MekknGN6/probe-result.json`, SHA-256
`7d34a11ee660c321c9076d93e0e2f131074973c2eb76933659ef96a624a3c3c7`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=sr tests/run-crossOver-probe.command`.

Hungarian (`hu`) passed editorial review, packaging, and runtime checks
with 199 translations and 15 preserved strings.
The approved glossary layer SHA-256 is
`c584f4b870e3d87c13cdf4a4b73224463daecb4125a5bf2fd3589e3a1f07fb1e`.
Independent reviewer `hungarian_diff_review` (`gpt-6.1-sol`, high, session
`01a1cdde-d2cc-7a41-9a1a-8f139259e141`) reviewed the
[214-ID closure](review/hu-c01.json) and passed the
[13-ID correction delta](review/hu-c02.json), including two corrections.
The pack retains the four nonbreaking money amounts, both offer conditions,
and the one-space courtroom join.

Build `dist/hu-bf14b8a990434b57`, pack SHA-256
`bcd82c4dc3dbfe7285d6be50ded1bf11b1f1fa37ee6d18ec8af5a5946ec2b8d3`.
All 485 files passed archive verification. Comic Kids and M+ 1m cover
all 84 used code points, and CrossOver loaded the ellipsis mapping.
The first runtime check compared the courtroom join before removing the
punctuation plugin's invisible wait after a comma. The corrected check
passed on the same pack. A pinned-plugin comparison also rejected
missing and double spaces. CrossOver rendered 168 dialogue rows and nine
shaking groups without overflow, extra pages, or drawing-order errors.
The intro advanced, settings and help displayed, and credits scrolled.
All eight patched files match the tested game.
Runtime receipt `dist/probe.sjEawWeB/probe-result.json`, SHA-256
`7063ba8be61338650c1151be00194e038b204c164032aa31e41b590df9870469`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=hu tests/run-crossOver-probe.command`.

Greek (`el`) passed editorial review, packaging, and runtime checks
with 201 translations and 13 preserved strings.
The approved glossary layer SHA-256 is
`0bdc2b3a204462bfd1e39f9163d52753282d3976b148da88c3dad24c3c08dd8f`.
The four amounts use Greek grouping (`25.000`). The repeated offers,
player and doctor neutrality, and one-space courtroom join are preserved.
Independent reviewer `greek_diff_review` (`gpt-6.1-sol`, high, session
`01a1cde8-9324-7d33-ba44-bbf19b839b82`) reviewed the
[214-ID closure](review/el-c01.json), the [35-ID correction delta](review/el-c02.json),
and the [four-ID final delta](review/el-c03.json), which passed.

Build `dist/el-fdb229d9a621db29`, pack SHA-256
`4e525aecf68029a904492f8bf2dc24e5c8e1a55e212d4086dad69e0eb18d0d31`.
The verifier checked 485 files. Comic Kids and M+ 1m cover all 124 used
code points, and CrossOver loaded the Greek font mapping. All 168 dialogue
rows and nine shaking groups rendered without overflow, extra pages,
or drawing-order errors. The intro advanced, settings and help displayed,
and credits scrolled. All eight patched files match the tested game.
Runtime receipt `dist/probe.HsfBJwZC/probe-result.json`, SHA-256
`3806cc749e6e9e24d46b031acfb75ea2c0a9b929ab690a30af85ae2b0dd59e84`.
Run local QA with `BLOODMONEY_PROBE_LOCALE=el tests/run-crossOver-probe.command`.

On November 17, 2026, a player feedback review changed 14 Greek dialogue
slots. The source inventory and approved glossary fingerprints still match
the earlier review. The English event text for `Map001/1/11/65` reads
“You- You've disfigured me!” and the matching Greek subtitle was retained.
The linked voice clip was not independently checked.

Build `dist/el-7b089b30ccf1883d`, pack SHA-256
`141421a4b64ca215509d59639d923382db5cdc06e9f4e40266d7a4a321a63988`.
The verifier checked 485 files. A baseline run measured four rendered
lines in the two reported bubbles. In the revised build, the CrossOver
probe measured at most three rendered lines in all 14 edited bubbles
and passed its full layout, settings, intro progression and credits checks.
All 11 unit tests passed. Runtime receipt `dist/probe.zhkVik16/probe-result.json`,
SHA-256 `10a2fe5aeb288066af81aea2e422ed32e87ed2fff916ead731f9da9e2e6f50b8`.
Independent review of the edits remains pending.

The Windows installer includes the updated Greek payload and recognizes the
exact previous Greek map from `installer-v1.0.0`. The packaged engine passed a
CrossOver upgrade from that map, adoption without a receipt, interrupted
upgrade recovery, repeated installation, restore, and all 30 locale switches.
The other 29 locale payloads are byte-identical to the previous release.
The ZIP SHA-256 is
`64c8ac23ea8798c14363ef7d7d91901eb787bd689b8a6149a0c747925e2fa184`.
VN Revival replaced the Windows download on November 17, 2026. Production
archive ID 98 has the same checksum and size (22,999,154 bytes), and the
Greek game page links to the new archive.

The later booth layout candidate reduces standard line spacing and reserves a
four-pixel left inset without reducing the wrapping width. All 39 reported
windows fit the painted bubble in the Chromium pixel probe, with 12 of those
windows reconfirmed in CrossOver. The remaining booth corpus kept its line
counts against matched controls. One Hebrew shaking line hit the same
headless font-metric limit with and without the patch. The packaged engine
passed all 30 locale switches, the legacy Greek upgrade and stock restore in
CrossOver. The local Windows ZIP SHA-256 is
`6efdcda617ddddd54627f17b6702ca5059ddd0c4deae04cd2c4264b8c2be09b7`.
VN Revival replaced the public Windows archive on November 17, 2026.
The Russian game page links to ModFiles 99, and the ZIP downloaded from
production matched the verified local archive byte for byte (23,002,341
bytes). The renderer source is in game commit `0ca5c74`. The site guide and
release registry are recorded in SiteForMods commit `9f0808e8`.

Romanian (`ro`) passed editorial review, packaging, and runtime checks
with 198 translations and 16 preserved strings.
The approved glossary layer SHA-256 is
`7e2607fd5be64ef34f7c23d76adf59a03c1923297e02aee6f4c08575eaab3291`.
Independent reviewer `romanian_diff_review` (`gpt-6.1-sol`, high, session
`01a1cdf1-d6eb-7571-a827-c127967255b5`) reviewed the
[214-ID closure](review/ro-c01.json) and passed the
[17-ID correction delta](review/ro-c02.json), including four corrections.
The pack preserves the `25.000` amounts, both good-ending blood variants,
the approved doctor credit, and the one-space courtroom join.

Build `dist/ro-32d98b86c3f54b7d`, pack SHA-256
`06fdce7fdae399ea8a070a4b50a5883e2061792d0f0b9ed1df530975df07e691`.
All 485 files passed archive verification. Comic Kids and M+ 1m cover
all 76 used code points. CrossOver loaded the Romanian comma-below range.
The initial launch stalled before the probe ran. The same staged files
passed in a fresh profile with `--disable-background-networking --no-first-run`.
The retry rendered 168 dialogue rows and nine shaking groups without
overflow, extra pages, or drawing-order errors. The intro advanced,
settings and help displayed, and credits scrolled. All eight patched
files match the tested game.
Runtime receipt `dist/probe.S34VEtkW/probe-result.json`, SHA-256
`cb33def8477454a89c25920a57c86771a8e838a615b742885149617e7f6f35f3`.
The standard QA entry point is
`BLOODMONEY_PROBE_LOCALE=ro tests/run-crossOver-probe.command`.

Indonesian (`id`) passed editorial review, packaging, and runtime checks
with 198 translations and 16 preserved strings. The approved glossary layer
SHA-256 is `9fcba3e12fedf93209c77a97fffe0d77ff6bd0c4e7bef0a92803a7d057f48d5a`.
Independent reviewer `indonesian_diff_review` (`gpt-6.1-sol`, high, session
`01a1cdfd-f12b-7521-956f-f776154021b6`) reviewed the
[214-ID closure](review/id-c01.json) and passed the
[97-ID correction delta](review/id-c02.json), including 11 corrections,
and [10-ID layout correction delta](review/id-c03.json).

Build `dist/id-1b977907ca8368b0`, pack SHA-256
`1988c9ad0edaea822c2246386d17554158e614c1f745db4b5e186996f8ba00ea`.
All 485 files passed archive verification. Comic Kids and M+ 1m cover
all 66 used code points. CrossOver loaded both GameFont faces, including
the ellipsis binding. An initial launch exited before its probe ran.
A fresh profile with `--disable-background-networking --no-first-run`
reached the game and showed one extra page in the booth tutorial. The final
pack shortens that line and renders all 168 dialogue rows and nine shaking
groups without overflow, extra pages, or drawing-order errors. The intro
advanced, settings and help displayed, and credits scrolled. All eight
patched files match the tested game. The isolated QA runner now uses
the offline startup flags by default.
Runtime receipt `dist/probe.Yg4zkare/probe-result.json`, SHA-256
`482c87f59b6fc4fefb05348945faebf3b0b42239d14d9660d0f98e759a6291af`.
Run with `BLOODMONEY_PROBE_LOCALE=id tests/run-crossOver-probe.command`.

Vietnamese (`vi`) passed editorial review, packaging, and runtime checks
with 198 translations and 16 preserved strings. The approved glossary
layer SHA-256 is
`d79b07f8dc76cc7931aaa39c381d0041fc24add412ac37991f1f39cd54f84c41`.
Independent reviewer `vietnamese_diff_review` (`gpt-6.1-sol`, high, session
`01a1ce08-9443-7fa0-a1c5-31fc38a5221b`) reviewed the
[214-ID closure](review/vi-c01.json), the
[138-ID correction delta](review/vi-c02.json), and the
[18-ID final delta](review/vi-c03.json), which passed. The final correction
clarifies that Harvey asks for his burning clothes to be removed while
leaving the garment unspecified.

Build `dist/vi-e8492e8983db6acb`, pack SHA-256
`e88f731af2e0441cf1f6f30cce51aab695fa7a158eb44106907d71504a89a7f5`.
All 485 files passed archive verification, and the eight localized
files match the CrossOver probe copy. Comic Kids and bundled M+ 1m
cover all 170 used code points. Both GameFont faces loaded. CrossOver
rendered all 168 dialogue rows and nine shaking groups without overflow,
extra pages, or drawing-order errors. The intro advanced, settings and
help displayed, and credits scrolled. Runtime receipt
`dist/probe.f5AwmbcL/probe-result.json`, SHA-256
`4a9580dac6f1f953fcdfff20750947504513f4070f9100fa8e2ca7ae0ebd17dc`.
Run with `BLOODMONEY_PROBE_LOCALE=vi tests/run-crossOver-probe.command`.

Swahili (`sw`) passed editorial review, packaging, and runtime checks with
198 translations and 16 preserved strings. The approved glossary layer
SHA-256 is `7b08c1551f6692e5f2b67ba3c9317ad665945fae18870e502d82065a197115c5`.
Independent reviewer `swahili_diff_review` (`gpt-6.1-sol`, high, session
`01a1ce13-8842-7041-8876-bbf670974675`) reviewed the
[214-ID closure](review/sw-c01.json), the
[104-ID correction delta](review/sw-c02.json), and the
[11-ID final delta](review/sw-c03.json), which passed.

Build `dist/sw-ef302277a3893e86`, pack SHA-256
`b4d4447c7c20185330c23ee9e13dff330846f144af2a397762ae5286c65e4de0`.
All 485 files passed archive verification. The eight localized files
match the CrossOver probe copy. Comic Kids and bundled M+ 1m cover all
68 used code points, and both faces loaded. CrossOver rendered 168
dialogue rows and nine shaking groups without overflow, extra pages,
or drawing-order errors. The intro advanced, settings and help displayed,
and credits scrolled. Runtime receipt `dist/probe.ZyKv4xRD/probe-result.json`,
SHA-256 `35c59a7e5dab67232224308680f1a7785221fcd5f455b6d699825cb12d02f05b`.
Run with `BLOODMONEY_PROBE_LOCALE=sw tests/run-crossOver-probe.command`.

Arabic (`ar`) passed editorial review, packaging, and runtime checks with
199 translations and 15 preserved strings. The approved glossary layer
SHA-256 is
`1e402a97aee9910b951ea4179cc4f92cb9b28af5fc374df745e138f840b796a8`.
Independent reviewer `arabic_diff_review` (`gpt-6.1-sol`, high, session
`01a1ce1f-a526-7bf1-a38d-6f617f19f95f`) reviewed the
[214-ID closure](review/ar-c01.json), the
[166-ID correction delta](review/ar-c02.json), and the
[73-ID final delta](review/ar-c03.json), which passed. The credits use
`د.` for Doctor Farfenfarffer to preserve gender ambiguity.

Build `dist/ar-99993afd1228f4ce`, pack SHA-256
`1223f2a3de0a7fbb3fbea5a974e26d7c08091003fb1e0de7b3587c7ae17c68ff`.
All 490 files passed archive verification, and all 13 patched files match
the CrossOver probe copy. The pinned Noto Sans Arabic font covers all 107
used code points and loaded in CrossOver. Three wording adjustments kept
the dialogue within the original pages. All 168 dialogue rows, nine shaking
groups, and nine settings strings passed layout and direction checks. The
intro advanced, and credits scrolled. Runtime receipt
`dist/probe.Uipkd0fg/probe-result.json`, SHA-256
`fb4dd75c785c56e39cd6e3ce7fe62db4b10266810c6ef4cf0e757b9b39df67c2`.
Run with `BLOODMONEY_PROBE_LOCALE=ar tests/run-crossOver-probe.command`.

The initial Arabic draft probe flagged overflow in map 1, event 1, page 5,
command 156.
An intermediate form measured 565.4 px in a 564 px row, although the final
run fit. The renderer now measures the widest grapheme prefix before
selecting a line break. The same draft then passed all 168 dialogue rows,
settings, help, intro progression, and credits. Runtime receipt
`dist/ar-author-probe-prefix/probe-result.json`, SHA-256
`b038125719eb30c9c134160b8dc9a86131f4f96f2ba9d24985c0fe26f2a5ec27`.

Persian (`fa`) passed editorial review, packaging, and runtime checks with
201 translations and 13 preserved strings. The approved glossary layer SHA-256 is
`d22805ba05edf076fcfff878107140bcf54886907308d4cb3cf295e171dd02aa`.
Independent reviewer `persian_diff_review` (`gpt-6.1-sol`, high, session
`01a1ce2a-ee7f-7623-a0f0-95ec98b2617d`) reviewed the
[214-ID closure](review/fa-c01.json), [93-ID correction delta](review/fa-c02.json),
and [14-ID final delta](review/fa-c03.json), which passed. Two nonlexical
cries use Persian script with the source timing and grouping.

Build `dist/fa-f407d001f870ba32`, pack SHA-256
`158a60b0ed7b24775ae961a9624f8f0fc15bc9ae6a3ff0e2b4933ea22c0e5aee`.
The verifier checked all 490 files and all 13 patched files match the
CrossOver probe copy. The pinned Noto Sans Arabic face covers all 102 used
code points and loaded in CrossOver. All 168 dialogue rows, nine shaking
groups, and nine settings strings passed layout and direction checks.
The intro advanced and credits scrolled. Runtime receipt
`dist/probe.SU0XolvZ/probe-result.json`, SHA-256
`32da81c763f97306dbba1f7156d0c64b10e81991519822763b095e77e783bbe7`.
Run with `BLOODMONEY_PROBE_LOCALE=fa tests/run-crossOver-probe.command`.

Hebrew (`he`) passed editorial review, packaging, and runtime checks with
201 translations and 13 preserved strings. The approved glossary layer
SHA-256 is
`f751578bf8e215b1066ebbf613b955b2a47252a0dea68aba825a9593d97ad390`.
Independent reviewer `hebrew_diff_review` (`gpt-6.1-sol`, high, session
`01a1ce35-c095-7513-8236-4ab831283c43`) reviewed the
[214-ID closure](review/he-c01.json) and passed the
[156-ID correction delta](review/he-c02.json), including 17 edits.
The worship cue uses the infinitive as a neutral command, and two
nonlexical cries use Hebrew script with the source timing and grouping.

Build `dist/he-f446a61deadf95b6`, pack SHA-256
`3d1156bb9fb722d74fc9eafb73507c76d3b2d83f06fdb2cb596aa672dd7517de`.
The verifier checked 490 files and all 13 patches match the CrossOver
probe copy. The pinned Noto Sans Hebrew face covers all 88 used code
points and loaded in CrossOver. All 168 dialogue rows, nine shaking
groups and nine settings strings passed layout and direction checks.
The intro advanced and credits scrolled. The receipt now includes the
exact pack hash. Runtime receipt `dist/probe.ATsPNMfA/probe-result.json`,
SHA-256 `725790a56894f39db49e19f3a51711d62d5147c5668236af971f6c3703ad212e`.
Run with `BLOODMONEY_PROBE_LOCALE=he tests/run-crossOver-probe.command`.

Hindi (`hi`) passed editorial review, packaging, and runtime checks with
201 translations and 13 preserved strings. The approved glossary layer
SHA-256 is
`9dbb024e088ef41c5af91648ccaef6060349e939fd1f47b0fcd9ab980a6650c0`.
Independent reviewer `hindi_diff_review` (`gpt-6.1-sol`, high, session
`01a1ce3f-4da4-7253-bb27-4147e1cad0c2`) reviewed the
[214-ID closure](review/hi-c01.json) and passed the
[106-ID correction delta](review/hi-c02.json), including 17 edits.
The scream at `Map001/1/18/86` retains three groups and three pauses,
with fewer repeated letters to fit the 564 px line width.

Build `dist/hi-55fa10630a916d2f`, pack SHA-256
`787abc2d732e2fc609f610cd9e44655ee915ee97869f9dcbaf75bc66a9421e9f`.
The verifier checked all 490 files and all 13 patches match the CrossOver
probe copy. The pinned Noto Sans Devanagari face covers all 120 used code
points and loaded in CrossOver. All 168 dialogue rows, nine shaking groups
and nine settings strings passed layout and direction checks. The intro
advanced and credits scrolled. Runtime receipt
`dist/probe.W9EmA7Cn/probe-result.json`, SHA-256
`a2ebd01ff7651f717f9cc15cc014afdc5b21ccc28a1b38bbc7d3693d9c86d0d0`.
Run with `BLOODMONEY_PROBE_LOCALE=hi tests/run-crossOver-probe.command`.

Thai (`th`) passed editorial review, packaging, and runtime checks with
201 translations and 13 preserved strings. The approved glossary layer
SHA-256 is
`a64abd26f121670c9b5d2b94d4c0d208e4c54ab0179138c606c8026a02e2e565`.
Independent reviewer `thai_diff_review` (`gpt-6.1-sol`, high, session
`01a1ce4a-ae37-7790-bd54-dc881808e588`) reviewed the
[214-ID closure](review/th-c01.json) and passed the
[70-ID correction delta](review/th-c02.json), including eight edits.

Build `dist/th-b1eb79b6ef85652b`, pack SHA-256
`f7ed44f2ccd7b4c3e191154c8bd5ee124b214e85b64f4158a081737e0e971da3`.
The verifier checked all 490 files. All 168 dialogue rows, nine shaking
groups, and nine settings strings passed CrossOver layout and direction
checks. The intro advanced and credits scrolled. Runtime receipt
`dist/probe.AsQXwB9e/probe-result.json`, SHA-256
`a9a02c442b00716f9b6c7099b06846ae2afea02b36355b61afbf54a554b82aeb`.
Run with `BLOODMONEY_PROBE_LOCALE=th tests/run-crossOver-probe.command`.

Filipino (`fil`) passed editorial review, packaging, and runtime checks
with 198 translations and 16 preserved strings. The approved glossary
layer SHA-256 is
`ce9a05968a1c2b6a9a1f3b49409a912976ee0997fd4e68063b358c4c4196db0d`.
Independent reviewer `filipino_diff_review` (`gpt-6.1-sol`, high, session
`01a1ce4b-949a-7502-88cc-eb9dbba42d2e`) reviewed the
[214-ID closure](review/fil-c01.json) and passed the
[152-ID correction delta](review/fil-c02.json), including 13 edits.

Build `dist/fil-5d25e717967078cf`, pack SHA-256
`3ec8024a1735ca2521099f9ade6dabbd7daf1dfc3c8325f246b055396008f07e`.
The verifier checked all 485 files. All 168 dialogue rows and nine shaking
groups passed CrossOver layout and direction checks. The intro advanced,
settings and help displayed, and credits scrolled. Runtime receipt
`dist/probe.WwDoJnMb/probe-result.json`, SHA-256
`bff0d567e04c9a56118c240c41122b10c4f58570530cebd07d7f803ddf31dc09`.
Run with `BLOODMONEY_PROBE_LOCALE=fil tests/run-crossOver-probe.command`.

The expanded dialogue probe also passed against the four previously accepted
builds. Each rendered 168 rows, including all nine shaking-text groups, with no
overflow or extra pages. Their map and plugin files, font stylesheets, and
packs matched the corresponding player builds.

| Locale | Runtime receipt | SHA-256 |
| --- | --- | --- |
| `ru` | `dist/probe.pNjF7Y98/probe-result.json` | `de340423741be4f6a7d594b50b7b5af00ea04814d8c9fe49ef0baf51f5dd85c7` |
| `es` | `dist/probe.ulxsPb5o/probe-result.json` | `698f583466c6dbdd95876fac8a5df74917fdf99d7839b1f11be6ea128c28703b` |
| `es-419` | `dist/probe.kEkYuvQb/probe-result.json` | `db7411e1225342e9b7f59257af418a33cbc3534b8aab16b7331b9bd4f827a18a` |
| `pt-BR` | `dist/probe.NrwIJHIe/probe-result.json` | `9cd25c25552d3d0965c41a03c78495875b414a17367ef29451c53b9fb4d520f3` |

The initial script probe ran the actual RPG Maker MV 1.6.1 message, options help
and scroll windows under NW.js 0.100.0 in CrossOver at 1280 × 720. Its source
is `tests/script-renderer-probe.js` and its exact receipt is
`dist/probe.i5iNK7HB/probe-result.json`, SHA-256
`48cab15cd7ce99852e803a68086c8e2f8f1cad45efe1358e01bb4b51c740c6ee`.
Run it with `BLOODMONEY_PROBE_MODE=renderer tests/run-crossOver-probe.command`.
The receipt's pass status records successful observation of each surface.
The measurements expose failures in the unadapted renderer.

| Locale group | Evidence and next gate |
| --- | --- |
| `de es es-419 fil fr id it nl pt-BR sw` | Synthetic Latin drew in order on the three surfaces. Check each pack against bundled font coverage and final line lengths. |
| `cs hu pl ro tr vi` | Latin and Vietnamese sample text drew in order, but the stock Latin face lacks characters used in the samples. The bundled M+ 1m covers the tested characters. Bind and verify a suitable face for each pack. |
| `el bg ru sr uk` | Greek and Cyrillic samples drew in order. The bundled M+ 1m covers the sampled characters. The Russian profile is already verified. Extend and verify explicit coverage for the other locales. |
| `ja ko zh zh-TW` | Short strings reached the three bitmaps. M+ 1m lacks sampled Simplified Chinese, Traditional Chinese and Korean glyphs. The narrow-window probe measured 1288 px for unspaced Chinese and 1540 px for unspaced Japanese in a 576 px dialogue bitmap. Both stayed on one line. The Latin control wrapped to three lines and fit. Add CJK-aware wrapping and verify a covering font for each locale. |
| `th hi` | Thai produced 28 draw calls for 23 graphemes. Devanagari produced 38 for 25. Both fonts lack the sampled script characters. Require shaped runs, proper line breaking and a covering font before translation. |
| `ar fa he` | The game drew logical character order at increasing x positions. Joining, marks and visual bidi order need a renderer adapter. Both fonts lack sampled characters in these scripts. Verify shaped RTL text with embedded numerals and Latin text. |

The narrow-window receipt is `dist/probe.lvcjT1Yc/probe-result.json`, SHA-256
`9b06f4ee22164a256ad457e20f0c8bd928d6afb39cd3bcf740aaf8078287b2ad`.
Its exact probe source SHA-256 is
`2ffb32d7ce1f3d9ab9749cc5b85adf35ef3250e3a6ab04844c4785f8ddd250fd`.

A CJK prelayout candidate now passes synthetic tests for `ja`, `ko`, `zh`,
and `zh-TW` in the actual dialogue, options help, and credit windows. The probe
uses each locale's pinned regional [Noto Sans CJK face](renderers/cjk-fonts.json)
and the [line-break helper](renderers/cjk-lines.js). Long samples fit the
576 px dialogue width in multiple lines while retaining punctuation, embedded
Latin names, nonbreaking numbers, and character order.

Run `BLOODMONEY_PROBE_MODE=renderer-cjk tests/run-crossOver-probe.command`
with the pinned fonts and OFL license staged in the directory specified by
`renderers/cjk-fonts.json`. The runner verifies every input SHA-256. Receipt
`dist/probe.XWPw5y6J/probe-result.json`, SHA-256 `a960c4b55bfff53e29e1919535d65de62d3cb74255d13f81b869408e2f42e1d1`.
Probe SHA-256 `933440e26475ef8a2025d51fd8b93ef149f150664918774d489e2f447ef1ede1`.
Wrapper SHA-256 `24392c93b984f2eef6bb94e39bb158e626611801ff985eb77497ff45fb5adb8c`.
The later control-aware fixture exercises the same four fonts in the game’s
576 px dialogue bitmap. The layout retained grapheme order, dispatched color
code 1, drew icon 80, changed from 28 px to 40 px and back, and retained the
15- and 60-frame waits. Each sample occupied two or three lines and fit its
first page. The unstyled dialogue, help, and credit fixtures also passed.
Runtime receipt `dist/probe.tZQdd0nb/probe-result.json`, SHA-256
`aa484b927826a487fb6dded8f2596ecce4cac0a12974a58c3a00486a419d87f1`.
Probe source SHA-256 `07ed14a4d2f47e34c39329a09b14c5e38fc441abbc72e71fffb3969fb4390f7f`.
Wrapper SHA-256 `6ab8fe96a40dd0c46f45ca27203e2dc26818748fbd0537ac97ae54925991c11d`.
The [CJK message hook](renderers/cjk-message.js) now wraps the converted
text through the game’s normal message-window entry point in the isolated
probe. The four controlled single-page fixtures still passed. Longer samples
using the game’s explicit line-break marker rendered in order across two pages
for each locale. The game paused at the page break and every page fit the
576 px window. These pagination samples use the standard font size throughout.
Runtime receipt `dist/probe.OXaXo1bL/probe-result.json`, SHA-256
`8950b1d0f132a432652355b58202954f300d3fad2c826b10178e37f8b6805a2d`.
Probe source SHA-256 `fc058827481969112cc2b1e70b9a3f53c10797de10f5281615d1e6d546e993dc`.
Message hook SHA-256 `9fcb50680c87345b08eecd066846f39e7d0512a121a79eab20bac0c1bea556ad`.

The same hook module now wraps text through the original options-help and
scrolling-credit entry points. On all four regional fonts, help samples
wrapped to two lines. The styled credits kept a blank line, rendered at
40 px and 28 px, and scrolled in order. Every line fit within the 1244 px
bitmap. The controlled and paginated dialogue fixtures passed again.
Runtime receipt `dist/probe.J6JMoRId/probe-result.json`, SHA-256
`8d84464dbafe401c0c2eb7779669d7320aa2ec546b945e76dd73fa2d90d53a98`.
Probe source SHA-256 `1b06d8437d29f7564be8a5a5a3ab44374b089c2b3358a5a4ef9783a2798051e1`.
Hook module SHA-256 `e311a9f57d14a1ac314a2d6150b986966ab66fc84a77ba2772d0077d9136def5`.

The packer now supports `fontProfile: "noto-cjk"` for the four locales in
[the font manifest](renderers/cjk-fonts.json). Stage the selected locale’s
font and the license at the manifest’s declared directory. Packaging checks
their SHA-256 values, binds the regional face as `GameFont`, appends
`BLOODMONEYCjk` to the existing game plugin list, and verifies all 490
files. A modified added plugin and a case-insensitive path collision were
both rejected by the verifier.

The packaged CrossOver fixture used the Dutch build as its base, selected
the Japanese font, and booted the wrapping hook through the game plugin
list. The generated patch bytes matched that fixture. The probe loaded the
packaged Japanese `GameFont` declaration and exercised the four regional
fonts with synthetic dialogue, help, and credits. Runtime receipt
`dist/probe.cjk-package.fpwnkfzt/probe-result.json`, SHA-256
`5370171afa7439b423439cf813c758bd24a0f0a07223be578ff50c534238f6a3`.
The shaking-text probe then exercised the same wrapping hook with the
game’s actual shaking sprites. Japanese, Korean, and both Chinese samples
each rendered over two lines, retained logical order, and fit the 576 px
message window at the sprites’ nominal positions. The previous controlled,
paginated, and scrolling checks also passed.
Runtime receipt `dist/probe.56ufJo9E/probe-result.json`, SHA-256
`d5d9fb6fb2b51887ed0de9a4e0c07f84ece78725551f0f638b50f189be268e9d`.
Probe source SHA-256 `72ef1189fee01c54951f95a7b53b32a759d41f22009d6b6775e3e3b6559afa6a`.
Japanese, Korean, Simplified Chinese, and Traditional Chinese passed corpus
coverage and player-build QA.

The next shaped-script probe has [pinned Noto font inputs](renderers/shaping-fonts.json)
for Arabic and Persian, Hebrew, Hindi, and Thai. Font and license bytes match
the manifest. Their cmaps cover the five synthetic samples, including mixed
Latin text, numerals, and diacritics. A local HarfBuzz comparison shaped words
from all five samples without missing glyphs and recorded a different glyph
sequence from isolated code-point rendering.
Diagnostic `dist/shaping-font-diagnostics.json`, SHA-256
`70f720a01c1f2b039b6a52d3b5df29a4f37bb018f2fb797ad776b8e913774456`.

Run `BLOODMONEY_PROBE_MODE=renderer-shaping tests/run-crossOver-probe.command`
with the pinned shaping fonts staged. In CrossOver, the probe drew complete
synthetic text runs into the actual message, help, and scrolling-window
bitmaps. All 15 complete-run rasters differed from isolated character
drawing. Arabic, Persian, and Hebrew also produced different rasters under
right-to-left and left-to-right Canvas direction with the same right
alignment. The test compares the rendered pixels and measures their bounds.
It does not trace the visual order of individual spans within each run.

| Locale | Message line | Help line | Credit line |
| --- | --- | --- | --- |
| `ar` | 36 px | 42 px | 36 px |
| `fa` | 48 px | 52 px | 48 px |
| `he` | 36 px | 40 px | 36 px |
| `hi` | 40 px | 44 px | 40 px |
| `th` | 42 px | 48 px | 42 px |

Each value is the tested line height for one sample. The engine’s original
36 px height leaves insufficient space for several samples. The probe uses
the measured ink bounds and the MV baseline formula to test the larger
heights. Runtime receipt `dist/probe.EcI3lJqE/probe-result.json`, SHA-256
`6ffe2a71c9731412be16fecf210921472de63bafff6e0c161d591c8076b27c79`.
Probe source SHA-256 `d63e03cc67ac87126204494999cdbb190dd944b8a8865d9eb20bcae5f18c8fa1`.

The follow-up probe wrapped the five synthetic samples at the narrow
message window's 552 px usable width. It measures each candidate as a
shaped run and uses dictionary word boundaries for Thai. The original
logical text and grouped numbers survived the breaks. Arabic, Persian,
Hebrew, and Hindi fit on two lines each. Thai fit on three, with a break
inside the passage that had no spaces. Each row's raster fit its assigned
vertical bounds. The synthetic rows were drawn directly to the dialogue
bitmap.
Runtime receipt `dist/probe.kNq3HyMz/probe-result.json`, SHA-256
`f807c6cad047dc5ba6b5145e7ed16b03480700f3a3cfe6805272b6604c6d25bb`.
Probe source SHA-256 `dc236458865c515f64e526b64ed5c50b2ac81c41cc2d20739a2f1b62160fb539`.
Wrapper SHA-256 `b8b128bbdda0dc40fdce6614f15f90b6235a5aad78a6d31af365b3eb7dc8b369`.

The event probe ran two synthetic messages per script through the stock
RPG Maker interpreter. For all five scripts, the dialogue window drew a
partial shaped run before completing it, honored 15- and 60-frame waits, and
advanced to the next message through the normal input path. Canvas used
right-to-left direction for Arabic, Persian, and Hebrew, and left-to-right
direction for Hindi and Thai. The message window's normal text padding kept
the ink inside both horizontal edges. The harness resets the startup message
state before running the event sequence.
Runtime receipt `dist/probe.RDZhNVWm/probe-result.json`, SHA-256
`7ab055137c22c857222c3ef5fdfa8a70e7435cd6924ad0072c56774ac679d2ee`.
Probe source SHA-256 `270580eb1ad9bb05575362e7917db2e803a7c895bf830c772364bba503359d0b`.
Message adapter SHA-256 `b33e62ab019b68a8335edd62d7133bed06d000a808116f4198e2f917515b98a6`.

The follow-up used the same interpreter and natural page break, with
enough explicit lines to fill the message window. The first Arabic run
showed ink below its assigned 36 px row during gradual reveal. The adapter
now sizes the row from the maximum ascent and descent of every rendered
prefix, including the outline and a margin. All five fixtures reached two
pages, paused at the break, and advanced to the second page and next event
message through the engine's normal input path. Both pages fit their row
and bitmap bounds. The tested dialogue line heights were 48 px for Arabic
and Persian, 36 px for Hebrew, 40 px for Hindi, and 43 px for Thai.
Runtime receipt `dist/probe.CDI56EG0/probe-result.json`, SHA-256
`5d83ab7c30048f41c2f65f2261850fc5cff977f76a9f691c19d3e1bd3e21fe5f`.
Probe source SHA-256 `85ed5f18b8a51d22e1a60e3bd8b8a4d5e3e82e9d35253762a1d2c3517fdf6081`.
Message adapter SHA-256 `bee92f6a7fdb3e13e8ea786074a9a6244987e1486de94d621e8786a14f7b8ce8`.

The styled-dialogue fixture starts with the game's explicit line break,
color 1 and one font-size increase. The interpreter dispatched both native
style controls for Arabic, Persian, Hebrew, Hindi, and Thai. Each shaped
run drew at 40 px below the original 36 px blank row, in the expected
direction and within its assigned bounds. The same run passed the existing
two-page progression tests. Style replay after a page break has not been
exercised with a styled multi-page fixture.
Runtime receipt `dist/probe.IrDvuMco/probe-result.json`, SHA-256
`f0dc8352f6ae51a5f380a2e820caa7a5de5ef88b965e8832b670b2ab636be562`.
Probe source SHA-256 `e399d8462d179cc3ab47296fd746ea6f2dde701c752198bcddb732c7e26a88c8`.
Message adapter SHA-256 `a8ba29a4f035d7b2564ef288c8839d732d2610a88d6d4c30435e56a16e8df419`.
The runner now uses macOS copy-on-write copies where the filesystem supports
them. For this run all 485 archive paths had distinct inodes and byte
parity with the base build, with the expected script injection into its
own `www/index.html`.

The shaking fixture uses the game's leading `\Shake` control. The adapter
draws the progressive shaped prefix into one native shaking sprite per row.
All five scripts rendered two complete rows in their expected direction.
The sprites moved under the original plugin and were removed when the next
message opened. The same run passed the leading-style and two-page tests.
Runtime receipt `dist/probe.QAei6aJN/probe-result.json`, SHA-256
`9eb870ca0b3cf55fa1d7eec2c7ec51f403e3015a968c68d11d904c048271a282`.
Probe source SHA-256 `96a7c732a25f4dca21750dd262b1036cd09a4247405bba065160fe1035bc61e0`.
Message adapter SHA-256 `459f3a6416372407555a8ebc9f1dae60e747b4443f8845a6e9f82ebe168246a9`.

The settings help fixture exercised the actual YEP options menu and
`Window_Help.refresh`. Selecting Master Volume fed the synthetic
description through its normal `HelpDesc` path. The global punctuation
plugin also emits pauses for static windows, where the stock help renderer
ignores them. The adapter removes those generated waits before shaping.
All five samples drew as complete runs in the assigned font, direction,
and alignment, with ink inside the help bitmap. This probe covers help
descriptions. Option labels with icons and full-corpus fit still need testing.
The same run passed the dialogue pagination, leading styles, and shaking tests.
Runtime receipt `dist/probe.rxNrGMyX/probe-result.json`, SHA-256
`b9c8cc3d37c7d79c52249846d7cce3dde3ca34d247b13a245e1ec31cfcf90266`.
Probe source SHA-256 `20b352d97d11bcf0b43072708c52eca1a46530a1fc06dabf722e7df8255fe66a`.
Message adapter SHA-256 `7dbf3ad2738e6b8909b9bc4ed0770e814e03a6b8c26f8518609956605f74cc29`.

The credits fixture fed the original scrolling window through interpreter
commands 105 and 405. All five scripts preserved the unchanged title,
two title size increases and two resets, a blank row, and three size increases
on the closing cue. The rows used 52, 28, 28, and 64 px type and stayed inside
the bitmap. The game advanced the scroll origin through its usual update.
The adapter now lets the engine consume the escape introducer itself when
measuring styled rows. The same run passed settings help, leading dialogue
styles, pagination, and shaking. An earlier launch exited before the probe
script ran; the passing fixture used the verified Greek build as its base.
Runtime receipt `dist/probe.8aCF4aO9/probe-result.json`, SHA-256
`5c94cf516631f1f11f292ab1dd131e460e14212ca22287ed4b932419127f1a28`.
Probe source SHA-256 `1f3c2b2155746cd4f96584bdd926b39908fec5e4d83d485a484716a36c4b766b`.
Message adapter SHA-256 `a8fb202ec7273075a6e8424fbe22ff7703e7befeaff8547f4d82e38abf35b438`.

The settings-label fixture exercised the actual category, exit, and
Master Volume rows in YEP Options Core. All five scripts dispatched
the original icons 87, 16, and 80. The adapter placed the icon and shaped
label in separate areas inside each row and reserved the native gauge
region. The gauge drew with its normal font after the shaped label.
The fixture selected the largest font size that fit each row from 16 px
through the stock 28 px. The observed sizes were 20 px for Arabic and
Persian, 28 px for Hebrew, 25 px for Hindi, and 23 px for Thai.
The same run passed credits, options help, and dialogue fixtures.
Runtime receipt `dist/probe.aEUwLSun/probe-result.json`, SHA-256
`6f211d09769ee1be6a0e0dc9f749b8c37c2ef628e0fe8a8cece36580f0d632fa`.
Probe source SHA-256 `ab27285bc4f457fbdcfbdef4d81cf4dfaa6a4b1e67bf9a6c3af213160b9c2a8e`.
Message adapter SHA-256 `dcb5b38b99a221a18d4000a46a3c26714886b31c6e975f5545f790e578b7a389`.

The mixed-direction fixture compared rasterized Arabic, Persian, and Hebrew
runs against independently drawn word, Latin, and numeral samples. With the
RTL base direction, the left-to-right pixel order was Latin text, amount,
and the RTL word. The LTR control put the RTL word first. Both kept the
digit order inside the amount. The same run passed the earlier fixtures
for all five locales. Runtime receipt
`dist/probe.b5ScTwOC/probe-result.json`, SHA-256
`135f22f18f88ae8bdbb8c996de944d04fce08c565d46b8eb716cbec353cc9c96`.
Probe source SHA-256 `a9f80a8c471756d231a3663f8d4ba6ea14a42fd4bf2c7b77b5ce20bcfa06ff1e`.
The `noto-shaped` player profile packages the pinned font and license,
loads the renderer after the original plugins, and binds direction by
locale. In an initial Arabic fixture, changing the default game font
caused a stock line to overflow. The final build loads the shaped face
separately and applies it when the text contains the target script.
The synthetic Arabic player fixture verified all 490 game files. In
CrossOver its Arabic intro, settings and help, shaking dialogue, and
scrolling credits passed with the packaged plugin and font. The full
probe ran 168 rows through the game and recorded no overflow or direction
errors. Runtime receipt
`dist/shaped-player-smoke-ar2/probe-result.json`, SHA-256
`ca8e2715c6c6ba8ecd4accb7386272479d60690e82a8f238e4a090b54557caa3`.
Static packaging checks selected the pinned font and direction for all
five supported locales. The Arabic pack has since passed full-corpus checks.

A follow-up fixture verified the unchanged Latin credit title under Arabic,
Persian, and Hebrew. The row remains right-aligned while Canvas reads
`BLOODMONEY!` left to right. The title's raster differed from the forced-RTL
control in all three locales. All five locales passed the complete synthetic
renderer probe. Runtime receipt `dist/probe.tEuFBVYS/probe-result.json`,
SHA-256 `d0894600e9568a8210947ed7dec26cd6e2e532fe21705b9405696ded6265145d`.

After the Arabic draft exposed wider intermediate forms, a regression fixture
checked wrapping a word whose prefix is wider than its final form and keeping
the wait on the preceding row. The complete five-locale synthetic probe also
passed on the revised renderer. Runtime receipt
`dist/probe.bJfXdZEY/probe-result.json`, SHA-256
`a7d7f7993886af3a5d6301dcbb4e54ef419ef1c991175f45159d0a1557a1f687`.

## Final catalog verification

The 30 locale packs match the approved glossary catalog. They account for
6,420 source text slots, with 5,957 translations and 463 preserved strings.
For every locale, the installed build matched the pinned source archive and
exact patch bytes. The final review receipt matched the pack and glossary
hashes. All displayed code points were covered by their assigned fonts.
The verified patch paths preserve the original texture and audio files.

Each locale has a CrossOver receipt that matches the reviewed pack and
installed patch files. All 168 dialogue rows and nine shaking groups
per locale passed layout and drawing-order checks. The probes advanced the
intro, opened settings and help, and scrolled credits. The five shaped
locales also passed direction and fit checks for all nine settings strings.

The following locales were rerun with the explicit drawing-order check.

| Locale | Runtime receipt | SHA-256 |
| --- | --- | --- |
| `ru` | `dist/probe.WEJoKnMn/probe-result.json` | `7f4e1443160d3f55095f03c68000dc591c04ab84989590a49352c7a0135c4129` |
| `es` | `dist/probe.a7owLZVB/probe-result.json` | `a26159d89c9c84e3784abe0f410e59562c613b2ac55714d518147311bc54fc1d` |
| `es-419` | `dist/probe.O9cqWl0A/probe-result.json` | `d593a915842539e73feebe0edb3b725eace9d5838af0b7bae7d4a108b8e7267b` |
| `pt-BR` | `dist/probe.FQyxvyiY/probe-result.json` | `3b1504c63301a068559b168c05437b899abe283d5959dcb609a485ed2654ce1a` |
| `fr` | `dist/probe.qaBhVhe0/probe-result.json` | `16a63b05b979cd0fdfdf5bba0268d9c0cb53d920552fade124a3f70bada4788d` |
| `de` | `dist/probe.WlRrFyLi/probe-result.json` | `ded0b03e040642062ae1964c2a103b7665358e31023b191fdce309845be6ecf9` |
| `it` | `dist/probe.GGVm8j6J/probe-result.json` | `4b65afe71216a9a7ea3d63f8a0e3987bc2397bf3d26d7b6276bba8239c0234ce` |
| `nl` | `dist/probe.jZBMdfcn/probe-result.json` | `3e5c8cd4948fef0ffa7eaa010f2a9ccf539bfda955cad3cf4a787e425c676b72` |
| `pl` | `dist/probe.1G9QAzJU/probe-result.json` | `89736f8d25d496af0fb0bd502ee69b5054f0b2acf542c7862dbd85a5ee78791b` |
| `cs` | `dist/probe.Tz6cGHyQ/probe-result.json` | `cf4ae3e11e6ada397944fee52d94fc054397b1b2b65264e86d6a26c665c40188` |
| `tr` | `dist/probe.B5k5pVjU/probe-result.json` | `bf448767de925130678116ac5d43d6af5357a58061d645bebc0a4c213fced8de` |

The 11 Python regression tests passed. Local builds remain available through
the locale picker. Source-only archival is pending because the required
`/Users/antonkrutov/Desktop/ProjectStorageAudit/policies/SOURCE_ONLY_ARCHIVAL.md`
reference was unavailable at finalization.

## Installer and project cleanup

The Sonic installer source was the archived canonical checkout
`/Volumes/KINGSTONMAC/old projects/The Murder of Sonic the Hedgehog Localization`
at `d9213cfbc4b650f73be80e46c54a340f26fd941a`. BLOODMONEY! ships a Windows
installer with the Sonic installer's Win32 sidebar, game-folder picker and
background worker. The installer uses the original window icon declared by
the game package and a crop of the roadside stall from the original
`www/img/pictures/Intro2.png` in the sidebar. Its translation
payload comes from the RPG Maker MV packer. The offline engine keeps an
original-file backup by SHA-256 and uses a persistent journal to roll back
interrupted changes. The installer includes all 30 locales and can restore the
original English files.

Installer source is in `installer/`. `dist/installer/` holds
`BLOODMONEY-Windows.zip` and its SHA-256 manifest. A rebuild needs the archive
and pinned fonts already specified above. The verified build tool was Go
1.26.11 for darwin/arm64 from
`https://go.dev/dl/`, SHA-256
`e3a42e67a7a8acf450ebada2b074c7ca863000ca514907b7185b45e8f5cdff57`.

The packaged Windows engine passed all 30 locale switches, English
restoration, retry, interruption recovery and conflict protection under
CrossOver on a disposable fixture from the pinned archive. See
`dist/installer/SHA256SUMS.txt` for the archive hash.

On 2026-11-12, the shipped x64 installer ran in Windows 11 ARM64 under
Parallels. The installer ZIP SHA-256 was
`ef1f7984f51e73d81757572ceb526504c85968d87bbd496e0d7e24bb49d76fed`.
The installer's Russian selection produced an active `ru` receipt with no
pending changes. All 30 expected file hashes or absences matched on a fresh
game copy. The installer's **Launch game** button started that copy of
`BLOODMONEY!.exe`. The initial window check timed out while the process was
still starting. The same process subsequently opened a responsive
`BLOODMONEY!` window without a relaunch or compatibility flags, after
several minutes of first-launch startup. The game was left running with
Russian installed. This check covers Windows on ARM under Parallels.

The installer's running-game check compares the selected game directory with
the running executable's directory. Other BLOODMONEY! copies can stay open.
In the BLOODMONEY CrossOver bottle, the guard detected a running probe when
its own folder was selected and cleared the separate stock installation.

The installer detects a game beside itself or under
`%ProgramFiles%\BLOODMONEY`. If it finds neither, Install opens the folder
picker. A copy patched by the standalone packer can be adopted when every
managed path matches one supported language. The installer verifies and stores
the original versions of its changed files before recording the active language.
CrossOver discovery found the existing Russian game at
`C:\Program Files\BLOODMONEY\Click Me`. The adoption, switch to French and
restoration to English were checked on a disposable copy.

For CrossOver launches, the installer passes the game's window graphics flags
when it detects Wine. The BLOODMONEY bottle uses DXVK. A relaunch using the
same Windows shell call and flags rendered the title menu in the Russian
installation. A launch with the flags and the previous graphics backend
remained blank.

The installer artwork update was checked in Windows 11 ARM64 under Parallels
using the rebuilt ZIP. Windows loaded all six icon sizes and the separate
sidebar bitmap, and the installer window showed both assets. The rebuilt ZIP
SHA-256 is `3c8d01dace894b306a8f57d480e1dc3f81894a65cb6c7784f12e05418050e81e`.

The cleanup removed 16,049 byte-identical copies of original game files from
completed inactive probes and older unreferenced locale builds
(89,765,181,095 logical bytes). It preserved probe receipts, profiles, saves,
logs, original archive, pinned font inputs, all current per-locale builds and
active probes. All 14,595 game files across the 30 current builds passed
verification after cleanup. A pruned historical directory serves as an evidence
directory. Generate a new disposable copy with
`tests/run-crossOver-probe.command` when running a new probe.
