# Original WenKai handwritten coverage

43 demand-loaded WOFF2 subsets cover 4,272 exact code points used by `src/data`
and `public/data` that the existing Kai faces do not declare. Their combined
size is 1,632,384 bytes; a page downloads only slices containing rendered glyphs,
not the complete original font. Binary files live on the Lovable CDN; the
`.asset.json` files retain their app asset URLs. `manifest.json` records the
original v1.530 URL/SHA-256, original cmap ranges, exact subset points and hashes.

`google-coverage.json` preserves the Google WenKai TC range boundary used for
selection, with its source URL and original response SHA-256. Do not silently
refresh this boundary. Existing `Tutor Kai Variants`, vocabulary and TC faces
retain their priority. `src/styles.css` adds disjoint slices to the existing
`Tutor Kai Extras` family, before `Tutor Rare Han`, so every shared Hanzi surface
uses the same fallback without local overrides. Sans and print are unchanged.
This improves 𥐞 and newly added 蟝; unsupported points retain the existing fallback.

The unchanged [original OFL notice](../pinyin-character-coverage/OFL.txt) is
shared with the existing v1.530 subset. Internal names are changed to
`Tutor Kai Coverage`; exact source glyphs and copyright/licence records remain.
These are web-only font files, never stroke geometry or guessed character forms.

Build with `python3 scripts/build-wenkai-coverage.py --source-font <v1.530.ttf>
--output-dir /tmp/wenkai-build`. Upload its WOFF2 files using `lovable-assets`,
retain the pointers here, and install the generated disjoint faces in the shared
CSS block. Verify deterministic bytes/ranges using the same command with
`--check` (output goes to `/tmp`), and run `src/lib/wenkai-coverage.test.ts`.
Source fonts/WOFF2 use exact-byte hashes; JSON/CSS are read as UTF-8 with only
CRLF-to-LF handling, never glyph normalization. Rebuild when runtime data grows.
