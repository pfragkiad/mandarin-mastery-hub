# Lexical sources for missing Wiktionary character entries

Exact candidates from [the missing-entry audit](wiktionary-missing-characters.md). These are source-field availability checks, not imported or linguistically reviewed entries.

[Pinyin and English together in a source entry](wiktionary-gap-lexical-sources-available.csv) · [Remaining and partial cases](wiktionary-gap-lexical-sources-remaining.csv)

| Scope | Total | Both in source entry | Across separate sources only | Pinyin only | English only | Neither |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| All absent forms | 3239 | 2311 | 4 | 434 | 65 | 425 |
| Own selected glyph-origin headwords | 2316 | 1868 | 2 | 250 | 44 | 152 |
| References without a selected headword | 923 | 443 | 2 | 184 | 21 | 273 |
| Retained in existing character notes | 863 | 498 | 0 | 120 | 17 | 228 |

## Source coverage

| Source | Forms with both fields |
| --- | ---: |
| CC-CEDICT | 1,043 |
| Wiktionary | 1,449 |
| Unihan | 1,596 |

Counts overlap; a form is counted once in each scope total. The retained-notes row overlaps both headword/reference rows.

Wiktionary lexical coverage uses all exact Chinese headword rows in the frozen subset, including rows held out of glyph-origin selection. A lexical sound/gloss does not qualify that row as an etymology. POS, tags, original senses, origin-selection status and source locators remain in the CSV. Only explicitly Mandarin/Pinyin-tagged sounds qualify.

Unihan reads kMandarin and alternative Mandarin dictionary fields kHanyuPinyin, kHanyuPinlu, kXHC1983 and kTGHZ2013, plus kDefinition. Dictionary-location prefixes remain raw; they are not pinyin. Each selected field retains its exact member line. kDefinition is a character-level gloss, not a reading-to-sense mapping.

CC-CEDICT preserves each exact traditional/simplified tuple, reading and gloss. Wiktionary preserves separate source rows and sense tags. Component/variant descriptions, dialect labels, multisyllabic readings and multiple senses still require review. No readings are reordered; Taiwan/script priority must be applied during a separately reviewed import. Missing fields mean unavailable in these snapshots, not absent everywhere.

The four split-source cases have pinyin and English available separately; their fields must not be treated as a verified reading/meaning pair. Neither etymology prose nor another glyph supplies lexical information. No catalogue, index, audio, geometry or frontend data changes are made.

## Provenance and reproduction

- Candidate audit SHA-256: `c31ed7b37088774c9859132d89a1f0f8ecd09c48184d46f30b46cc1d240e5ad2`.
- Wiktionary manifest SHA-256: `a1259c99afc9053fab23586e3917e45ad26c0e4de8bdc9f1c538456f7c136347`; subset: `f7c0078ca4622e6b82d748f8e60fa4870217534ea6faa44be4c520ffc1d57e0e`. Its source attribution/license notices remain in the [source guide](../importer/data/glyph-notes/README.md) and candidate JSON dataset metadata.
- CC-CEDICT archive SHA-256: `dbb9d79208dec5149c73834c10ec7cb21cf3cd96d7f8b2a7b53d701a3bdcece8`. MDBG and community contributors; based on CEDICT by Paul Denisowski; CC BY-SA 4.0. [Source](https://www.mdbg.net/chinese/dictionary?page=cedict).
- [Unicode 17 Unihan archive](https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip) SHA-256: `f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e`; `Unihan_Readings.txt`: `575e69c9ad85a4737a889a4f94cbd987042a90a1a6cc16dd3f4ed995c715b17c`. [Unicode License V3](https://www.unicode.org/license.txt).

First check `python scripts/audit-wiktionary-character-gaps.py --check`. Then run `python scripts/audit-wiktionary-gap-lexical-sources.py --write` or `--check`. The original Unihan archive is an ignored local input at `importer/data/stroke-names/component-review/raw/Unihan-17.0.0.zip`; `--unihan-archive PATH` accepts another local copy of exactly the pinned bytes. No network access or live dictionary lookup is used.
