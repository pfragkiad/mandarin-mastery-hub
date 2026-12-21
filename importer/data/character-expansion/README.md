# Missing app characters: frozen 571-record import

The owner requested the union of 322 direct-use character gaps and 263 exact
corpus-character gaps, with 14 overlapping forms: **571** exact code points.
This selection does not include unrelated CC-CEDICT headwords or 齉.

齉 is now imported by the separate [Pinyin coverage batch](../pinyin-character-coverage/README.md).
The original 571 selection and checksums remain unchanged; this importer validates
its own prefix and preserves exact tuple-bound later additions and their metadata.

| File | Purpose / consumer |
| --- | --- |
| `selection.json` | Frozen glyphs, selection reasons, pre-import catalogue and audit checksums. Read by `scripts/import-missing-app-characters.py`. |
| `sources.json` | Exact selected Unicode 17 source lines and CC-CEDICT entries, bound to original archive/member checksums. The existing original archives remain in their source directories. |
| `.gitattributes` | Preserves checksum-bound JSON and compressed source bytes across checkouts. |
| [definitions/](definitions/README.md) | Alternative dictionary evidence, exact English adaptations and preserved pronunciation disagreements for 46 source blanks. |

Generate/check with `python scripts/import-missing-app-characters.py --write` /
`--check`. The importer appends only selected exact records, preserving existing
rows/order, source trees, audio, editorial reviews and corpus measurements.
Original Unihan English remains the base definition when available; exact
CC-CEDICT headword glosses supply reading-specific definitions and fill absent
English. The 46 raw definition blanks stay empty, with independent dictionary
supplements from [the alternative-source review](definitions/README.md). Numeric readings are converted through
the existing source pinyin adapter, never inferred from another glyph or word.

Source snapshots: Unicode Unihan 17.0.0 (Unicode License V3), and MDBG CC-CEDICT,
2026-11-24, by MDBG/community contributors based on CEDICT by Paul Denisowski
([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). The extracted
lines preserve source strings and locators, not new linguistic approvals.

Runtime addition metadata lives in `public/data/catalog.json` under
`characterAdditions`, with complete tuple guards, exact reading glosses,
dictionary radical alternatives and attribution. Raw row script metadata comes
from recorded curated membership, Unihan variant properties and exact dictionary
columns; unsupported/ambiguous classifications remain unset. These additions
grant no radical-family form keys, structural relationships or stroke outlines.

After import, rebuild `catalog_ids.json`, etymology and source-variant routing,
finder missing coverage and other affected generated indexes. See the
[runtime catalogue contract](../../../public/data/catalog.md) and
[original usage audit](../../../reports/missing-character-usage.md).
