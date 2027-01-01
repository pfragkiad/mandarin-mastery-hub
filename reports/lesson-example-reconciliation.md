# Lesson example reconciliation

2027-01-01. The [frozen source-bound review](../importer/data/lessons/example-reconciliation/README.md)
resolves all 536 item differences recorded in the
[frontend resync audit](frontend-resync-audit.md). Actual source-side runtime lesson
JSON and lazy public mirrors now agree with Vocabulary for **all 6,011 topic items**
and **12,057 exact example tuples**. Vocabulary data/audio and source ZIPs are unchanged.

| Original finding | Resolution |
| --- | --- |
| `topic-abilities-interests` / `觉得`, UUID `16ba283f-d85d-4304-9886-d6c78ce79e88` | Retained `ex-096-1`/`ex-096-2` and their notes; copied the third selected example with its original UUID, source Chinese/English IDs, authors, URLs, licence and application-review binding. |
| 287 items with additional Tatoeba examples | Copied 287 unchanged Pass occurrences. |
| 249 other tuple differences | Every removed occurrence is one of 277 held rows: 217 `Minor_Review`, 60 `Needs_Fix`. Removed these lesson copies; 25 items also receive a selected Pass addition. No proposed rewrite is applied. |
| 24 items left without examples | Retained empty lists, agreeing with Vocabulary; no replacement was invented. |
| 5,475 originally matching items | Tuples preserved. Of these, 424 occurrences also receive exact Vocabulary bindings/attribution, without changing their sentence tuples. |
| References to held example IDs | Cleared 19 grammar-example pointers and 30 featured-example pointers across 28 lessons, preserving grammar IDs/text and remaining featured order. Original bindings are retained offline; no sentence is substituted. |

The 194 derived lessons declare local runtime 3.4.1, allowing selected lists of
zero or more examples and their individual provenance. The pinned Core 3.4.0
schema/archives retain their exact bytes and one-to-two source-example contract.
Runtime grammar points may omit an unavailable example binding, and the validator
rejects dangling grammar/featured references.
The local validator retains the complete pattern, taxonomy, catalogue, quiz and
progress checks, with only two exact, already-existing teaching-line overlaps
allowed for newly selected corpus examples. Every other duplicate still fails.

All 886 Tatoeba occurrences in the topic word banks retain exact source and review
attribution. Existing local example IDs/notes stay attached to matching tuples;
removed identities/wording stay in the offline review. Lesson headings, teaching
plans, questions, checkpoints, course placements and source companions are unchanged.
Required exact catalogue references gain 723 lesson/glyph pairs (419 distinct
glyphs) from the newly copied example text; no existing references are removed.
Character decks follow these updated reference maps; Word deck membership is unchanged.

The [complete JSON audit](lesson-example-reconciliation.json) records every exact
addition/removal, held status, original review binding and derived lesson fingerprint.
The review binds the original complete lesson content and current exact word context.
`--write`/`--check` reject unknown drift instead of refreshing fingerprints.
Runtime/review text uses UTF-8 CRLF-to-LF-only fingerprints and is tested in both
checkout styles. Original archives, preserved source inputs and byte-bound review
chains keep exact SHA-256 values. No source bytes were normalized.

Historical whole-word Tatoeba publisher checks still reject later Vocabulary
pronunciation/context overlays. This reconciliation verifies the original frozen
source/review chains separately and binds the current word contexts in its new
review; it does not rewrite those historical baselines. Their source/target
refresh remains a separate task.

Validation covers the complete applied handoff/idempotence, public mirror equality,
held/Pass boundaries, attribution/identity drift, dangling-link cleanup, original
schema restrictions, retained semantic guards and all reviewed original fingerprints
under LF/CRLF. Ten new Python regression tests and two existing lesson-metadata
generator tests pass. Lesson metadata and all three frozen Tatoeba review chains
pass their generator checks; the Core validator self-tests and TypeScript pass.

The focused frontend run passes 55 tests across the four lesson/library/reference/
deck files and seven selected render/pattern checks, including `觉得`, both exact
overlaps, empty/mixed HSK 6 lists and Measure Words. A preceding full frontend run
passed 427 of 429 cases; it found an old pattern total omitting the 12 Time and Dates
patterns and a five-second timeout on the 245-card Measure Words lesson. The total
is corrected to 725 and the rendering timeout is 15 seconds; both cases pass their
targeted rerun. The earlier stale deck assertion now names all four independent
lessons. The existing all-item tuple equality assertion remains intact. The full
render suite uses an 8 GB Node heap; the initial default 4 GB attempt exhausted its
heap. No production rendering or performance behavior was changed.
