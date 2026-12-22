# Missing library forms in Wiktionary glyph origins

The selected Wiktionary handoff has **7,985** exact headwords. **5,665** already have Characters entries; **2,320** do not.

Of those, **4** already exist elsewhere in the library. **2,316** exact headword forms are absent from every section entry. These are candidates, not an approved character import.

| Already available elsewhere | Exact destination |
| --- | --- |
| 歯 | Components:歯 |
| 钅 | Components:钅 |
| 𦥑 | Components:𦥑 |
| 𨸏 | Components:𨸏 |

## Source availability and novelty

- **792** missing headwords have exact CC-CEDICT entries.
- **1,794** have CC-CEDICT tuples or explicit Wiktionary Mandarin/Pinyin-tagged sound fields; **1,436** have recorded Wiktionary glosses. These still need source/sense/script review before import.
- **1,525** were outside the earlier CC-CEDICT-only gap list.
- **1,568** also lack an exact headword in the existing Howell/Shuowen shards.

## Characters mentioned in the new notes

The full imported notes for characters already in the library reference **890** forms absent from all section entries, including **854** with exact one-character link targets or exact glyph-template arguments. Prose and template evidence do not establish lexical identity or historical correctness.

After the current frontend's passage deduplication and display omission, **863** missing forms remain in the displayed text for existing Characters. This uses the shared renderer helpers and stays separate from the broader raw-source reference counts.

Across all selected notes, **923** missing referenced forms have no selected Wiktionary headword of their own. The union of absent headwords and absent referenced forms is **3,239**. These overlap the headword list and must not be added as separate counts.

The **793** held-only headwords without Characters entries are separate diagnostics, not glyph-origin-approved candidates.

## Examples referenced by notes for existing Characters

These are source reference-field counts, not corpus frequency or confirmed component identities. Review the correct library kind as well as lexical readings before import.

| Glyph | Code point | Explicit reference fields | Recorded pinyin evidence |
| --- | --- | ---: | --- |
| 㫃 | U+3AC3 | 47 | yǎn (yan³) / yǎn |
| 〇 | U+3007 | 27 | ling2 |
| 𧶠 | U+27DA0 | 24 | yù (yu⁴) / yù |
| 皀 | U+7680 | 21 | bi1 |
| 𠂤 | U+200A4 | 21 |  |
| 𢦏 | U+2298F | 21 | zāi (zai¹) / zāi |
| 丮 | U+4E2E | 18 | ji3 |
| 𡈼 | U+2123C | 17 | tǐng (ting³) / tǐng |
| 㚔 | U+3694 | 12 | niè (nie⁴) / niè |
| 𥁕 | U+25055 | 11 | wēn (wen¹) / wēn |
| 㕣 | U+3563 | 10 | yǎn (yan³) / yǎn |
| 䖒 | U+4592 | 10 | xī (xi¹) / xī |
| 幵 | U+5E75 | 10 | qian1 |
| 豭 | U+8C6D | 10 | jia1 |
| 辡 | U+8FA1 | 10 |  |
| 𢑓 | U+22453 | 10 | xiá (xia²) / xiá |
| 𦣞 | U+268DE | 9 |  |
| 㗊 | U+35CA | 8 | jí (ji²) / jí |
| 毐 | U+6BD0 | 8 | Ai3 |
| 茻 | U+833B | 8 | mang3 |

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
