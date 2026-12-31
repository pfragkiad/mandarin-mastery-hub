# F1 — Verified primary Vocabulary font renewal

Published follow-up: [live verification and D2 assertion cleanup](published-d3-f1-verification.md)
closes the later publication/CDN checks and four stale assertions. The original
batch measurements and verification scope are retained below.

Implementation `7d7632d31`; fallback-priority guard `838ee3d34`; baseline `058a8749e`.
[Verification data](vocabulary-font-renewal-f1.json) and the
[font handoff](../public/fonts/vocabulary-renewal/README.md) retain source hashes,
actual cmap ranges, protected candidate priority and the owner's exact fallback
decision. All 5,405 recorded vocabulary Han points were assessed.

| Primary family | Effective gap before | Reused primary-file cmaps | Reused other same-style files | New original-WenKai subset | Remaining gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tutor Vocabulary Kai | 3,039 | 2,601 | 371 | 17 | **50, explicitly retained on fallback** |
| Tutor Vocabulary Serif | 3,039 | 2,559 | 480 | 0 | **0** |

The audit uses each declaration's **range ∩ actual cmap**. It therefore includes
the 374 previously advertised-but-absent Han points that a range-only test missed.
It does not claim that every earlier gap displayed a missing-glyph box: the
existing fallback stack already supplied many of them.

## Exact files and priority

Existing slices retain their original bytes, URLs, weight/style and source
scope; new ranges use locally verified exact code points. No original font was
merged, rebuilt or uploaded. The manifest checks 306 files: 290 retain verified
historical hash bindings; 16 are recorded as observations or the new derivative,
without asserting a historical check that was not established. No old checksum
was refreshed. Pinned upstream Google CSS and the five notices are byte-identical
to D2, and all repository-relative paths are portable `/` paths.

The only new font binary is a **7,488-byte** 17-point derivative of the already
pinned original LXGW WenKai v1.530 TTF. The original source SHA-256 remains
`2d73eea94ad808999d90c0000c239a84a33b09d4bc6ab6c5b8bbf1eda8a7fc8b`.
The source TTF stays outside the repository. The web derivative has a new family
name and the exact original OFL notice; all 17 decomposed curves and advance
metrics match the source, and rebuilding reproduces the recorded output hash.

Its `Tutor Vocabulary Kai` alias stays **ahead of `LXGW WenKai TC`**. The unchanged
`Tutor Kai Variants` family stays ahead of both. Candidate-order hashes protect
all pre-existing points outside the explicitly reviewed coverage additions;
`vocabulary_font_css.py --check` passes with one URL per primary family and
sorted ranges. Primary declarations increase from 176 to **297** (138 Kai,
159 Serif); total faces increase from 980 to 1,101. This is coverage work, not a
declaration-count reduction. Built CSS grows by 65,858 raw bytes, while reusing
existing font cache entries and adding only the tiny derivative.

## The owner's retained 50-point Kai fallback

These points are absent from both checksum-bound full WenKai v1.530 source
fonts (original and TC). The owner explicitly chose **preserve existing fallback
for this batch**, so no Serif outlines are relabelled as Kai and no missing
characters are claimed as primary coverage. The exact existing Rare Han files
cover all 50:

`U+202B2, U+21D06, U+21DC8, U+21FBB, U+224CB, U+227A1, U+2368E, U+24783,
U+24E35, U+24EF1, U+25B14, U+25C20, U+25D12, U+265D4, U+27244, U+272AD,
U+27526, U+29D69, U+29F7A, U+2A88C, U+2A8A0, U+2A9D8, U+2AD63, U+2B3BA,
U+2B6F0, U+2BD95, U+2C337, U+2C892, U+2CC7C, U+2CE1E, U+30067, U+3009C,
U+30195, U+302FD, U+3038C, U+3038E, U+30C5B, U+30CAF, U+30F9A, U+30FA4,
U+30FC9, U+3107A, U+3127D, U+31280, U+3129D, U+312A9, U+31336, U+31339,
U+31FD7, U+32407`.

Tests require this **exact** exception set and actual primary-cmap coverage for
every other point. Future vocabulary additions cannot silently expand it. The
extender also recognizes this explicit review rather than repeatedly requesting
fonts that do not contain those glyphs.

## Verification

- 118 combined focused D3/F1 tests pass, including the formerly failing primary
  font-coverage checks. Three F1 Python tests protect LF/CRLF replay, exact source
  outlines/advances and both source fonts' absence of the approved 50.
- All eight font-installer replay tests pass. The self-hosted installer now
  replaces its block **in place**, preserving preceding renewal rules on repeated
  installs. Neither upstream CSS nor its recorded notices are regenerated.
- TypeScript, production build and 88 computed CSS checks pass at 390/1280 px in
  both themes. The previous unrelated D2 assertion failures are outside this
  focused run; this is not a claim that the entire historical suite passes.
- Chrome's actual font-selection inspection confirms all 17 new glyphs use
  `TutorVocabularyKaiRenewal`, the known Kai variant examples stay off TC, all
  50 exceptions use existing custom Rare Han fonts, and all 5,405 Serif glyphs
  use the primary custom family.

That font-only browser validation served the exact verified cached bytes for
existing CDN URLs and the new subset at its real local production URL. It is not
a fresh live CDN transfer/access or loading-speed measurement. No new uploads
are needed. Publishing and post-publication live checks remain separate from
Git/Lovable editor synchronization; owner hand-drawn native Recall acceptance
also remains separate.
