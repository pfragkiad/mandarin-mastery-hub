# Editorial translation-sense review

This is the owner's 2026-12-14 continuation: review **every reading** of every
entry in the cumulative added-pronunciation audit. The coverage denominator is
3,260 reading/translation records across 1,486 glyphs. Pending records remain
explicitly pending; a syntactic grouping heuristic is not an editorial review.

Later source-backed pronunciation additions remain pending in this semantic
review. The current inventory has 3,292 reading records: the same 3,260 reviewed
decisions and 32 pending records, including the 13 newly added pronunciations.
Their dictionary source checks do not certify new semantic partitions. Appending
the 13 cases to the pronunciation-note source container refreshed only four
existing evidence-container hashes; every earlier selection, example summary,
English, reference and partition was checked unchanged. The old/new hashes and
scope of that refresh remain in `review.json.sourceContainerRefreshes`.

| File | Purpose | Consumer / generator |
| --- | --- | --- |
| `editorial-guidelines.txt` | Exact bytes of the latest owner attachment. | Fingerprint checked by the compiler. |
| `review.json` | Authored, exact-reading semantic decisions. Each decision records the unchanged English, its fingerprint, per-reading source evidence, explicit source-unit groups and rationale. | `scripts/import-translation-senses.py`. |
| `benchmark-baseline.json` | Frozen outputs of the pre-fix heuristic at d1982092 for the 50 manually partitioned readings. | `scripts/audit-translation-sense-benchmark.py`. |
| `benchmark-review.json` | Frozen authored partitions for those same original 50 reading/English inputs. Later source-qualified meaning additions belong to the live review and do not rewrite this experimental reference. | `scripts/audit-translation-sense-benchmark.py`. |
| `.gitattributes` | Preserves checksum-bound bytes across checkouts. | Git. |

The seven requested characters are included in the frozen 50-reading benchmark.
Decisions are AI editorial review, not independent linguistic certification.
The source-attested pinyin, original combined catalogue rows, recordings and
Howell/Shuowen historical data are not rewritten. A separate exact-source pass
appended missing qualified meanings/contexts to 110 existing readings; see the
[notice audit](../../../../reports/catalogue-pronunciation-existing-note-candidates.json).
The sense decisions bind the complete resulting English and preserve all its words.

The latest guidelines govern grouping and learner-facing ordering. The older
lossless-preservation requirements still apply. In particular:

- Semicolons identify candidate gloss units, never semantic boundaries by themselves.
- Comma-only imported strings can also contain unrelated meanings. An authored
  `additionalBoundaries` list binds exact, top-level comma/slash positions; it never
  splits inside contextual parentheses and retains the original punctuation.
- Every original unit belongs exactly once to a sense or metadata. Synonym grouping
  is an explicit editorial decision; related or merely adjacent concepts do not
  automatically merge. A dictionary example does not authorize adding new English.
- `classifier for...` is its own sense; `CL:...` lists are metadata.
- Pure source usage labels move into `labels`; their original spelling and position
  remain recoverable from `originalText` and `sourceUnits`. Mixed contextual notes
  and explanatory parentheses remain intact. Display aliases include `coll.` to
  `colloquial` and `onom.` to `onomatopoeia`.
- Pronunciation notes attach to their reviewed sense or, when explicitly scoped,
  the reading. They are never additional meanings. A Taiwan-only reading has
  `region: tw`; that field does not confer readings on any other record.
  Publication by a Taiwan dictionary alone does not establish Taiwan-only usage.
  A Taiwan label on just one later sense never marks the whole reading Taiwan-only.
  Taiwanese Tai-lo references remain explicitly non-Mandarin metadata and cannot
  provide a Mandarin pinyin or speech binding. Inline `CL:` lists remain metadata.
- Catalogue radical identifiers are metadata, including source-qualified identifiers;
  a non-syllabic suffix's recorded lack of tone is a phonetic note, not another sense.
- `labelsFrom` and `notesFrom` explicitly bind a continuing qualifier to its original
  source unit. Inherited annotations never claim the lexical unit a second time.
  Descriptive parentheses remain prose. The frontend renders the authored labels
  directly and does not apply its permissive fallback label heuristic to reviewed prose.
- Stable display order is lexical, domain, grammar/classifier, historical/dialect,
  name/abbreviation, then variant/cross-reference. An explicit `primary` choice
  handles the owner's conjunction-first example. This is editorial ordering,
  never a fabricated sense-frequency measurement.
- The original text and offsets retain source order independently of display order.
  Reordering or extracting labels cannot satisfy a simple concatenation check;
  complete source-span ownership and the retained delimiters provide reconstruction.
- More than five unlabelled glosses in one sense, or more than ten senses, trigger
  `confidence: low` and `review: true` even after an authored partition. These flags
  describe residual uncertainty; they must never disappear merely to finish a count.

Generate/check with `python scripts/import-translation-senses.py --write` / `--check`.
The full lazy runtime handoff is [translation-senses.json](../../../../public/data/translation-senses.json).
The same compiler also generates [translation-sense-leads.json](../../../../public/data/translation-sense-leads.json),
a compact catalogue-loaded list of authored sense text and exact source English so every
character card leads with the primary meaning of its primary reading. The complete
pending/reviewed inventory is [the review audit](../../../../reports/catalogue-translation-sense-review.json).
These runtime files are complementary presentation sidecars, not replacements for
the catalogue or the cumulative additions audit.

All 3,260 reading records now have an authored partition. Thirty-eight keep
`confidence: low` / `review: true` for residual source ambiguity or the owner's
size thresholds. Completing the coverage inventory does not clear those flags.
The [incremental report](../../../../reports/catalogue-translation-sense-continuation.md)
and [changes-only JSON](../../../../reports/catalogue-translation-sense-changes.json)
exclude unchanged entries from the changes list. Reproduce the latter with
`node scripts/audit-translation-sense-changes.mjs --write` / `--check`.

The [benchmark comparison](../../../../reports/catalogue-translation-sense-benchmark.json)
counts over/under-grouping disagreements against the authored partitions. It is
not an independent accuracy assessment. Reproduce with
`python scripts/audit-translation-sense-benchmark.py --write` / `--check`.
