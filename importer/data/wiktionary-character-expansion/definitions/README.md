# Dictionary evidence and notes for Wiktionary-expansion uncertain placeholders

This directory preserves source-verified dictionary excerpts and fallback notes for
the **25** `wiktionary-character-expansion` Characters rows whose imported English
field contained Wiktionary's `{{rfdef}}` placeholder (`"The meaning of this term
is uncertain."` or `"The meaning of this term is uncertain. Possibilities include"`):

- **21** entries had only that placeholder as their entire imported English field
  (`𠌕`, `𠔻`, `𠨕`, `𡅘`, `𡙒`, `𡦪`, `𡷈`, `𡿭`, `𣡕`, `𣡽`, `𣡾`, `𤆁`, `𤔙`, `𤕇`, `𥃣`, `𥥱`, `𥷹`, `𧜉`, `𨏿`, `𨷾`, `𪟧`).
- **4** entries had the placeholder mixed alongside real Wiktionary glosses
  (`𢦞`, `𧂈`, `𨥙`, `𨰻`).

## Resolution policy

- Original tuples in `public/data/characters.json` and `characterAdditions` remain
  untouched so frozen batch checksums stay valid.
- `scripts/import-missing-character-definitions.py` validates this review against
  exact source excerpts and compiles all 25 records into `definitionSupplements` inside
  `public/data/catalog.json`.
- **4 entries with attested definitions** (`𡅘`, `𡷈`, `𡿭`, `𨏿`) receive English
  definitions adapted from Han Dian (`zdic.net`, citing *Kangxi Dictionary*,
  *Pianhai*, *Zihui*, *Zihuibu*) and Taiwan MOE *Dictionary of Variant Characters*
  (`C03024` for `𡿭`, binding both `kūn` and `shuǐ`).
- **4 partial entries** (`𢦞`, `𧂈`, `𨥙`, `𨰻`) retain their real Wiktionary glosses
  with the placeholder text removed and dictionary cross-references noted.
- **17 genuinely unattested entries** (`义未详` / `義闕` in classical dictionaries,
  including `𡙒` for its recorded `tiān` reading and `𧜉`) set `unattested: true` and
  provide an explanatory note instead of a fabricated translation.

| File | Purpose |
| --- | --- |
| `sources/*.json` | Exact short excerpts from Han Dian / Taiwan MOE / pinned Wiktionary records with URLs and acquisition notes. |
| `manifest.json` | Checksums, URLs, and capture dates for `sources/*.json`. |
| `review.json` | Exact `recordedRow` bindings, `meaning` / note text, optional `unattested` and `readings` fields, and `evidence` excerpts. |
