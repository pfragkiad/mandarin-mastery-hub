# Conversational Mandarin lessons

17 beginner dialogue lessons based on the owner-supplied Other Lessons v3.6.0
coverage v1.1.5 editorial release, including phone invitations and newspaper shopping.
Their study banks now include **all 817 entries** from the final 2026-12-07 JSONs:
207 vocabulary entries and 610 expressions, assigned once each to these topics.
Each `CONVERSATIONAL_LESSON_*` directory holds canonical JSON
(`mandarin-general-lesson/3.4.0`), HTML, Markdown and `report.md`.

| File | Purpose | Consumer / generator |
| --- | --- | --- |
| `CONVERSATIONAL_LESSON_*/` | Canonical lesson and companions, with final study vocabulary/expression banks and editorial provenance. | `src/lib/lessons.ts` loads summaries and lazy lesson content; `scripts/import-conversational-final.py` updates the study banks and reports. Companions are not runtime inputs. |
| `TOPIC_LESSON_INDEX.json`, `BROWSE_BY_TOPIC.html` | Supplied topic index and offline browser. | Authoring reference; not loaded by the app. |
| `QUALITY_REPORT.json`, `COVERAGE_REPORT.md`, `COVERAGE_AUDIT.json`, `GRAMMAR_DEDUP_AUDIT.json`, `LINGUISTIC_REVIEW_v1.1.4.md` | Historical supplied coverage, grammar and linguistic assessments, with review limitations; not current final-study coverage. | Authoring reference; not loaded. |
| `CONVERSATIONAL_EXPRESSION_REVIEW.txt`, `SOURCE_COVERAGE_CROSSWALK.txt` | Supplied 441-expression inventory and 296-source-item crosswalk; permanent CMX IDs retained. | Offline references; not loaded. |
| `EXPRESSION_USAGE_NOTES.tsv`, `SOURCE_EXPRESSION_RESTORATION_v1.1.5.md` | Historical five CMX-bound usage notes and source restoration audit. | Offline references; current study-bank notes come from the final JSONs. |
| `REGIONAL_EXPRESSION_MARKERS.json` | 49 supplied expression-specific regional markers. | Offline reference; not currently used by the app. |
| `COLLECTION_README.md`, `PACKAGE_README.md` | Exact supplied collection and outer-package notes. | Authoring reference; not loaded. |

Import/audit with `python scripts/import-conversational-final.py [--write|--check]`
from the repository root. This validates checksum-bound final sources, exactly-once
inclusion, Core, exact catalogue references and unchanged progress checkpoints.
Then regenerate lesson summaries and sync public data as documented in the source
guide. The original package importer
`scripts/import-lessons-v3.6.1.py` predates the final-study update; rerun the
final-study importer after any original-package import.

Source vocabulary is a separate `study-vocabulary` review-set block, shown as
**Vocabulary** even when an entry has no matching Vocabulary library record.
`key-expressions` contains all final expressions. Both preserve supplied pinyin,
meaning and stable `Lxx-Eyyy` IDs without merging repeated headwords. Authored
dialogues, grammar, practice, existing checkpoint IDs and course order stay intact.
The [current entry audit](../../../../../reports/conversational-final-import.json)
and [missing-library report](../../../../../reports/conversational-final-vocabulary.md)
supersede historical study-bank coverage counts.

Course placement lives in [the curriculum](../curricula/CONVERSATIONAL_MANDARIN.json).
The [source guide](../../../../../importer/data/lessons/README.md) records current
packages and checksums; the [import audit](../../../../../reports/lessons-3.6.1-import.json)
records validation. The [original transcript/extraction inputs](../../../../../importer/data/lessons/conversational-mandarin/README.md)
remain separate provenance, without implying that editorial teaching dialogues
are verbatim transcripts. The supplied audit does not claim native-speaker certification.

The importer accepts the two supplied appended course units and optional extended
checkpoints while preserving existing lesson, question, checkpoint and placement
identities. Collection sidecars retain their source bytes and are never bundled
into lesson pages.

Core v3.4.0 adds optional `expression_id`, `usage_label` and `usage_note` on
`review_set.items[]`. Current study entries retain the final source IDs and all 11
supplied usage/timing notes in these fields. The historical five CMX notes remain
in the original handoff. The
exact supplied note TSV and restoration report are offline references; canonical
JSON supplies learner-facing notes. Notes are explanatory text, never pronunciation input. The included
v1.1.4 linguistic audit is explicitly marked historical and superseded for the
five restored forms.

The current package supplies 43 three-line grammar patterns. The additional
`pattern_pseudo_translation` line is display-only. See the supplied
[frontend migration report](../../../../../reports/Frontend_Migration_Report_Core_v3.6.0.md).
