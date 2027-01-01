# HSK 3.0 Level 3 lessons

Thirty-one word banks additionally use the separate
[source-bound runtime 3.4.1 example handoff](../../../../../../importer/data/lessons/example-reconciliation/README.md),
preserving all teaching/progress identities and source ZIP bytes. Reapply
`scripts/reconcile-lesson-examples.py --write` after base imports and Vocabulary
overlays, before lesson metadata generation and public sync.

35 topic lessons covering all 500 current official Level 3 entries. JSON is
loaded through `src/lib/lessons.ts`; placements live in
`../../curricula/HSK3_2025_LEVEL1.json`. The original source ZIP remains under
`importer/data/lessons`; `scripts/import-lessons-hsk3.py` validates/imports it.

All reviewed lower-level references and HTML/Markdown labels are normalized to
current official IDs before export. Word, lesson, question and progress UUIDs
remain exact. See the [reference audit](../../../../../../reports/hsk-current-app-references.md)
and the [source import audit](../../../../../../reports/lessons-hsk3-import.json).
