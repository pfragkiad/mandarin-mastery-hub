# Review-500 versioned review chain

This directory stores versioned independent reviews of the 500 Tatoeba vocabulary-example candidates in the parent [review-500 handoff](../README.md). Each version freezes `review.csv`, `review.tsv`, and `summary.json`, and links to its predecessor via `parentVersion` and `parentOutputsSha256` in [chain.json](chain.json).

| Version | Path | Parent | Summary |
| --- | --- | --- | --- |
| `v0-candidates` | [`../`](../README.md) | — | 500 unreviewed candidates (`ai_text_assessment=needs_review` throughout; raw numbered `sentence_pinyin`). |
| `v1-primary-review` | [`v1-primary-review/`](v1-primary-review/summary.json) | `v0-candidates` | Full 500-row independent review per [REVIEWER_PROMPT.txt](../REVIEWER_PROMPT.txt) (`445` `Pass`, `48` `Minor_Review`, `7` `Needs_Fix`). |
| `v2-secondary-review` | [`v2-secondary-review/`](v2-secondary-review/summary.json) | `v1-primary-review` | Three independent secondary audit passes across all 500 rows, refining 8 rows in [delta.json](v2-secondary-review/delta.json) (`445` `Pass`, `48` `Minor_Review`, `7` `Needs_Fix`; `23` sentence, `484` display-pinyin, and `34` translation proposals). |

## Continuing the chain (`v3-...`)

1. Start from the latest version's `review.tsv` (or `review.csv`) in [chain.json](chain.json) and record its SHA-256 checksums as `parentOutputsSha256`.
2. Preserve all original and `ai_*` columns, `id`, `entry_id`, `binding_sha256`, and Tatoeba attribution.
3. Write the next version under `reviews/v3-<label>/` and append it to [chain.json](chain.json).
4. Keep the parent `v0` baseline files untouched so `python scripts/export-tatoeba-review-500.py --check` and `python scripts/export-tatoeba-review-500.test.py` continue to pass.
