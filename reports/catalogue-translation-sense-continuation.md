# Translation and pronunciation continuation — 2026-12-14

The repository was synchronized first, from b0a723a6 to **d1982092**. This report
covers only the continuation after that pull. It does not replace the earlier
incremental snapshot after eadda1b3.

Every one of the **3,260 reading/translation records across 1,486 glyphs** in the
existing added-pronunciation cohort now has an explicit, source-bound sense
partition against the latest supplied guidelines. No readings remain unprocessed.
These are AI editorial decisions, not independent linguistic certification.
Thirty-eight reviewed readings retain low-confidence/review flags below.

## Incremental changes

| Result | Count |
| --- | ---: |
| Readings with sense/order/metadata or source-qualified English changes | 1,739 |
| Unchanged readings excluded from the changes list | 1,521 |
| Existing readings gaining qualified meanings or compound-use contexts | 110 |
| Newly added pinyin in this continuation | 0 |
| Changed recording bindings | 0 |
| Source notice cases reviewed / still pending | 141 / 0 |

Use [the changes-only JSON](catalogue-translation-sense-changes.json) for the
incremental deliverable: it includes before/after English, prior heuristic groups,
authored senses, metadata, exact record IDs, rationale and per-reading sources.
The [full inventory](catalogue-translation-sense-review.json) includes unchanged
entries only to demonstrate the coverage denominator and retain uncertainty.
The [notice audit](catalogue-pronunciation-existing-note-candidates.json) has a
110-entry `corrections` list plus its separate complete 141-case disposition log.
The 114 applied notice scopes are not a count of new lexical senses.

Concrete source corrections include 唫 yín (Taiwan stuttering/closing the mouth),
供 gōng (confession only), 著/着 zhuó (a chess move only), and 載/载 zài
(writing/publishing, excluding the source's later year sense). Existing English
remains an exact prefix. 媛 yuán preserves “in practice” as pronunciation context
without leaving dangling parenthetical prose.

## Sources and preservation

The owner attachment is preserved byte for byte as
[editorial-guidelines.txt](../importer/data/character-readings/senses/editorial-guidelines.txt),
SHA-256 `d60ef6199b0c171dfcd628243671bbd6cffddd6f036d97103b18c88ae264b55d`.
The [authored review](../importer/data/character-readings/senses/review.json) binds
each exact English input and its per-reading source evidence. Source order and
code-point offsets remain independent of learner-facing display order.

The 110 English additions use the preserved CC-CEDICT/MDBG release of
**2026-11-24**, SHA-256
`dbb9d79208dec5149c73834c10ec7cb21cf3cd96d7f8b2a7b53d701a3bdcece8`
([source archive](https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz),
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). The versioned local
archive, exact dictionary lines, notice indexes, selected source senses and
qualifiers are recorded in the
[scope selections](../importer/data/character-readings/pronunciation-note-selections.json)
and each changed record's `sourcesByReading`. The live URL can advance; the local
checksum identifies the reviewed edition. Other previously added readings retain
their individual original sources rather than being relabelled as CC-CEDICT.

Original section rows, catalogue identities, reading order, recording maps,
historical Howell/Shuowen text and geometry remain unchanged. The incremental
generator verifies the raw sections and source archive against d1982092; Git's
CRLF/LF checkout conversion is identified separately from byte-exact archive checks.
Only reading-meaning/revision metadata changes in catalog.json. Earlier reviews
and superseded revisions remain retained.

## Display and benchmark

The complementary runtime sidecar loads only when All readings opens. Each exact
pinyin uses its own English partition. Synonyms stay together; independent meanings
and functions separate. Pronunciation notes, CL lists and catalogue identifiers
never inflate the sense count. Labels move to the beginning; notes follow their
relevant sense. A Taiwan-only reading and a Taiwan-qualified sense are separate
cases. Descriptive parentheses remain prose. Existing audio controls and the
shared single-open accordion remain independent.

The [frozen 50-reading experiment](catalogue-translation-sense-benchmark.json)
includes 和、得、当、行、了、的、着. Against the AI-authored reference, the old heuristic
has over-splitting disagreements in 2 readings and under-splitting in 20
(4 and 340 gloss pairs respectively). This measures disagreement with those
partitions, not externally certified language accuracy. Later source additions do
not rewrite the frozen experiment.

## Retained review flags

These entries were processed; the flags identify remaining uncertainty or the
owner's automatic thresholds, not unprocessed work. Source-bounded coverage does
not establish that every dictionary, historical usage or dialect reading is known.

| Character | Pinyin | Retained reason |
| --- | --- | --- |
| 分 | fēn | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 头 | tóu | Head/top/end/stub and leading uses remain conservatively grouped where their short glosses overlap; the complete source is preserved for further context review. |
| 亲 | qīn | Kinship, marriage, intimacy, first-hand action, favoring and kissing are distinct. Brief parent/own-flesh-and-blood/relative distinctions remain flagged pending examples. |
| 传 | chuán | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 俊 | jùn | The imported variant gloss bundles smart/eminent/handsome/talented without a clear boundary. Prefer one under-split personal-quality sense and retain both separate source references. |
| 傳 | chuán | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 刷 | shuā | Keep source-specific brush, paint/scrub, elimination, sound, card-swipe, phone-scroll and gaming uses distinct. The physical paint/brush cluster is conservatively under-split pending context. |
| 劲 | jìn | Strength/energy, enthusiasm/spirit and mood/expression are retained in conservative groups; the underspecified expression gloss remains flagged for further context review. |
| 劲 | jìng | Stalwart/strong adjectives remain separate from Taiwan noun uses. Mood/expression is under-specified, so retain a review flag rather than invent a contextual definition. |
| 勁 | jìn | Strength/energy, enthusiasm/spirit and mood/expression are retained in conservative groups; the underspecified expression gloss remains flagged for further context review. |
| 勁 | jìng | Stalwart/strong adjectives remain separate from Taiwan noun uses. Mood/expression is under-specified, so retain a review flag rather than invent a contextual definition. |
| 号 | hào | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 吐 | tǔ | Physical expulsion, silk/cotton production, speech and pouring out grievances are separately learned uses. The general speech versus grievance boundary is retained conservatively pending examples. |
| 处 | chǔ | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 尽 | jìn | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 挡 | dǎng | Retain the six unlabelled physical/interference glosses as a conservative cluster; cover and gear are separate. The owner threshold keeps this reading flagged. |
| 擋 | dǎng | Keep the six physical/interference restatements together; the unlabelled cluster is automatically low confidence under the owner guideline. Cover and transmission gear are independent meanings. |
| 服 | fú | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 格 | gé | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 磨 | mó | Physical rubbing/grinding and polishing/sharpening are conservatively grouped. The short unlabelled source does not resolve every abrasive-process distinction; retain a review flag. |
| 苔 | tái | Moss, lichen and liverwort are not botanical synonyms; the source does not delimit its broad colloquial coverage. Prefer one under-split ground-growth grouping, separate from the flowering-stalk sense, and flag review. |
| 處 | chǔ | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 號 | hào | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 親 | qīn | Kinship, marriage, intimacy, first-hand action, favoring and kissing are distinct. Brief parent/own-flesh-and-blood/relative distinctions remain flagged pending examples. |
| 雀 | qiāo | The source glosses are synonyms, restatements/related word forms, common/scientific names for the supplied referent, or a contextual list of bound-word examples; no independent lexical boundary is justified. Retain under-splitting for the overlapping clinical terms: this source alone does not establish finer medical sense boundaries. |
| 頭 | tóu | Head/top/end/stub and leading uses remain conservatively grouped where their short glosses overlap; the complete source is preserved for further context review. |
| 盡 | jìn | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 蓿 | sù | Re-reviewed the full current exact text after source-qualified context additions. Earlier source words and their validated partitions are retained; new synonym/restatement or compound-example glosses are grouped without inventing independent meanings, while distinct concepts/functions and form pointers remain separate. Qualifiers stay source-bound. The new clover wording overlaps the existing alfalfa/lucerne description; retain under-splitting and flag botanical terminology rather than invent a new species identity. |
| 蓿 | xù | Clover/lucerne terminology is uncertain in the imported wording. Retain the under-split plant glosses and exact Taiwan pronunciation note for further botanical review. |
| 戠 | zhī | The source explicitly retains a Unihan dictionary reading without independent pronunciation re-verification. Preserve sword, clay and gathering as separate recorded meanings with that unresolved provenance visible. |
| 豦 | jù | Keep the four distinct historical animal/action descriptions without inferring which taxon or grammatical use their abbreviated source intended. The incomplete historical naming remains for review. |
| 躂 | dá | Reviewed as one explicit recorded gloss or context. Synonyms, direct restatements, source examples and related word forms stay together; no boundary is invented merely because the source text is long. The original da2 reading-to-meaning binding remains retained without independent reverification, as disclosed by the previous source review. |
| 鶻 | gú | The original gu2-to-combined-bird-gloss binding remains unverified. Keep its retained source wording together with low confidence rather than number speculative reading-specific senses. Added gu3/hu2 have separate evidence and are not borrowed here. |
| 帧 | zhēn | Distinct concepts/functions or an independent name/form-reference field require separate senses; retain the exact source wording and qualifiers. The imported one-of-a-pair phrase is incomplete; preserve it and flag its unresolved scope rather than invent a classifier definition. |
| 拙 | zhuō | Explicit comma and semicolon glosses separate distinct concepts/functions; synonym glosses stay grouped, and any whole cross-reference stays last. The imported convention gloss is insufficiently contextualized; preserve its text and flag it for source clarification. |
| 期 | qí | Guideline threshold: more than ten senses or more than five unlabelled glosses in one conservative group. |
| 疖 | jiē | Reviewed as one explicit recorded gloss or context. Synonyms, direct restatements, source examples and related word forms stay together; no boundary is invented merely because the source text is long. The overlapping clinical terms are retained under the prefer-under-splitting rule; the source does not establish finer medical sense boundaries. |
| 疖 | jié | Pimple/sore/boil overlap but are not reliably distinguished by this brief source. Retain one under-split clinical grouping pending terminology review. |

## Reproduction and validation

Run the commands documented in the [source review guide](../importer/data/character-readings/senses/README.md).
The incremental generator is `node scripts/audit-translation-sense-changes.mjs --check`.
The source-note compiler, base reading importer, meaning normalizations, full
sense compiler and both semantic audits are checked independently. Runtime
partition validation covers every published record, including supplementary Han
code points, inherited notes, metadata counts and exact reading bindings.

Validation passed: both reading preparers; the reading importer and its 16 tests;
the 8 source-note scope tests; meaning-normalization checking; the complete sense
compiler and its 15 tests; the existing-notice, frozen benchmark and changes-only
audit checks; 75 focused TypeScript/UI tests; TypeScript checking; the production
build; and `git diff --check`. The reading-coverage audit reports zero missing
headword-reading bindings and zero format problems against its pinned source.

This report records the reviewed continuation against d1982092; later repository
commits do not change its audit baseline.

Before pushing, remote changes through ee288be0 were merged without rewriting
history. The coverage audit now checks complete reading splits against the source
combined definition independently of the newer single-reading card preview.
Post-merge verification passed 90 affected UI/data tests, 12 coverage tests,
TypeScript and the production build using the committed Vite 8.1.5. Concurrent
local dependency edits are excluded from this continuation.
