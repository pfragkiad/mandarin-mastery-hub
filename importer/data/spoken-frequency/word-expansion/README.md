# Shared-corpus vocabulary expansion

`plan.json` freezes the owner's selection of missing written forms ranked
**at most 10,000 in both SUBTLEX and Chipola**. The pre-import audit found 38,068
shared forms, 27,515 missing app forms and 21,800 missing forms with exact
CC-CEDICT simplified-headword matches. The selected 1,176 forms produce **1,412
dictionary records**, preserving separate traditional/simplified/numbered-reading
tuples rather than merging their senses or inventing a dominant pronunciation.

| File | Purpose / consumer |
| --- | --- |
| `plan.json` | Exact corpus rows, dictionary lines/glosses/readings/script pairs, source hashes, original entry-ID order and agreed cutoff. Read by `scripts/import-shared-spoken-words.py`. |
| `.gitattributes` | Preserves exact plan bytes for audit checksums. |

The dictionary is the already supplied checksum-bound
[`cedict_1_0_ts_utf-8_mdbg.txt.gz`](../../character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz).
CC-CEDICT/MDBG contributor attribution and CC BY-SA 4.0 licence remain on each
record's `studyMetadata.meaningSource`, including its exact source entry and
numbered reading. No dictionary bytes are rewritten. The frequency sources are
preserved under [the parent guide](../README.md); they select forms, not meanings.

Run `python scripts/import-shared-spoken-words.py --prepare --cutoff 10000` once
to freeze a plan and [missing-form queue](../../../../reports/spoken-frequency/missing-words.csv).
It refuses to overwrite a plan. `--write` imports or replays it; `--check` verifies
lexical records and [the audit](../../../../reports/spoken-frequency/word-expansion.json).
Tests: `python scripts/import-shared-spoken-words.test.py`.

The importer appends draft `entryKind: word` records with null HSK, POS, category,
audio and no examples. It preserves all existing records and their order; replay
also preserves later example/audio enrichment. Dictionary pinyin only changes
from numbered to tone-mark notation with source syllable boundaries retained;
no contextual sandhi or reading is guessed. Eleven recorded transcriptions cannot
be paired by the shared syllable adapter (including suffix-r and yo): their token
arrays stay empty instead of borrowing readings. Their exact dictionary pinyin
is still retained. There is no newly attached recording.

Corpus ranks remain **form-wide across readings and senses**. Separate dictionary
entries may share the same form rank; it is not evidence that each meaning has
that rank. Selection order uses the worse of the two source ranks, then their sum,
only to prioritize the queue; this is not a third frequency measurement.

After import, regenerate word-frequency/coverage reports, variant-gloss sidecar,
vocabulary summary/search, lesson summaries and public mirrors. Then prepare
Tatoeba examples for the new records first. The current
[500-example handoff](../../../../reports/tatoeba-word-review/review-500/README.md)
retains the original review history. Its 445 application-checked Pass rows are
now imported, with 55 held; dictionary identities and null HSK/POS stay unchanged.
