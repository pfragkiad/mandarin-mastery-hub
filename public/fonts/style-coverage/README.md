# Shared sans and print rare-character coverage

The shared `Tutor Sans Extras` face extends full Noto Sans SC with Plangothic
P1/P2 V2.9.5795. `Tutor Serif Extras` extends print coverage using BabelStone Han
16.0.3, then Jigmo (2025-09-12) only where BabelStone has no exact glyph. Existing
matching Google, Vocabulary and Extras coverage retains priority. Handwritten
coverage is unchanged; the legacy shared Rare Han remains last for other symbols.

`sources.json` pins original download URLs, exact font/archive bytes, member names
and license hashes. The `*-google.json` snapshots record the Google range boundary
and response hash; do not silently refresh it. `manifest.json` records every exact
subset selection, source and compiled hash, plus catalogue and all-data coverage.
WOFF2 binaries live on the Lovable CDN; each `.asset.json` pointer is retained here.
Every slice has at most 100 glyphs and loads only when its unicode-range is drawn.
Original outlines and copyright notices remain; internal families are renamed
Tutor Sans Coverage / Tutor Serif Coverage. Fonts never provide pronunciation,
script identity, decomposition or Hanzi Writer geometry.

Build with `python3 scripts/build-style-font-coverage.py --source-dir /tmp/style-fonts
--output-dir /tmp/style-build`, using the original files named in `sources.json`.
Upload completed WOFF2 files with `lovable-assets`, save the pointers here and install
exact faces in the marked `src/fonts.css` block. `--check` rebuilds into `/tmp` and checks
manifest equality, source/license hashes and all installed CSS ranges. Run the
companion `src/lib/style-font-coverage.test.ts`; browser checks verify downloaded
bytes and actual font selection in both styles. Rebuild when runtime data grows.
Only UTF-8 CRLF-to-LF handling is allowed for text; original sources, archives,
licenses and compiled fonts retain exact-byte SHA-256 checksums.

Licenses are retained here: Noto Sans and Plangothic SIL OFL 1.1, BabelStone Arphic
Public License, Jigmo CC0 1.0. Learner-facing credits live in Preferences only.
