# Missing library forms in Wiktionary glyph origins

The selected Wiktionary handoff has **7,985** exact headwords. **7,533** already have Characters entries; **452** do not.

Of those, **4** already exist elsewhere in the library. **448** exact headword forms are absent from every section entry. These are candidates, not an approved character import.

| Already available elsewhere | Exact destination |
| --- | --- |
| 歯 | Components:歯 |
| 钅 | Components:钅 |
| 𦥑 | Components:𦥑 |
| 𨸏 | Components:𨸏 |

## Source availability and novelty

- **0** missing headwords have exact CC-CEDICT entries.
- **107** have CC-CEDICT tuples or explicit Wiktionary Mandarin/Pinyin-tagged sound fields; **35** have recorded Wiktionary glosses. These still need source/sense/script review before import.
- **448** were outside the earlier CC-CEDICT-only gap list.
- **397** also lack an exact headword in the existing Howell/Shuowen shards.

## Characters mentioned in the new notes

The full imported notes for characters already in the library reference **404** forms absent from all section entries, including **384** with exact one-character link targets or exact glyph-template arguments. Prose and template evidence do not establish lexical identity or historical correctness.

After the current frontend's passage deduplication and display omission, **398** missing forms remain in the displayed text for existing Characters. This uses the shared renderer helpers and stays separate from the broader raw-source reference counts.

Across all selected notes, **480** missing referenced forms have no selected Wiktionary headword of their own. The union of absent headwords and absent referenced forms is **928**. These overlap the headword list and must not be added as separate counts.

The **721** held-only headwords without Characters entries are separate diagnostics, not glyph-origin-approved candidates.

## Examples referenced by notes for existing Characters

These are source reference-field counts, not corpus frequency or confirmed component identities. Review the correct library kind as well as lexical readings before import.

| Glyph | Code point | Explicit reference fields | Recorded pinyin evidence |
| --- | --- | ---: | --- |
| 𦣞 | U+268DE | 13 |  |
| 𠯸 | U+20BF8 | 3 |  |
| 𧧧 | U+279E7 | 3 |  |
| 𨳍 | U+28CCD | 3 |  |
| 寉 | U+5BC9 | 2 | què / hè (que⁴, he⁴) |
| 彣 | U+5F63 | 2 | wén (wen²) / wén |
| 𠨎 | U+20A0E | 2 | zhuàn (zhuan⁴) / zhuàn |
| 𤰈 | U+24C08 | 2 | bèi (bei⁴) / bèi |
| 𤳳 | U+24CF3 | 2 |  |
| 𦝠 | U+26760 | 2 | luó (luo²) / luó |
| 𫲸 | U+2BCB8 | 2 |  |
| 𬡤 | U+2C864 | 2 |  |
| 㘯 | U+362F | 1 |  |
| 賖 | U+8CD6 | 1 |  |
| 𢻃 | U+22EC3 | 1 |  |
| 𤤻 | U+2493B | 1 |  |
| 𦋻 | U+262FB | 1 |  |
| 𦤇 | U+26907 | 1 |  |
| 𧙻 | U+2767B | 1 |  |
| 𧶟 | U+27D9F | 1 |  |

Frequency matches among the missing headwords: written: 0, subtlex: 0, chipola: 0. Unavailable source measurements remain null; this is not an inferred zero frequency.

## Reproduction and limits

The [CSV](wiktionary-missing-characters.csv) and [JSON](wiktionary-missing-characters.json) contain every candidate, exact source locators, source fields and separate written/subtitle/podcast measurements. Missing ranks stay null; no corpus or script forms are combined.

The selected source contains rare, historical and regional forms, plus forms discussed as variants. A Chinese Wiktionary section or glyph-origin template alone does not establish modern Mandarin usage, a script classification, a lexical reading or the correct library kind. The numeral 〇 is retained; newer ideographs remain present even when Python cannot name them.

Wiktionary is integrated as an independent Etymology source. Source glyph origins remain attributed/unreviewed, and Make Me a Hanzi mnemonics remain a separate Facts source. The raw source is preserved even where display filters omit context. No catalogue or UI was changed by this audit.

English Wiktionary contributors via Kaikki/Wiktextract: CC BY-SA 4.0, with full notices in the JSON dataset metadata. CC-CEDICT: MDBG/community contributors, based on CEDICT by Paul Denisowski, CC BY-SA 4.0. See the [source guide](../importer/data/glyph-notes/README.md).

```text
node scripts/export-catalog-ids.mjs --check
python scripts/import-glyph-notes.py --check
python scripts/audit-wiktionary-character-gaps.py --write
python scripts/audit-wiktionary-character-gaps.py --check
```
