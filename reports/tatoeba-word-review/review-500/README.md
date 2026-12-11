# 500 new Tatoeba word examples for review

## Current publication

The owner requested publication after checking the returned review. **445 Pass
rows are imported; 48 Minor_Review + 7 Needs_Fix remain held**. Chinese/English
are unchanged. Codex checked all passing counterparts and corrected one remaining
polyphone (`待` stay = `dāi`, not `dài`) plus one aspect-particle spacing.
[import.json](import.json) records accepted/held IDs, annotation corrections and
six unavailable token pairings (whole text/pinyin retained without guesses).
The app now has **1,079 Tatoeba examples**: 574 historical + 60 batch-002 + 445 here.

The baseline/pending metadata below is frozen preparation history, not live
publication status. Apply/check with `scripts/import-tatoeba-reviewed-500.py`
`--write` / `--check`, using the source-bound
[`application decisions`](../../../importer/data/tatoeba/word-review/review-500-application.json).

Returned AI review versions are now preserved under [reviews/](reviews/README.md).
The latest recorded dispositions cover all 500: **445 Pass, 48 Minor_Review,
7 Needs_Fix**. Original columns, exact bindings, hashes, counts and the 8-row
secondary delta were verified by `scripts/verify-tatoeba-review-chains.py`.
This verifies file integrity, not a new linguistic assessment or external
certification. Baseline CSV/TSV and blank
reviewer columns below are unchanged. Returned pinyin/rewrite proposals stay in
their versioned files.

This handoff contains **500 distinct new Chinese sentences for 500 exact word
records**. **258** target newly imported shared-SUBTLEX/
Chipola dictionary records; **242** target existing vocabulary. New dictionary
words have priority, as requested. The earlier 574 historical and 60 additional
Pass examples remain the app's separate 634-example Tatoeba selection.

| File | Purpose / consumer |
| --- | --- |
| [review.csv](review.csv) | Complete 500-row spreadsheet, UTF-8 BOM for Excel. |
| [review.tsv](review.tsv) | Same rows/columns in UTF-8 TSV for an editor or reviewer agent. |
| [parts/](parts/README.md) | Five consecutive 100-row TSVs with identical headers, reconstructing the full file exactly. |
| [summary.json](summary.json) | Selection policy, priority count, input/output SHA-256 and pending status. |
| [REVIEWER_PROMPT.txt](REVIEWER_PROMPT.txt) | Instructions for the next language/target/pinyin review. |

Each row retains exact example `id`, word `entry_id`, reference headword,
reading/glosses, original Chinese/direct-English text, sentence IDs, authors,
links and CC BY 2.0 FR licence. It excludes all source IDs from the earlier
851-row review and 100-row batch 002, duplicate Chinese text and sentences
already used elsewhere in runtime vocabulary. Each target occurs once in this
handoff. Raw source bytes and direct translation links are checked.

These are **candidates awaiting review**, not 500 Pass decisions. Preliminary
screening removed obvious boundary/reading/sense mismatches and records other
concerns in `ai_findings`. `ai_text_assessment` is `needs_review` throughout.
All `reviewer_*` fields are blank. Source register is unclassified here; actual
recorded spoken origin and audio are not verified. `sentence_pinyin` preserves
the original exported numbered transcription, not a fully reviewed display line.
No independent external certification is claimed or required by this workflow.

Review Chinese naturalness, English alignment, target boundaries/reading/sense,
spoken suitability and full sentence pinyin. Fill reviewer status/notes/proposals
without overwriting originals. Suggested statuses: Pass, Minor_Review, Needs_Fix,
Uncertain. A revised sentence stays a proposal; future publication can select
unchanged Pass pairs with Tatoeba reference attribution.

Selection inputs are frozen in
[`review-500-selection.json`](../../../importer/data/tatoeba/word-review/review-500-selection.json),
using screened candidates from pools 004 (prepared after the dictionary import)
and 003 (earlier existing-vocabulary reserve). Pool 004 may reuse unpublished
pool-003 source sentences for a different target; the final handoff deduplicates
source text/IDs and validates each new target binding. Unscreened, rejected and
reserve candidates are not counted as reviewed/selected.

Reproduce with `python scripts/export-tatoeba-review-500.py --write`; verify with
`--check`. `--prepare` freezes the initial selection and refuses to overwrite it.
Tests: `python scripts/export-tatoeba-review-500.test.py`. No runtime vocabulary
or frontend files are written by this exporter.
