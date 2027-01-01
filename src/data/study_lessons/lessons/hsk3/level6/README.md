# HSK 3.0 Level 6 lessons

102 topic lessons cover all 1,800 recorded Level 6 entries (`3601–5400`).
`src/lib/lessons.ts` loads full JSON lazily using the public mirror; Vitest reads
these source-side JSON documents. Course placements live in the shared
[curriculum](../../curricula/HSK3_2025_LEVEL1.json).

| Files | Purpose / producer |
| --- | --- |
| `TOPIC_LESSON_*/*.json` | Actual runtime lessons, from the pinned [source package](../../../../../../importer/data/lessons/README.md) plus the separately [source-bound example pass](../../../../../../importer/data/lessons/example-reconciliation/README.md). Local runtime 3.4.1 allows empty/additional selected Pass lists, retaining individual attribution; teaching templates remain 3.4.0. |
| `TOPIC_LESSON_*/*.html`, `*.md`, `report.md` | Preserved source companions and editorial reports; not loaded by the app. |
| `PACKAGE_README.md` | Original outer-package documentation. |

`scripts/import-lessons-hsk6.py` validates/imports the original package. After base
imports and Vocabulary overlays, run `scripts/reconcile-lesson-examples.py --write`,
then `scripts/generate-lesson-summaries.py` and `scripts/sync-public-data.py`.
The reconciliation verifies exact original/current word contexts and review chains;
its `--check` rejects unapplied or changed tuples. Held rows/rewrites remain offline;
empty lists do not acquire guessed replacements. Source ZIPs and Core schemas
retain their original bytes/checksums. Repository-text fingerprints canonicalize
UTF-8 CRLF to LF only; tests cover both checkout styles.
