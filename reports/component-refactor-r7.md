# R7 — Group repeated vocabulary font URLs

Implemented in `825fac3b6`, following the owner's consolidation review after R6.
Baseline: `a478413fa`. This is CSS grouping only; no font binary was merged,
rebuilt or uploaded, and no pointer, glyph mapping or family stack was changed.

| Family | Previous declarations | Grouped declarations | Unique URLs before/after |
| --- | ---: | ---: | ---: |
| Tutor Vocabulary Kai | 194 | 88 | 88 |
| Tutor Vocabulary Serif | 130 | 88 | 88 |
| Total | 324 | 176 | 176 |

The sheet now has **980 font declarations**, down from R6's 1,128. Its canonical
UTF-8 size falls from **981,115 to 945,044 bytes**. Production CSS falls from
**1,703,655 to 1,670,333 bytes**, saving **33,322 bytes** before transfer compression.
Removing font rules from the two compiled sheets leaves byte-identical layout CSS.
No reduction in font requests or font-download bytes is claimed.

## Selection and regeneration safety

[`vocabulary_font_css.py`](../scripts/vocabulary_font_css.py) groups only identical
URLs within each vocabulary family, retains the first occurrence as its anchor,
and emits sorted, disjoint, compact exact Unicode ranges. All other descriptors
must match. It compares the **complete ordered list of distinct candidate URLs
for every declared code point**, before and after the edit, and refuses an unsafe
edit before writing. This includes earlier fonts that could supply a missing
glyph; comparing only range unions or the first candidate would be insufficient.

The actual migration preserves all **2,754 declared points per family**, all URLs
and candidate lists, and the other **804 font faces** verbatim. Source comparisons
were repeated with both LF and CRLF inputs. Repository-owned CSS comparisons use
UTF-8 with CRLF converted to LF only; original source/font bytes and checksum
bindings are untouched. The historical section comments remain, with an explicit
note that grouped ranges may span those sections; per-addition font reports stay
intact.

The vocabulary extender reuses the shared range parser/formatter and groups its
output. The self-hosted mirror groups after resolving original URLs to uploaded
pointers. Existing readers and coverage tests recognize the same single-line
format. `python scripts/vocabulary_font_css.py --check` checks the canonical form;
`--write` repeats the guarded edit. Installers call the helper automatically.

Later overlapping faces are checked first, and effective coverage also depends
on the actual font cmap. These are separate rules in the
[CSS Fonts specification](https://www.w3.org/TR/css-fonts-4/#composite-fonts).
Consequently, this change does **not** delete earlier faces merely because the
last base subset declares overlapping ranges.

Binary merging was skipped. **83 of Kai's 88 URLs** are also referenced by the
base LXGW WenKai TC family; retaining them preserves existing cache sharing.
Larger binaries would also change download granularity: a used code point can
trigger the whole matching font file, as described by
[MDN's unicode-range guide](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face/unicode-range).

## Validation and remaining work

- **Eight Python tests pass**, including LF/CRLF grouping/idempotency, exact
  fallback order, rejection of intervening-overlap and descriptor conflicts,
  extension parsing with no unnecessary fetch, extension of an existing URL,
  self-hosted reinstall/check, and existing rare/pinyin installer replay.
- The mirror's offline `check(None)` passes for all 426 font pointers and exact
  source/licence bytes. Wiktionary replay yields 29 unchanged outputs with exact
  cmaps; all ten meaning-reference chunks retain their exact bindings/cmaps.
- TypeScript, production build, `git diff --check`, the canonical grouping check
  and **88 production-CSS control checks** pass.
- The final focused font/CSS suite has **29 passing tests and two baseline
  failures** across ten suites: both primary
  vocabulary families still omit the same **2,665 points** from the vocabulary
  test inventory. The grouping/range guard passes. A WenKai runtime-data scan
  exceeded the default five-second budget during a busy run; isolated replay
  passed both tests in 3.05 seconds. Final verification uses a local 60-second
  timeout without changing repository test configuration.
- Chrome's **72 before/after font/geometry comparisons** match across 390/1280px
  and the four font preferences. The **same 28 font URLs** are requested. As in
  R6, ten mirrored files are served from checksum-verified originals, local rare
  subsets are unchanged, and 38 selections use custom fonts. Sixteen uploaded
  assets remain unavailable to the local fixture, so this is not full CDN font
  validation.
- Those sixteen URLs were individually re-requested at the origin used by R6's
  sample: **all return HTTP 403**. Neither an authenticated preview host nor its
  token is configured locally. That result establishes an access limitation at
  that origin, not sixteen corrupt or missing font files. Authenticated preview
  verification remains open.

Renewing primary vocabulary coverage is a separate font-generation pass. Manual
live hand-drawn Recall from R4/R5 remains the owner's unverified check; this batch
does not simulate drawing. Temporary fixtures/logs/fonts stay outside the
repository. The pre-existing untracked `reports/image.png` stays untouched.
