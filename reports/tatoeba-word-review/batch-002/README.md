# Additional Tatoeba word-example batch 002

The returned [AI review chain](reviews/README.md) retains the same 60 accepted
IDs (28 Minor_Review, 12 Needs_Fix remain held). Its source columns and hashes
have been checked; returned proposals stay separate from the published baseline.
See [the structural validation](../returned-review-validation.json).

`review.csv` (UTF-8 BOM) and `review.tsv` (UTF-8) contain 100 additional exact
source pairs with target word IDs/headwords/readings, original text, author/link/
licence attribution and Codex AI findings. Of these, **60 Pass**, **28 Minor_Review**
and **12 Needs_Fix**; only the 60 Pass examples are published.

`summary.json` records counts, source hashes and exact CSV/TSV checksums.

These are AI assessments; no independent external review is claimed. Every Pass
was checked for Chinese naturalness, direct-English alignment, lexical boundary,
target reading/sense and contextual sentence pinyin. Held rows may have incomplete
pinyin review. `sentence_pinyin` preserves raw source transcription; the supplied
AI-checked display transcription is in `reviewer_proposed_pinyin`. For this batch
that pinyin field is imported only for Pass rows, while Chinese/English are unchanged.
`reviewer_*` fields refer to the AI assessor, not a second or external reviewer.

Conversational suitability is editorial, not proof of actual spoken origin.
Neither audio nor factual claims are certified. False matches such as typhoon
versus stage-presence and learn versus scholarly-association are held.

Generated/checked by `scripts/import-tatoeba-word-examples.py --write` / `--check`
from the [exact candidate and decision inputs](../../../importer/data/tatoeba/word-review/README.md).
The [import audit](../import.json) records accepted IDs and remaining gaps. Existing
word identities/audio and other examples are preserved; no lexical words are added.
