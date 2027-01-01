# Source-bound lesson example reconciliation

This separate 2027-01-01 pass resolves the findings in the
[frontend audit](../../../../reports/frontend-resync-audit.md), starting with
`topic-abilities-interests` / `觉得` / `16ba283f-d85d-4304-9886-d6c78ce79e88`.
It applies the owner's existing Pass/held selection to the **actual lesson JSON**.
It does not perform a new language review or apply proposed sentence rewrites.

| File | Purpose / consumer |
| --- | --- |
| `review.json` | Frozen original lesson fingerprints, exact original example rows/local IDs, current Vocabulary context bindings, added/removed tuples, held statuses, original review binding hashes and directly dependent link cleanup. Consumed only by `scripts/reconcile-lesson-examples.py`; never bundled. |
| `README.md` | Scope, source boundaries and reproduction instructions. |

The original inventory is 6,011 topic items: 5,475 matching, 287 with additional
selected Tatoeba examples, and 249 with other differences. All 277 removed
occurrences in those 249 items are exact held rows from the frozen 851-row review:
217 `Minor_Review`, 60 `Needs_Fix`. There are no unexplained tuple removals.
The 287 items add 287 Pass occurrences; 25 of the other items also receive a new
Pass occurrence. Total: 312 added, 277 removed, 12,057 remaining examples and
24 word-bank items without examples, exactly as in Vocabulary.

The pass updates 194 lessons. Another 424 already-matching item occurrences gain
explicit Vocabulary example bindings and Tatoeba attribution; they are not extra
tuple differences. Every one of the 886 Tatoeba occurrences in topic word banks
retains its selected source IDs, contributors, URLs, licence, exact Chinese/direct
English, contextual pinyin and AI review/application evidence. Exact matched
examples retain their local IDs and teaching notes. New examples use an
`ex-tatoeba-<original-example-UUID>` ID plus the original Vocabulary entry/example
IDs. Removed local IDs and complete old tuples remain offline in the review.

Only word-bank examples, their directly dependent links, required exact catalogue
references, and the local runtime version change. Existing word-bank headwords, readings, meanings, ordering,
teaching content, question/checkpoint/course IDs and source HTML/Markdown stay
unchanged. Exact catalogue IDs are appended for newly copied sentence characters:
723 lesson/glyph references covering 419 distinct glyphs, with no removals or
script conversion. Character lesson decks use these recorded reference maps and
therefore include these newly referenced glyphs; Word deck membership is unchanged.

In 28 lessons, 19 old grammar-example pointers and 30 featured-example pointers
referenced the removed held examples. The runtime drops those exact unavailable
links, retaining every grammar point's ID/title/explanation and the remaining
featured IDs in order. Original bindings and complete grammar points remain in
`unavailableReferences` in the review. No pointer is reassigned to another sentence.
The runtime validator now rejects any dangling example reference.

The derived documents declare **local runtime `mandarin-topic-lesson/3.4.1`**.
The original authoring template remains 3.4.0. The separately maintained
`validate_core.py` builds a version-specific schema in memory from the unchanged
pinned Core schema: only runtime word-bank lists permit zero or more than two
examples and their source/binding metadata, and permits an unavailable grammar
example binding to be absent. The 3.4.0 source schema retains its
one-to-two rule. All pattern, taxonomy, catalogue, teaching and progress checks
remain enabled. Two narrowly bound corpus additions (`我生病了。` in
`topic-health-and-rest`, `我是大学生。` in `topic-school-people-places`) repeat
pre-existing teaching lines; only those exact example/review/lesson tuples are
exempted from the overlap guard. The teaching lines themselves are unchanged.

## Apply and verify

Run after any base lesson import and after the Vocabulary example/pronunciation/
meaning overlays, before generating lesson metadata and public mirrors:

```sh
python scripts/reconcile-lesson-examples.py --write
python scripts/generate-lesson-summaries.py
python scripts/sync-public-data.py
python scripts/reconcile-lesson-examples.py --check
python scripts/generate-lesson-summaries.py --check
python scripts/reconcile-lesson-examples.test.py
```

The complete collection is staged and validated before the first write. The
script accepts only the frozen original state or its complete applied state.
Changed targets, unknown additions/removals, partial edits, changed contributors
or unexpected lesson content fail closed. It does not write Vocabulary, rewrite
source ZIPs or refresh input fingerprints. A new source handoff requires a new
explicit review; do not overwrite this review to hide drift. The audit is
[`reports/lesson-example-reconciliation.json`](../../../../reports/lesson-example-reconciliation.json),
with a [readable report](../../../../reports/lesson-example-reconciliation.md).

Historical Tatoeba publisher `--check` commands currently reject later whole-word
pronunciation/context overlays (`pinyinDisplay` / `Changed current target context`).
This pass does not replace those historical targets or weaken their checks. It
verifies their original frozen review/source chains independently and separately
binds the current exact Vocabulary context in this new review. Existing lesson
headers that record one of a word's later reviewed alternative readings remain
unchanged; no sentence reading is inferred from a word header.

## Fingerprints and original bytes

Repository-owned review/runtime text fingerprints use **UTF-8 with CRLF converted
to LF only**. Glyph identities, Unicode composition, meaningful spaces, string
content and ordering stay significant. JSON output preserves each lesson's local
newline style. Tests restore and verify every reviewed original lesson from both
LF and CRLF derived checkouts. `sourceBindings` identifies exact-byte upstream
archives, frozen review exports, baseline/candidate/selection inputs and existing
byte-bound manifests/reports. Those original bytes and SHA-256 values are never
normalized or refreshed. Existing selected corpus JSONL checksums are also verified
by the source loaders before any runtime write.
