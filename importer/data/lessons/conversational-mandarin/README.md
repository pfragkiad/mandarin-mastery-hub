# Conversational Mandarin — source material

Editorial inputs behind the 17 Conversational Mandarin lessons in
[src/data/study_lessons/lessons/conversational/](../../../../src/data/study_lessons/lessons/conversational/README.md).
They are kept unmodified for traceability and audit; the app never imports them.

| File | Purpose |
| --- | --- |
| `source_transcripts/` | The 16 user-provided audio transcripts (CD1 Lesson 1 – CD8 Lesson 16), unmodified. Lesson reports cite their track/time/line anchors. |
| `EXTRACTION_REVIEW_INDEX.json` | Historical 880-row extraction/review inventory. Its curation statuses describe the older teaching release, not inclusion in the current final study banks. |
| [`final_json/`](final_json/README.md) | Exact final study edition: 16 lesson JSONs and their supplied summary, finalized 2026-12-07. All 817 entries appear in the course. |
| `final-study-topics.json` | SHA-256 hashes of all 17 supplied final JSONs and explicit source-entry-ID assignments to the existing 17 topic lesson IDs. Editorial topic placement only; no inferred lexical/HSK identity. |

Consumers: none at runtime; read by editors when reviewing or regenerating the lessons.

Run `python scripts/import-conversational-final.py` to audit, `--write` to update,
or `--check` to verify current output. The importer validates all counts, hashes,
unique source IDs, complete topic assignments, Core schemas and exact catalogue
references before writing. It replaces the existing expression banks and adds
separate vocabulary banks, preserving source category, order, duplicate headwords,
split-passage IDs and all supplied text/notes. Unmatched library words are never
filtered out. Authored dialogues, patterns, quizzes, course placements and progress
checkpoints remain unchanged; HTML/Markdown review banks and editorial reports are
updated alongside JSON.

After updating, run `python scripts/generate-lesson-summaries.py`,
`python scripts/sync-public-data.py`. The older
`import-lessons-v3.6.1.py --write` restores the original editorial handoff, so rerun
this final-study importer and these generators after using it.

The [complete JSON audit](../../../../reports/conversational-final-import.json)
records every source tuple, timestamp/precision, note, target lesson and exact-form
Vocabulary word ID. The [vocabulary coverage report](../../../../reports/conversational-final-vocabulary.md)
lists all source vocabulary entries without exact library words. Spelling matches
are inventory evidence only, not reading/sense equivalence or audio authorization.
No Vocabulary records, HSK identities, recordings or catalogue meanings are changed.
