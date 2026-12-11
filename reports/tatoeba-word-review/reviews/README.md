# Tatoeba vocabulary review chain

This directory stores versioned AI reviews of the 851 Tatoeba-sourced vocabulary examples (673 word records) exported in the parent [baseline handoff](../README.md). Each version freezes its `review.csv`, `review.tsv`, and `summary.json`, and links to its predecessor via `parentVersion` and `parentOutputsSha256` in [chain.json](chain.json). The preserved historical stage names use "independent" for separate AI passes; they do not establish independent external certification. The owner selected the 574 unchanged v2 Pass examples for import; the other 277 remain held offline.

| Version | Path | Parent | Scope & disposition summary |
| --- | --- | --- | --- |
| `v0-preliminary-ai` | [`../`](../README.md) | — | Codex preliminary AI text assessment (`555` `no_obvious_text_issue`, `227` `needs_review`, `69` `needs_correction`; full sentence pinyin not reviewed). |
| `v1-primary-review` | [`v1-primary-review/`](v1-primary-review/summary.json) | `v0-preliminary-ai` | Full 851-row independent review per [REVIEWER_PROMPT.txt](../REVIEWER_PROMPT.txt), including full sentence pinyin & polyphones (`588` `Pass`, `205` `Minor_Review`, `58` `Needs_Fix`). |
| `v2-secondary-review` | [`v2-secondary-review/`](v2-secondary-review/summary.json) | `v1-primary-review` | Three independent secondary audit passes across all 851 rows (263 flagged/proposed rows + 588 `Pass` rows), refining 19 rows recorded in [delta.json](v2-secondary-review/delta.json) (`574` `Pass`, `217` `Minor_Review`, `60` `Needs_Fix`; `41` sentence, `79` pinyin, and `75` translation proposals). |

## Continuing the chain (`v3-...`)

1. Start from the latest version's `review.tsv` (or `review.csv`) in [chain.json](chain.json) and record its SHA-256 checksums as `parentOutputsSha256`.
2. Preserve all original columns (`id`, `entry_id`, `reference_*`, `sentence`, `sentence_pinyin`, `translation`, Tatoeba IDs/URLs/authors/license, `binding_sha256`, and `ai_*`).
3. Write the new review into `reviews/v3-<label>/` with `review.csv` (UTF-8 with BOM), `review.tsv` (UTF-8), `summary.json`, and an optional `delta.json` listing changes from `parentVersion`.
4. Append the new version entry to [chain.json](chain.json) and update `latestVersion`.
5. Keep the parent `v0` baseline files untouched so `python scripts/export-tatoeba-word-review.py --check` and `python scripts/export-tatoeba-word-review.test.py` continue to pass.
