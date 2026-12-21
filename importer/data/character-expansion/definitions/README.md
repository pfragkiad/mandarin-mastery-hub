# Alternative dictionary evidence for the 571-character import

This directory preserves source pages and exact excerpts for the imported
characters without Unihan/CC-CEDICT English. Existing source rows and readings
remain intact. English is an attributed AI-assisted adaptation of dictionary
definitions, not an unchanged upstream English translation or independent
linguistic certification. Pronunciation disagreements and compound/variant scope
must remain explicit; non-Mandarin senses never become Mandarin readings.

| File | Purpose / consumer |
| --- | --- |
| `*.html.gz` | Original dictionary response bytes, deterministically compressed; evidence only, not runtime page imports. |
| `manifest.json` | Exact source URLs, capture date, raw/compressed checksums and byte sizes. |
| `review.json` | Exact imported tuples, selected source excerpts, scoped English adaptations and pronunciation evidence. Mirrors the 46 expansion entries in the shared missing-definition review. |

`scripts/import-missing-character-definitions.py` validates these bindings through
the shared missing-definition review, then exposes them as `definitionSupplements`.
The character importer continues to preserve its original empty-English tuples.
No historical text, geometry, form identities or source pronunciations may be
invented from a dictionary gloss. See [the import guide](../README.md).

Pronunciation differences are documented explicitly: 哬 keeps Unihan/Shidian hé
beside Han Dian's hè; 婌 keeps MOE/Unihan shú beside Han Dian shū; 萳 nán covers
the grass-name sense rather than nǎn's long/weak-grass sense; 蛃 bǐng uses Han
Dian's detailed campodeid entry, separately from its bīng/silverfish basic entry.
Non-Mandarin Nôm/Zhuang additions are excluded. The MOE source is a clearly
labelled browser-checked JSON excerpt because its full response failed urllib's
certificate validation; no full raw response is claimed for that excerpt.
