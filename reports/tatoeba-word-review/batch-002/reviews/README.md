# Batch-002 versioned review chain

This directory stores versioned independent reviews of the 100 Tatoeba vocabulary examples in the parent [batch-002 handoff](../README.md). Each version freezes `review.csv`, `review.tsv`, and `summary.json`, and links to its predecessor via `parentVersion` and `parentOutputsSha256` in [chain.json](chain.json).

| Version | Path | Parent | Summary |
| --- | --- | --- | --- |
| `v0-preliminary-ai` | [`../`](../README.md) | — | Codex AI assessment (`60` `Pass`, `28` `Minor_Review`, `12` `Needs_Fix`; raw numbered `sentence_pinyin`). |
| `v1-primary-review` | [`v1-primary-review/`](v1-primary-review/summary.json) | `v0-preliminary-ai` | Full 100-row independent review (`60` `Pass`, `27` `Minor_Review`, `13` `Needs_Fix`). |
| `v2-secondary-review` | [`v2-secondary-review/`](v2-secondary-review/summary.json) | `v1-primary-review` | Independent secondary audit across all 100 rows, refining 2 rows in [delta.json](v2-secondary-review/delta.json) (`60` `Pass`, `28` `Minor_Review`, `12` `Needs_Fix`; `8` sentence, `72` display-pinyin, and `16` translation proposals). |

## Continuing the chain (`v3-...`)

1. Start from the latest version's `review.tsv` (or `review.csv`) in [chain.json](chain.json) and record its SHA-256 checksums as `parentOutputsSha256`.
2. Preserve all original and `ai_*` columns, `id`, `entry_id`, `binding_sha256`, and Tatoeba attribution.
3. Write the next version under `reviews/v3-<label>/` and append it to [chain.json](chain.json).
4. Keep the parent `v0` baseline files untouched so `python scripts/import-tatoeba-word-examples.py --check` continues to pass.
