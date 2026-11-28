# HSK 3.0 Level 4 lessons

60 thematic lessons covering all 1,000 current official Level 4 entries (`1001–2000`).
JSON is loaded through `src/lib/lessons.ts`; placements live in
`../../curricula/HSK3_2025_LEVEL1.json`. The original source ZIP remains under
`importer/data/lessons`; `scripts/import-lessons-hsk4.py` validates and imports it.

All vocabulary references use current official `hsk_index` values (`1001–2000`
for introduced Level 4 entries, `1–1000` for reviewed Level 1–3 entries) and
preserve exact `primaryTopicId` and `primarySubtopicId` alignments from
`importer/hsk/hsk3_topics.json`. See the
[source import audit](../../../../../../reports/lessons-hsk4-import.json).
