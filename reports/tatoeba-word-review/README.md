# Tatoeba vocabulary review handoff

This frozen baseline handoff contains **851 examples for 673 word records**, the
Tatoeba-sourced vocabulary examples before Pass-only publication. It does not cover the separate character
example sidecar or examples from other sources. Original wording, readings,
translations, app IDs and Tatoeba attribution are preserved.

Codex read every exported sentence with its word context and added a preliminary
AI assessment: **555** `no_obvious_text_issue`, **227** `needs_review` and **69**
`needs_correction`. These are provisional findings, not native-speaker review,
approval, a complete pinyin check or certification of factual claims. No runtime
data was changed by the preliminary exporter. Later publication is described below.

## Current publication

The owner selected **574 unchanged Pass rows** from the [v2 AI review](reviews/README.md).
The remaining **277** are held offline without applying their proposed rewrites.
There is no independent external certification requirement for this selection.
The historical stage names in those files do not establish external review.

The [next 100-row AI review](batch-002/README.md) adds **60 Pass examples** and holds
40. This first selection published **634 Tatoeba vocabulary examples**. Chinese and direct
English remain exact source text, with IDs/authors/URLs/licence attached; the app
notes identify Tatoeba. Review details remain attached as AI metadata. Word IDs,
headwords, meanings, readings, HSK and word recordings remain unchanged. No
frontend changes or recordings are included. **24 original HSK words still lack an example**.
The later [shared-corpus word import](../spoken-frequency/word-expansion.json) adds
1,412 unlevelled dictionary records without examples, bringing the current total
without examples to 1,436 at that stage. The [500 new candidate handoff](review-500/README.md)
prioritizes those new words (258) before existing vocabulary (242).

The newly returned AI review of those 500 records is preserved separately:
445 Pass, 48 Minor_Review, 7 Needs_Fix. The owner subsequently requested publication
after application review: **445 Pass rows are imported**, with two separately
recorded pinyin annotation corrections and unchanged Chinese/English; **55 remain
held**. See [the publication audit](review-500/import.json). The total is now
**1,079 Tatoeba examples**. **1,206 words** lack examples: 24 original HSK gaps and
1,182 unlevelled dictionary records.
[returned-review-validation.json](returned-review-validation.json) verifies the
original 851-row chain, 100-row chain and 500-row chain structurally, including
original columns, IDs, CSV/TSV hashes, predecessor links, counts and deltas.
Generate/check with `scripts/verify-tatoeba-review-chains.py`; this is not a new
language review or external certification.

[import.json](import.json) lists all accepted/held historical IDs, new accepted IDs,
source hashes and remaining gaps. Generate/check with
`python scripts/import-tatoeba-word-examples.py --write` / `--check`.
The original CSV/TSV/summary and version history remain frozen and verifiable.

| File | Purpose / consumer |
| --- | --- |
| [review.csv](review.csv) | Complete spreadsheet handoff; UTF-8 with BOM for Excel. One row per example, quoted fields, blank independent-review columns. |
| [review.tsv](review.tsv) | Same rows and columns as UTF-8 tab-separated text for a reviewer agent or editor. Parse with a TSV reader rather than splitting on punctuation. |
| [summary.json](summary.json) | Counts, scope, limitations and exact output/input checksums. |
| [REVIEWER_PROMPT.txt](REVIEWER_PROMPT.txt) | Instructions to accompany either flat file when requesting independent review. |
| `.gitattributes` | Preserves generated CSV/TSV/JSON bytes and checksum stability across checkouts. |

`id` is the app example ID; `entry_id` is the exact vocabulary record ID.
`reference_*` fields identify its headword, reading, meanings and part of speech.
`chinese_source_id` and `english_source_id` are separate Tatoeba sentence IDs;
their author, URL and licence columns must remain attached. `binding_sha256`
binds the complete original exported row, including its target context.

`ai_text_assessment` means:

| Value | Interpretation |
| --- | --- |
| `no_obvious_text_issue` | No obvious issue found in this preliminary reading; still needs independent review. |
| `needs_review` | Sense coverage, nuance, idiom, compound-only usage, register, factual context or possible awkwardness needs checking. The Chinese is not necessarily wrong. |
| `needs_correction` | Likely grammar, translation or target reading/sense mismatch. This remains a proposal for the reviewer to assess. |

`ai_spoken_suitability` separately describes the text as `everyday_conversation`,
`formal_or_specialist`, `written_or_literary`, `context_dependent` or `awkward`.
These are editorial judgments and can differ from `current_style`/`current_register`.
All `spoken_origin_verified` values are `false`: Tatoeba provenance alone does
not establish that a sentence came from a real conversation or recording.
`ai_pinyin_review_scope` explicitly excludes a complete sentence-pinyin review.

Reviewers should fill `reviewer_status`, `reviewer_spoken_suitability`,
`reviewer_notes` and any `reviewer_proposed_*` fields, preserving original and AI
columns. Suggested statuses: `Pass`, `Minor_Review`, `Needs_Fix`, `Uncertain`.
Blank proposals mean no replacement was supplied. Review all rows independently,
including those without AI flags. Publication uses the owner's explicit Pass-only
selection; it never applies proposed rewrites automatically.

Regenerate with `python scripts/export-tatoeba-word-review.py --write`; verify
with `--check`. Source decisions and binding rules live in the
[input guide](../../importer/data/tatoeba/word-review/README.md).
Tests: `python scripts/export-tatoeba-word-review.test.py`.
