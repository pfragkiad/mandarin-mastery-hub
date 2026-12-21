# Character examples for empty Pinyin sounds

The owner requested at least one exact character example for empty Sound detail
entries, including **齉 nàng**. The pre-import audit included every validated
secondary reading and every script; the remembered Secondary entries switch did
not affect selection. It found 23 empty toned entries and 200 neutral entries.

Twenty new Characters records and two exact-character reading supplements fill
22 toned entries. No reliable gáng character was established. The neutral entries
still need reviewed character-reading and sense/context bindings: splitting a word
does not attest a standalone character pronunciation. The later
[pronunciation audit](../../../reports/missing-pronunciation-corrections.md) records
11 empty neutral sounds with exact Unihan transcription candidates awaiting that
review. The sound inventory stays
unchanged. See [the full coverage report](../../../reports/pinyin-character-coverage.md).

| File | Purpose / consumer |
| --- | --- |
| `selection.json` | Frozen 20-glyph selection, exact target sounds, all 223 pre-import gaps, original 10,146-row prefix hash and inventory/recording checksums. Read by `scripts/import-pinyin-coverage-characters.py`. |
| `sources.json` | Exact Unicode 17 source lines and single-character CC-CEDICT entries, with archive/member hashes and line numbers. Reuses the preserved [character-reading dictionary](../character-readings/README.md) and Unicode archive metadata from the [571 batch](../character-expansion/README.md). |
| `reading-review.json` | Browser-checked Han Dian exact entries for 哈 hà and 嚷 rāng, short attributed excerpts, complete original tuples and AI-assisted English with compound/historical restrictions. A source excerpt review, not a full-page snapshot or independent linguistic certification. Checksum-bound by the [reading manifest](../character-readings/manifest.json). |
| `font-sources.json`, `serif-font-source.css`, `sans-font-source.css` | Original Google text-subset responses, exact font cmap checks, compiled/preserved source hashes and the pinned original WenKai source/license. Used by `scripts/import-pinyin-coverage-fonts.py`; runtime glyph ranges use the existing three font styles, with a tiny [local Kai subset](../../../public/fonts/pinyin-character-coverage/README.md). |
| `.gitattributes` | Preserves source JSON and compressed evidence bytes across Windows/Linux checkouts. |

Generate the character records with `python scripts/import-pinyin-coverage-characters.py
--write` / `--check`. They use the existing `catalog.characterAdditions` exact-row
adapter, with a separate `batches.pinyin-character-coverage` provenance binding.
The earlier frozen 571 batch remains independently reproducible and never removes
later additions. New script classifications follow exact source evidence only.

The source compiler retains distinct dictionary readings: for example, 犉 has
Unihan chún and CC-CEDICT rún; 龡 has Unihan chuī and CC-CEDICT chuì. A dictionary's
reading is never inferred from its variant target. Existing raw 哈 hā and 嚷 rǎng
rows remain unchanged. Their additional readings are in the normal
`character-readings/review.json` / `readingRevisions` pipeline. 哈's complete
previous decision is preserved in `supersedesHeadwordReview` and its previous
revision in `supersedesReadingRevision`; earlier hā/hǎ meanings remain unchanged.

Pronunciation reuses checksum-bound Sound chart audio-cmn recordings (Chen Wang;
CC BY-SA 3.0) for exact toned readings, recording their existing CDN pointers and
source/license in `catalog.audio`. No audio binaries are imported and no neutral
clip or neighbouring tone is substituted. Unicode definitions keep Unicode
License V3 attribution; CC-CEDICT gloss adaptations keep MDBG/community/Paul
Denisowski attribution under CC BY-SA 4.0. Han Dian remains separately attributed.

After import, run the reading importer and regenerate catalogue IDs, etymology,
source-variant routing, Finder missing coverage, translation-sense inventory,
spoken-frequency comparisons and missing/completeness audits. The new characters
have no supplied Hanzi Writer geometry; no IDS trees, stroke paths or radical
identities are invented. The shared lazy catalogue and source indexes remain in
use, without new startup requests.

```text
python scripts/import-pinyin-coverage-characters.py --check
python scripts/import-reading-meanings.py --check
python scripts/prepare-catalogue-reading-expansion.py --check
python scripts/import-pinyin-coverage-fonts.py --check
node scripts/audit-pinyin-character-coverage.mjs --check
```
