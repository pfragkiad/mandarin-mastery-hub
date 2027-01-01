# Audit and review reports

[Lesson example reconciliation](lesson-example-reconciliation.md) closes all 536
topic-item discrepancies from the frontend resync audit in a separate source-bound
pass: 312 selected Pass occurrences added, 277 exact held copies removed, all
6,011 items/12,057 tuples equal to Vocabulary. The
[complete audit](lesson-example-reconciliation.json) retains exact decisions and
bindings; pinned source ZIPs/Core schemas and Vocabulary records are unchanged.

[Start / grouped Vocabulary sync review](frontend-resync-audit.md) rechecks the
previous frontend batches against the restored Roadpath design, fixes three
grouping integration gaps, and separates local validation from the older
published build. It also records the existing lesson/example discrepancies.

[Published D3/F1 verification and assertion cleanup](published-d3-f1-verification.md)
closes the publication/live-network check: ten error-free cold navigations,
306 exact font responses, default Words data at 4.82 MB gzip, and the four stale
D2 assertions resolved with 61 passing related tests.
[Verification data](published-d3-f1-verification.json) retains the source scope
and distinguishes live font fitting from local-adapter text snapshots.

[HSK / unindexed vocabulary overlap review](vocabulary-hsk-overlap-review.md)
recommends grouping 72 unindexed records into 71 HSK-oriented cards and keeping
four separate. It requires preserving exact identities, meanings, forms, readings
and source distinctions; no vocabulary records have been changed by the report.
The [implementation handover](vocabulary-unification-handover.md) records the
remaining work and validation status.

[D3 Vocabulary loading](frontend-loading-batch-3.md) records complete-index
filter/sort parity, exact owning-part loading, compact Search alignment and
controlled cold-load savings. [F1 font renewal](vocabulary-font-renewal-f1.md)
records effective cmap coverage, the 17-point original-WenKai derivative and the
owner's exact 50-point Kai fallback decision. Both link their verification data.

[Loading batch 2 — Catalogue and usage demand](frontend-loading-batch-2.md)
records the route/interaction loading split, first-click rare-Han browser speech,
controlled cold-load savings and preservation of the newer Lovable hint-ref fix.
[Verification data](frontend-loading-batch-2.json) includes exact source
fingerprints, loading-state/deep-link checks and existing test limitations.

[Published frontend checks and loading batch 1](frontend-loading-batch-1.md)
closes the earlier 16-font CDN access check, distinguishes CSS-only from effective
vocabulary font coverage, and records the lesson-reference loading boundary with
controlled before/after request measurements. [Verification data](frontend-loading-batch-1.json)
retains the response sizes, source bindings and scope of each comparison.

[Frontend loading and open checks](frontend-loading-open-checks.md) records the
post-R7 compressed-CSS comparison, real local cold-load request measurements,
primary vocabulary-font coverage audit and outstanding authenticated CDN/manual
Recall checks. [Compact measurements](frontend-loading-open-checks.json) retain
the settings, byte counts and limits without credentials or source regeneration.

[Word-reference character cards](word-reference-character-import.json) lists
147 source-bound additions, their containing word IDs and zero remaining card
gaps. It distinguishes 54 unreviewed dictionary English drafts and two qualified
Cantonese context references. Generate/check with
`scripts/import-word-reference-characters.py`; see the
[source guide](../importer/data/vocabulary-references/characters/README.md).
The [frontend handover](word-reference-character-frontend-handoff.md) records the
synced supplementary-Han changes, exact delivery scope, completed data checks and
pending frontend acceptance tasks.

[Multi-character meaning references](vocabulary-meaning-references.json) binds
each word/glyph meaning reference to actual Words record IDs, including targets
introduced by imported meanings. The initial import adds 1,235 records; source
contexts, unattested definitions/readings and the two exact non-reference
exclusions stay explicit. Generate/check with
`python scripts/vocabulary_meaning_references.py --write` / `--check`; see the
[source and regeneration contract](../importer/data/vocabulary-references/README.md).
Repository-text fingerprints use UTF-8 CRLF-to-LF only; original compressed
dictionary/JSONL evidence retains exact SHA-256 bytes.

[Reference-only word translations](vocabulary-reference-glosses.json) accounts
for 168 exact vocabulary records: 73 applied English prefixes, 88 existing variant
translations, five already-English abbreviations and two naming functions.
Original dictionary notes follow every new prefix; IDs/readings/audio/examples
stay intact. Generate/check with `python scripts/vocabulary_reference_glosses.py
--write` / `--check`; see the
[source and regeneration guide](../importer/data/vocabulary-glosses/README.md).
Review/report fingerprints canonicalize UTF-8 CRLF to LF only; the pinned dictionary
gzip is exact-byte SHA-256 provenance, without normalization.

[Preferred Sound chart recordings](pinyin-preferred-audio.json) records the
owner-requested Yue Tan preference: 854 exact source-index-checked single-character
word recordings take priority over the unchanged original chart clips; 434
original sounds remain, and three conflicting source-reading candidates are held.
This is metadata verification, not a listening review of every clip. The owner
specifically listened to and approved 怕 pà, then reviewed the four source-index
conflicts: 歌 is heard as gē and now supplies ge1; 还/哪/只 are confirmed
huàn/neutral na/zhǐ and stay excluded for hái/nǎ/zhī. The original source labels
remain unchanged alongside the [bound review](../importer/data/hsk-audio/pinyin-listening-review.json).
Generate/check with
`python scripts/import-preferred-pinyin-audio.py --write` / `--check`; see
the [runtime data guide](../src/data/pinyin/README.md).

[Accepted word recordings](pinyin-word-listening-review.json) records the owner's
second listening batch: 那里 nàli, 外边 wàibiān, 学生 xuésheng and 这里 zhèli.
All four are accepted pronunciation variants, with exact source-media SHA-256,
current word/audio tuples and scoped dictionary evidence. The owner's preferred
neutral-final teaching notation leads the applied card pinyin, with sourced
alternatives and original tuples retained. Earlier metadata-audit differences remain source comparisons,
rather than unresolved recording errors for these reviewed exact tuples.
Generate/check with `python scripts/import-preferred-pinyin-audio.py --write` /
`--check`; add `--verify-reviewed-audio` to recheck original upstream bytes.

[Applied pronunciation changes](pinyin-application-review.json) shows actual data
changes for all 14 reviewed bindings, not only review notes. It applies neutral-first
word pinyin/tokens, retains sourced alternatives, qualifies recordings by actual
reading, and removes five wrong-reading attachments. The third
[reading-coverage review](pinyin-reading-coverage-review.json) retains shéi/shú and
the fully toned 精神/地道 clips while keeping secondary and neutral readings
separate. Reapply with `python scripts/import-preferred-pinyin-audio.py --write`
after imports; then regenerate lesson/vocabulary summaries, sync public data and
check word frequency. All frequencies/ranks/denominators remain unchanged; only
input fingerprints change for the actual reviewed vocabulary edits. CRLF/LF-only
differences must be checked before interpreting any fingerprint mismatch.

[BabelStone stroke candidates](babelstone-stroke-candidates/README.md) audits
64 exact Characters/Components targets across 247 direct-G compound occurrences.
It retains the 𠂆/厂 distinction, independent geometry inspections, parent
exceptions, raw geometry bindings and portable repository-text fingerprints.
The [report](babelstone-stroke-candidates/audit.md), JSON candidates and original
compound-geometry viewer are offline audit outputs. The separate
[runtime handoff](../public/data/INFERRED_STROKE_ORDERS.md) supplies 53 inferred
orders, notes, parent evidence and drawable parent-extracted geometry to the
frontend agent, explicitly enabling native Trace/Recall for the derived forms.
No original recorded geometry, catalogue or mappings change. Generate/check with
`python scripts/audit-babelstone-stroke-candidates.py --write` / `--check`.

[Source-attested stroke constructions](source-derived-strokes/README.md) add
70 more drawable Characters: 69 repeated forms and 冇 from 有 minus its inner
horizontals. Exact source entries, recorded curves, reviewed layouts and the
owner's top-to-bottom/left-to-right part order produce native Trace/Recall
geometry. Count and cnchar-order alternatives remain explicit. This brings
the combined runtime handoff to **123 inferred glyphs** (122 Characters and
one Components record). Its paired geometry viewer covers every new form.

[Frontend handover for the character expansion](wiktionary-character-expansion-frontend-handoff.md)
documents the shipped 2,311 additions, shared loading/lookup APIs, source and
reading boundaries, etymology/usage behavior, exact font fallback, unavailable
geometry, measured transfer sizes and frontend acceptance checks.

[Imported Wiktionary-related characters](wiktionary-character-import.md) and
[machine results](wiktionary-character-import.json) document the frozen 2,311
additions, source coverage, retained uncertainties, exact font fallback and measured
transfer sizes. The linked frozen selection retains the imported list; live gap
audits below now track the 928 partial/unavailable forms.

[Lexical sources for these missing characters](wiktionary-gap-lexical-sources.md)
lists the exact forms with both Mandarin pinyin and English in a source entry,
plus separate partial/unavailable cases. Its two CSVs retain CC-CEDICT tuples,
Wiktionary sound/sense rows (including lexical rows held out of glyph origins),
and original Unihan field lines. Source availability does not verify a
reading-to-sense pairing or authorize a character import. Generate/check using
`python scripts/audit-wiktionary-gap-lexical-sources.py --write` / `--check`;
the report documents the pinned local Unihan archive required for reproduction.

[Missing Wiktionary character entries](wiktionary-missing-characters.md), its
[CSV](wiktionary-missing-characters.csv) and [JSON evidence](wiktionary-missing-characters.json)
compare the selected glyph-origin headwords and their exact written references
with the current catalogue. Headwords, other-section matches, references, held
rows and lexical-source availability stay separate. The CSV's
`displayRetainedForExistingCharacter` flag identifies gaps that remain after the
current frontend's source display filters. Generate/check with
`python scripts/audit-wiktionary-character-gaps.py --write` / `--check`; this
audit imports no characters and changes no source or runtime data.

[Glyph-note frontend handoff](glyph-notes-frontend-handoff.md) documents the
completed independent **Facts** mnemonic / **Etymology** Wiktionary import.
[glyph-notes-import.json](glyph-notes-import.json) records source/exact-record
coverage, contextual gates and every held Wiktionary row. Generate/check with
`python scripts/import-glyph-notes.py --write` / `--check`; frontend integration
remains separate from this data import.

`.gitattributes` preserves byte-checked generated inputs/outputs across platforms,
including the character expansion, pronunciation and translation-sense JSON audits.

[Missing etymology sources](missing-etymology.md) and its
[JSON breakdown](missing-etymology.json) track all selectable `Characters`
records without Howell, Shuowen, or related-form etymology sources (`1,856`),
explicitly excluding Simplified characters that inherit notes in place from their
Traditional counterpart (`1,414`) and forms with related links (`473`).
Generate/check with `node scripts/audit-missing-etymology.mjs --write` / `--check`.

[Missing pronunciation cases](missing-pronunciation-corrections.md) and its
[JSON evidence](missing-pronunciation-corrections.json) record 13 applied exact
pronunciation notices, script-bound Taiwan priority, remaining Unicode source
differences and 11 empty neutral sounds with unimported transcription candidates.
Generate/check with `python scripts/audit-missing-pronunciations.py --write` /
`--check` after the shared reading/Pinyin coverage exports.

[Pinyin character coverage](pinyin-character-coverage.md) and its
[JSON inventory](pinyin-character-coverage.json) record 22 filled sounds, the
remaining gáng evidence gap and 200 neutral sounds currently without character examples
in the app. Generate/check with `node scripts/audit-pinyin-character-coverage.mjs
--write` / `--check`; selection and evidence are in the
[source guide](../importer/data/pinyin-character-coverage/README.md).

[Missing character import](missing-character-import.md) and its
[JSON summary](missing-character-import.json) record the completed
571-character selection, preserved base count, source checksums and retained
raw blanks/script/geometry gaps and the separately sourced English fills. Its frozen selection and source evidence live in
[the importer guide](../importer/data/character-expansion/README.md), independent
of the live missing-character audit below. Generate/check with
`python scripts/import-missing-app-characters.py --write` / `--check`.

[Missing character usage](missing-character-usage.md), its [CSV inventory](missing-character-usage.csv)
and [JSON evidence](missing-character-usage.json) compare pinned CC-CEDICT Han
headwords with the exact selectable Characters IDs. They separate forms already
in other glyph sections, direct content/breakdown gaps, navigable etymology
references, unused shipped source headwords and prose mentions. The JSON binds
inputs by checksum and retains exact field pointers; frequency/geometry
availability stays separate from content use. Generate/check with
`python scripts/audit-missing-characters.py --write` / `--check`, after verifying
`node scripts/export-catalog-ids.mjs --check`. Reports only; no runtime imports.
The separate [frequency-gap CSV](missing-character-usage-frequency.csv) compares
all recorded corpus characters, including forms outside CC-CEDICT's single-character
headwords. Written, subtitle and podcast measurements retain their own ranks.

[Component-only stroke audit](component-stroke-name-audit.md) and its
[JSON evidence](component-stroke-name-audit.json) complete the 22 remaining
non-character component records after the radical phase: exact source imports,
recorded naming versions, parent occurrences, official count conflicts and
missing-outline dispositions. Generate/check with
`node scripts/audit-component-stroke-names.mjs --write` / `--check`.

[Radical-variant stroke audit](radical-variant-audit.md) and its
[bound comparisons](radical-variant-audit.json) cover every one of the 68 variants,
with current source decisions, explicit missing/derived cases and basic fallback
coverage. Generated by `node scripts/audit-radical-variants.mjs --write` / `--check`;
this offline audit never changes parent names or mappings. The native source
reviews and frontend contract are linked from the report.

[Idiom pronunciation audit](idiom-pronunciation-audit.md) and
[every-record TSV](idiom-pronunciation-audit.tsv) cover all 8,519 idioms under the
owner's CC-CEDICT-first policy, including the subsequent acceptance of single-source
dictionary evidence. They record 1,161 applied corrections, 7,085 supported retained
readings, 272 unresolved flags and one excluded duplicate, without changing
original source files. Runtime contains 8,518 unique simplified headwords.
Generate/check with `python scripts/import-idiom-pronunciations.py --write / --check`.

The original [secondary review](idiom-pronunciation-review.md) and
[TSV](idiom-pronunciation-review.tsv) preserve all 2,461 initial flags. The
[additional-source follow-up](idiom-pronunciation-followup.md) and
[full decisions TSV](idiom-pronunciation-followup.tsv) check its recommendations
against MOE, Cross-Strait, original dictionaries and targeted public lookups:
309 further corrections, 1,879 retained readings, 272 remaining flags and one
excluded duplicate.
Regional evidence stays explicit; single sources are not independent certification.
Generate/check with `python scripts/resolve-idiom-pronunciation-secondary.py --write / --check`
before the main pronunciation and runtime importers.

[Remaining flagged idioms](idiom-pronunciation-flagged.tsv) is the generated
272-row subset for review: exact IDs, script forms, current pinyin, flag reasons
and notes. Of these, 259 lack usable exact source evidence and 13 retain source
discrepancies. The count fell from 293 to 282 under the single-source instruction,
then to 272 after nine verified reading fixes and the owner-approved paired
headword review and duplicate exclusion. Regenerated by the same secondary resolver; original
source pinyin remains unchanged for all remaining flagged rows.

[Round 2 supplied audit](idiom-pronunciation-audit_r2.tsv) preserves the later
282-row review unchanged. The [checked findings](idiom-pronunciation-r2-validation.md)
record exact scope/runtime validation, nine supported reading corrections, the
rejected 不系之舟 xì → jì proposal, dictionary-specific neutral-tone qualifications,
headword/classification issues and spacing checks, with source links. This
historical review preceded the ten exact imports documented below.

[Round 3 supplied audit](idiom-pronunciation-audit_r3.tsv) preserves the later
282-row version with explicit evidence-status fields. Its [checked findings](idiom-pronunciation-r3-validation.md)
compare every record with runtime and r2, verify supplied URLs and distinguish
the broken 淡泊 link, unverified aggregator conflict, exact compound references,
related-headword scope and retained regional readings. This historical check
preceded the final nine reading fixes and paired headword/pinyin import.

[Round 4 supplied audit](idiom-pronunciation-audit_r4.tsv) changes only the
citations for three rows. Its [checked findings](idiom-pronunciation-r4-validation.md)
verify the replacement ChinesePod 淡泊/澹泊 reference and direct MOE 釋卷 entry,
preserve exact source scope and identify unchanged issues. Its 282 rows match the
runtime snapshot before the final ten fixes. The subsequent owner-approved import
is bound in [round4-pronunciation-review.json](../importer/data/idioms/round4-pronunciation-review.json):
nine source-checked pinyin corrections and 严于律已/嚴於律已 → 严于律己/嚴於律己,
yǐ → jǐ on `idiom-8090`. The owner subsequently requested removing that corrected
duplicate. [Persistent import exclusions](../importer/data/idioms/import-exclusions.json)
exclude `idiom-8090` on every import and retain already-correct `idiom-649` with
unchanged meaning/rank; the original row stays in the source audit. Original
review TSVs remain unchanged; regional alternatives and unsourced current readings
are retained.

[Meaning-pill frontend handover](meaning-presentation-frontend-handover.md) is the
frontend entry point, with a [pill-terms-only list](meaning-pill-terms.json), shared
rendering rules, customization points and acceptance checks.

[Universal meaning presentation audit](parenthesized-meaning-label-review.md),
[full TSV](parenthesized-meaning-label-review.tsv) and
[occurrence ledger](parenthesized-meaning-label-review.json) replace the limited
81-label review. The audit applies the shared browser policy to every catalogue
meaning, all readings, vocabulary meanings and stored sentence translations,
including nested parentheses and unparenthesized grammatical explanations.
Exact source pointers, readings, text offsets and SHA-256 checksums stay offline.
Generate/check with `node scripts/audit-meaning-presentation.mjs --write / --check`.

[Stroke-name frontend handover](stroke-names-frontend-handover.md) and
[machine-readable bindings](stroke-names-frontend-handover.json) document the
implemented shared frontend integration, original-source priority, fallback-only
2>1 ordering, display states, current coverage, acceptance examples and checks.

[Longer-name priority inventory](stroke-name-longer-priority-review.md),
[spreadsheet](stroke-name-longer-priority-review.csv),
[full evidence](stroke-name-longer-priority-review.json) and
[visual review](stroke-name-longer-priority-review.html) gather 1,151 mixed-length
positions across 658 glyphs. The original 1,131 single-winner decisions and 20
additional longest-label ties remain separate. Choices at that snapshot and
reference comparisons are offline review evidence. The app now uses length only
to order explicitly estimated fallback alternatives; original sources retain priority.

[Smaller stroke-name groups](stroke-name-smaller-groups-web-review.md),
[position ledger](stroke-name-smaller-groups-web-review.json) and
[spreadsheet](stroke-name-smaller-groups-web-review.csv) review 408 positions in
17 groups after the first website review. Exact glyph/count/source-order checks
and conservative Hanzi Writer direction checks guard accepted name choices.

[Stroke-name verification](stroke-name-verification.md) records the passing
stroke/data checks, immediate basic fallback behavior, repaired local production
build and TypeScript results, and historical broader-suite limitations.

[Website stroke-name review](stroke-name-web-review.md) and its
[531-position evidence ledger](stroke-name-web-review.json) check the three
requested pairs against exact traditional-character dictionary entries. Official
Taiwan and Mainland naming charts remain separately attributed type references.
Published slashes and different-order forms remain unresolved; the app imports
only supported exact-position provisional choices, keeping original alternatives.

[Complementary stroke-name import](stroke-name-import.md) records 923 recorded
complements, 892 conflicting-source versions and 535 component-derived versions.
Existing names retain priority; provisional versions and basic estimates are
marked, and every drawn stroke keeps a fallback. The
[batch review](stroke-name-review-batches.md), [visual viewer](stroke-name-review-batches.html)
and [CSV](stroke-name-review-batches.csv) group remaining name sets with exact
paths, source conventions, component contexts and checksum-scoped membership.
No batch approvals are created by grouping. The earlier missing-name/material
reports below are frozen **pre-import snapshots**, preserved as selection inputs.

[Missing stroke names: completed material collection and audit](missing-stroke-names.md),
[complete per-glyph JSON](missing-stroke-names.json), [per-record CSV](missing-stroke-names.csv)
and [current adapter baseline](missing-stroke-names-baseline.json) cover every raw
Character/Component/Radical row and family-qualified form. The 44-resource source
collection retains original bytes/checksums; exact table candidates, component
derivations, regional references, count conflicts and unavailable outlines remain
separate. Generated/checked by `scripts/audit-missing-stroke-names.mjs` and
`scripts/audit-stroke-name-materials.py`; downloads by
`scripts/acquire-stroke-name-materials.py`. No runtime or approval changes.

[Stroke-name library comparison](stroke-name-sources.md) and its
[generated coverage audit](stroke-name-source-audit.json) compare pinned cnchar,
cnchar-trad and hanzilib sources against the exact self-hosted Hanzi Writer glyphs.
Recorded entries, component-derived sequences, ambiguities and count agreement
remain distinct; this research does not change runtime naming or validate geometry.
See the [source guide](../importer/data/stroke-names/README.md).

- [Complete Characters/Components frontend handoff](glyph-completeness-frontend-handoff.md), [combined JSON](glyph-completeness-frontend-handoff.json), [combined spreadsheet](glyph-completeness-frontend-handoff.csv): raw and browsable counts, all 106 affected exact records across 67 glyphs, completed definition fixes, intentional component-only gaps, four scoped follow-ups and frontend acceptance checks. Generated/checked by `scripts/audit-glyph-completeness.mjs`; publication status is explicit.

- [Component translation/pinyin completeness](component-completeness.md), [complete JSON](component-completeness.json), [spreadsheet CSV](component-completeness.csv): all 1,843 exact Components records, raw versus rendered gaps and source-checked follow-ups. Generated/checked by `scripts/audit-component-completeness.mjs`; includes the bundled Character definition supplements without modifying app data.

- [Missing Character English definitions](missing-character-definitions.md): all 37 empty-English imported Characters tuples; 35 source-bound supplements and two reused per-reading reviews. Generated/checked by `scripts/import-missing-character-definitions.py`; original rows/readings/audio stay intact.
- [Practical English before usage notes](practical-character-glosses.md): 638 reading-specific English leads on 564 Characters across the initial usage review and its qualified-usage/reference follow-up. The initial review covers 588 usage-leading senses on 540 characters; the follow-up adds 112 leads. Original notes, other meanings/readings, compound scope and the 106 earlier definition records remain intact. Sources and reuse terms are recorded in Preferences → Licenses, credits; generate/check with the missing-definition compiler.
- [Current Character translation coverage](character-translation-coverage.md), [JSON](character-translation-coverage.json): scans all 12,461 browsable Characters / 14,469 reading rows through the actual shared adapters. No blank card/reading English; 17 explicitly unattested reading rows, uncertainty/name roles and remaining usage/reference screening candidates are listed separately. Records all 112 completed follow-up translations and verifies that they reach runtime presentation. Generate/check with `node scripts/audit-character-translation-coverage.mjs --write` / `--check`; regression tests are `scripts/audit-character-translation-coverage.test.mjs`.

[Frontend verification after 3ab2deb4](translation-sense-frontend-verification.md)
records desktop/small-screen sense checks, compatibility with primary Unihan and
related-character cards, the matching hint-reading cleanup, tests and audit caveats.

[2026-12-14 continuation](catalogue-translation-sense-continuation.md) summarizes
the full guideline review after pulling d1982092. Its
[changes-only JSON](catalogue-translation-sense-changes.json) excludes unchanged
readings and retains before/after senses plus exact per-reading sources.
The [existing-reading notice audit](catalogue-pronunciation-existing-note-candidates.json)
separates its 110 corrected targets from the complete 141-case disposition log.
Generate/check with `scripts/audit-translation-sense-changes.mjs` and
`scripts/audit-existing-reading-notes.mjs` (`--write` / `--check`).

[Translation-sense review](catalogue-translation-sense-review.json) inventories
all 3,260 reading/translation records in the added-entry audit, distinguishing
authored semantic partitions from pending records. It retains exact original
English, source-unit offsets, per-reading evidence, metadata and display order.
The [50-reading benchmark](catalogue-translation-sense-benchmark.json) compares
the frozen old heuristic with manually authored partitions, including all readings
of 和、得、当、行、了、的、着. These are AI editorial decisions, not independent
linguistic certification. Generate/check with `scripts/import-translation-senses.py`
and `scripts/audit-translation-sense-benchmark.py`; see the
[source and review guide](../importer/data/character-readings/senses/README.md).

[Incremental pronunciation audit after eadda1b3](catalogue-pronunciation-incremental-eadda1b3.json)
is the fixed snapshot of an earlier continuation: two exact Components records
(了 and 发) receive four additional reading bindings, using their already reviewed
Character meanings and sources. It records before/after pinyin, per-reading
evidence and existing audio IDs, source-report hashes, audit corrections,
validation and remaining source-coverage limits. This snapshot was derived from
the reports at commit eadda1b3 and the current generated reports; it is separate
from the cumulative expansion audit below and is not runtime data.

[Unified catalogue pronunciation additions](catalogue-pronunciation-additions.json)
contains only entries whose source-reviewed additional readings and corresponding
meanings have been applied during the active catalogue expansion. Each record
retains original section tuples, tone-marked pinyin, qualified historical/regional
senses, exact dictionary lines or captured supplemental evidence, direct links,
source hashes and exact-reading audio bindings. The existing historical material
remains independent. The report grows as review proceeds; it is generated and
checked by `scripts/import-reading-meanings.py` and does not include unchanged or
merely unreviewed candidate records.

[Character/radical reading coverage](character-reading-coverage.md) checks all
9,575 raw Characters rows (9,536 selectable) and 214 Kangxi headings against the
pinned CC-CEDICT source, plus the actual shared multi-reading display. The
[full JSON](character-reading-coverage.json) retains exact tuples, source entries,
same-reading senses, contextual candidate flags, audio-binding availability and
existing historical-section coverage. The [focused CSV review list](character-reading-review-list.csv)
contains the remaining Characters and Radicals candidate records, with current
meanings, additional source readings/senses, scope flags and exact evidence;
Characters and Radicals retain separate record identities. Eight source-reviewed examples disclose
regional and compound restrictions. Candidate differences are not automatic
approvals or imported edits. Generate/check with
`node scripts/audit-reading-coverage.mjs --write` / `--check`; lexical augmentations
continue to use the established `readingMeanings` / `readingRevisions` convention,
while the existing Howell/Shuowen historical dataset remains independent.

[Tatoeba vocabulary-example review](tatoeba-word-review/README.md) contains all
851 existing examples with exact app/source IDs, word context, original text and
attribution, preliminary AI assessments and blank independent-review columns.
CSV, TSV and a reviewer prompt are included. These findings do not approve or
modify app content; generate/check with `scripts/export-tatoeba-word-review.py`.

The [shared-corpus lexical expansion](spoken-frequency/word-expansion.json) imports
1,176 missing forms / 1,412 exact dictionary tuples ranked in the top 10,000 in
both sources before further example work. The [500 new Tatoeba candidates](tatoeba-word-review/review-500/README.md)
prioritize those new words; 445 returned Pass rows are now published after
application review and 55 are held (see [the audit](tatoeba-word-review/review-500/import.json)). The separate
[Pass-only example import](tatoeba-word-review/import.json) publishes the original
574 unchanged Pass rows plus 60 earlier new Pass examples; other proposals stay offline.

[Spoken-frequency rankings and statistics](spoken-frequency/README.md) contain
independent SUBTLEX-CH and Chipola character/word rankings, full source comparison
CSVs, exact app-record bindings and cumulative corpus coverage. Start with the
[comparison report](spoken-frequency/comparison.md); regenerate/check with
`python scripts/build-spoken-frequency.py --write` / `--check`.

[Component meaning audit](component-meaning-audit.json) checks all 1,843 Components
records through the shared frontend adapters. Of 223 recorded script pairs, 148 already
match and ten receive the existing reviewed normalization. There are no additional
article/punctuation/word-order-only candidates under its stated comparison method.
Forty-four pairs need sense-level review; other cases have contextual, pronunciation or
component-description restrictions. The report also records all grouped cards and three
additional same-reading family candidates (尢/尣, 巛/川, 聿/肀), whose differing definitions
must not be merged merely because they share a family. No exact glyph has a different
imported meaning between its Characters and Components rows. Reproduce with
`node scripts/audit-component-meanings.mjs --write` or verify with `--check`.
This is an audit only; no meanings, readings, identities or runtime rules were changed.

[Character meaning normalizations](character-meaning-normalizations.json) records 73
explicit gloss decisions, five deferred supplied pairs, and an exhaustive inventory of
current differing same-reading script associations. It distinguishes exact retained
hexagram/element annotations from added lexical senses and contextual relationships.
Generated by `scripts/import-character-meaning-normalizations.py` from the
[preserved audit and source-bound review](../importer/data/character-meanings/README.md);
the app loads only the separate runtime sidecar.

Keep standalone audit, notes, and report JSON files here unless application loading code reads them at runtime. Inputs required to regenerate datasets belong under `importer/data/`, including source reviews used by importers; see [the importer data guide](../importer/README.md). Generated runtime data stays in its existing data location.

[Graphical relationship candidate audit](graphical-relationships-audit.md) and its
[complete occurrence inventory](graphical-relationships-audit.json) review all 435
browser-index parts (82 numbered + 353 Unicode), retaining the supplied 30-row
Tier 1 proposal separately as a sample. Exact Unihan definition/variant evidence,
BabelStone substitutions/structures, CC-CEDICT entries and historical source
contexts are recorded separately from approval. Both parent Hanzi and direct-G
trees retain nested contextual radical accounting, parent dictionary assignments
and exact radical heading/form usage, preventing residual identity inference.
The [unapproved queue](../importer/data/components/graphical-relationships-review.json)
also lists all 122 pinned BabelStone definitions separately from historical/phonetic
claims. Generate with `python scripts/review-graphical-relationships.py --write` or
verify with `--check`. Source mentions never approve relationships; no runtime
records, identities, readings, source trees or geometry change.
The owner-supplied verification/content posts are separately attributed in the
[reviewer-notes input](../importer/data/components/graphical-relationships-reviewer-notes.json).
The report distinguishes the earlier verification baseline from current
dispositions and adds contextual cautions, complete role-labeled form references
and explicit simplification-table evidence gaps.
Howell-first historical preference preserves Shuowen's separate account. Automated
reference-set differences are screening flags; the
[source-bound passage comparisons](../importer/data/components/graphical-relationships-source-conflicts.json)
document reviewed interpretation differences separately, without treating either
source as verified history or changing dictionary/graphical identities.

[Structural variant validation](graphical-variant-validation.md) and its
[exact-case JSON](graphical-variant-validation.json) evaluate every browser-index
part/parent case through the current runtime adapters, including approved, combined,
etymology-only, radical-only, stand-in and unresolved outcomes. The run uses original
checksum-pinned Hanzi Writer 2.0.1 geometry bytes in a temporary external cache and
the unchanged local public source files. It independently checks live-tree approval
bindings and compares the structure leg with STRUCTURAL_VARIANTS.md. These reports
measure current implementation coverage and rule discrepancies; they do not create
approvals, repair runtime behavior or verify historical claims. Generate/check with
`node scripts/validate-graphical-variants.mjs --geometry-dir <cache> --write` / `--check`.
Prepare the cache using `scripts/prepare-graphical-validation-cache.py`.

The [character reading audit](character-reading-meanings-audit.md) and its
[JSON evidence](character-reading-meanings-audit.json) cover all 75 explicitly
multi-reading Characters records, now all with source-backed dispositions.
Specialist geographical-name and lexicographic sources resolve 崾 while preserving
both original readings and disclosing regional overlap. Generated and checked by
`scripts/import-reading-meanings.py` from the preserved
[review and source inputs](../importer/data/character-readings/README.md);
not loaded by the app. The explicit 伲 pronunciation reconciliation preserves its
original Unihan tuple and documents why the card prefers dictionary `nì / nǐ`.
The 剖 correction preserves imported `pǒ` while presenting dictionary `pǒu`
with the existing exact syllable recording and the same meaning as `pōu`.

Shuowen review exports and supplied originals in this directory stay local and uncommitted. The checksum-bound copies required for regeneration are versioned under [translation review inputs](../importer/data/etymology/translations/review/README.md).

| File | Use |
| --- | --- |
| [hsk-level1-5-official-id-crosscheck-validation.md](hsk-level1-5-official-id-crosscheck-validation.md), [complete validation/mappings](hsk-level1-5-official-id-crosscheck-validation.json) | Independent check of all 1,092 supplied JSON remaps and all 3,600 runtime entries. Corrects two Markdown ID typos, distinguishes five Level 3 data defects from the official 白 POS-scope revision, records the 小朋友 recording-reading disagreement and inventories lesson-binding migration needs. Generated/checked by `python scripts/review-hsk-level1-5-ids.py --write` / `--check`; no study data changes. |
| [hsk-level1-5-official-id-crosscheck.md](hsk-level1-5-official-id-crosscheck.md), [JSON mapping](hsk-level1-5-official-id-crosscheck.json) | Read-only cross-check of all 3,600 Levels 1–5 entries (IDs `1–3600`) against the active `chinesetest.cn` official syllabus PDF (`新版HSK考试大纲1219.pdf`, HTTP `Last-Modified: Fri, 30 Oct 2026 08:04:38 GMT`): exact 1-to-1 headword+pinyin bijection within every level, `2,508` exact ID matches, `1,092` within-level ID shifts, `3` Level 1 pinyin diffs, `2` Level 4 homograph-tag diffs, and `6` `syllabus_pos_zh` diffs. No runtime or handoff files modified. |
| [hsk-level6-0.1.0-sentence-review.md](hsk-level6-0.1.0-sentence-review.md), [item-level TSV](hsk-level6-0.1.0-sentence-review.tsv) | Written/conversational sentence review for draft [HSK Level 6 (`0.1.0`)](../importer/hsk/hsk3_level6_0.1.0.json): length, register, sense-match, duplication, content hygiene, and mechanical pinyin checks across all 1,800 entries / 3,600 examples. |
| [hsk-level6-0.1.0-suggested-replacements.md](hsk-level6-0.1.0-suggested-replacements.md) | Validation report limited to the other reviewer's explicit replacement wording and alternative constructions: 25 current examples, assessments and complete candidate replacements with proposed pinyin and English. Decisions remain pending; no source JSON changes. |
| [hsk-level6-0.1.0-suggested-replacements-review.md](hsk-level6-0.1.0-suggested-replacements-review.md) | Validation review of `hsk-level6-0.1.0-suggested-replacements.md` (covering the 4 marginal items) plus 44 verified new candidate replacements for critical wrong-sense, grammar/typo, and unsuitable corpus blockers in `hsk3_level6_0.1.0.json`. |
| [hsk-level6-0.1.0-round2-validation.md](hsk-level6-0.1.0-round2-validation.md) | Follow-up check of the 4 notes and 44 new candidates: source bindings, structural checks, a required factual correction for 结果, wording choices, pinyin consistency and complete alternatives for owner validation. No vocabulary or reviewer-file changes. |
| [hsk-level6-1.0.0-build.md](hsk-level6-1.0.0-build.md), [audit JSON](hsk-level6-1.0.0-build.json), [before/after TSV](hsk-level6-1.0.0-example-changes.tsv) | Generated by `python scripts/build-hsk-level6-release.py --write` / `--check`: 69 accepted replacements, 635 additional contextual rewrites and 17 pinyin-only fixes. All 693 originally flagged examples replaced; exact lexical fields preserved. Includes complete change evidence, checksums and review limits. |
| [hsk-level6-1.0.0-import.json](hsk-level6-1.0.0-import.json), [font audit](hsk-level6-1.0.0-fonts.json) | Level 6 application import: 1,800 words, 3,600 examples, two 900-entry parts (4.87 MB and 5.00 MB), exact source/reading checks and preservation of other levels. Records one U+00AD normalization, output checksums, dictionary/corpus attribution and public font-slice verification. Reimport: `node scripts/import-hsk-level6.mjs --write`; font generator: `scripts/extend-vocabulary-fonts.py`. |
| [hsk-level7-0.0.1-official-source-audit.md](hsk-level7-0.0.1-official-source-audit.md), [JSON audit](hsk-level7-0.0.1-official-source-audit.json), [Level 6 numbering crosswalk](hsk-level6-official-numbering-crosswalk.tsv) | Direct official-PDF extraction of all 5,600 shared 7–9 vocabulary entries. Confirms the existing Level 6 release matches its earlier official PDF exactly; the currently linked PDF retains all 1,800 headword/reading/POS tuples but renumbers 850. Generated by `python scripts/prepare-hsk-level7.py --write` / `--check`; no runtime migration. |
| [hsk-level6-1.0.1-numbering.json](hsk-level6-1.0.1-numbering.json), [runtime import audit](hsk-level6-1.0.1-import.json) | Owner-approved official-ID migration: 850 updated HSK indices, 950 unchanged; all record UUIDs, order, 3,600 example IDs/content and 1,313 uploaded word recordings preserved. The versioned audio manifest retains recording identities and the original upload map. Rebuild with `scripts/reconcile-hsk-level6-numbering.py`, import with `scripts/import-hsk-level6.mjs`, validate with `scripts/validate-hsk-level6.mjs`. |
| [pronunciation-recording-audit.md](pronunciation-recording-audit.md), [JSON evidence](pronunciation-recording-audit.json) | Current character-reading labels, Sound chart labels, word/source readings, Level 2–5 exclusion checks and exact form-reference audio requests. Generated/checked by `node scripts/audit-pronunciation-recordings.mjs --write` / `--check`. Eleven Level 1 source-metadata review candidates; no acoustic or listening certification and no application-data corrections. |
| [pronunciation-recording-external-review.md](pronunciation-recording-external-review.md), [structured decisions](pronunciation-recording-external-review.json) | Owner-requested external dictionary/phonology cross-check of all 11 candidates: four priority clip checks, four attested pronunciation variations, two tone-sandhi cases and one alternate-reading coverage issue. Source URLs and exact entry IDs retained, with the input audit hash. No listening certification or runtime corrections. |
| [lessons-3.6.1-import.json](lessons-3.6.1-import.json) | Corrected four-package import: all 65 lessons, 574 exact HSK bindings, stable activity/progress identities and 146 supplied three-line patterns, with source/file hashes. |
| [lesson-measure-words-import.json](lesson-measure-words-import.json) | Measure Words lesson package import: source and file hashes, 245 entries in seven named groups, five patterns, and unchanged saved-progress identities. |
| [conversational-final-import.json](conversational-final-import.json), [vocabulary coverage](conversational-final-vocabulary.md) | Current final study banks: all 817 source IDs included exactly once across the existing 17 Conversational Mandarin topic lessons, with exact study text, source hashes and time anchors. Reports all 207 source vocabulary entries' exact-form library coverage and lists the 102 without library words; all remain in the course. Generated/checked by `scripts/import-conversational-final.py`. |
| [Frontend_Migration_Report_Core_v3.6.0.md](Frontend_Migration_Report_Core_v3.6.0.md) | Exact owner-supplied migration handoff; applies to corrected Core/HSK v3.6.1 and Other Lessons v3.6.0. No frontend code changed by the import. |
| [lessons-3.6.0-validation.json](lessons-3.6.0-validation.json) | Historical failed audit, resolved by v3.6.1. The superseded v3.6.0 packages: 65 schema-valid lessons and exact dictionary/progress checks, with missing catalog-reference identities listed for source correction. No runtime writes. |
| [lessons-3.4.0-import.json](lessons-3.4.0-import.json) | Current Core v3.4.0 / coverage v1.1.5 import: exact source bytes, backward-compatible general schema, 65 active lessons, two curricula, 574 HSK bindings and five CMX-bound usage notes. |
| [lessons-3.4.0-source-cleanup.json](lessons-3.4.0-source-cleanup.json) | Owner-removed uploads/Markdown: checksums and original Git revision. |
| [lessons-3.3.2-import.json](lessons-3.3.2-import.json) | Historical Core v3.3.2 / conversational coverage v1.1.4 import: 20 Core files, 19 supplied lessons, 65 active lessons, both curricula, exact dictionary/catalog checks, preserved progress identities and checked expression/crosswalk/marker references. |
| [lessons-3.3.2-source-cleanup.json](lessons-3.3.2-source-cleanup.json) | Superseded v3.3.1 source ZIPs and Markdown audits; checksums and recovery revision in Git history. |
| [lessons-3.3.1-import.json](lessons-3.3.1-import.json) | Historical Core/Other Lessons import: source and per-file checksums, 20 Core files, 17 lessons, exact dictionary/catalog checks, 63 validated active lessons and stable progress/curriculum identities. |
| [lessons-3.3.1-source-cleanup.json](lessons-3.3.1-source-cleanup.json) | Owner-requested removal of 11 superseded ZIPs and 10 obsolete upload Markdown files; exact checksums and recovery revision in published Git history. |
| [character-variants-42-lexical-notes.json](character-variants-42-lexical-notes.json) | Extracted lexical examples for offline review. |
| [character-variants-42-lexical-web-audit.json](character-variants-42-lexical-web-audit.json) | Evidence report for those examples; [readable summary](character-variants-42-lexical-web-audit.md). |
| [hsk3_topics_v2_migration_report.md](hsk3_topics_v2_migration_report.md) | Owner-supplied v2 classification migration report, preserved byte-for-byte; companion [change list](hsk3_topics_v2_migration_changes.csv). These are editorial assignments, not independent linguistic certification. |
| [hsk-topics-v2-import.json](hsk-topics-v2-import.json) | Verified Level 1–4 reimport: 2,000 entries, 22 parent topics, 25 subtopics, per-level classification counts and exact content/recording/identity preservation checks. |
| [character-hsk-examples-audit.json](character-hsk-examples-audit.json) | Reproducible current HSK vocabulary and HSK/conversational lesson sentence coverage, exact source hashes/pointers, four lesson gap fills and remaining character list. Generated by `python scripts/build-character-hsk-examples.py --write`; checks use `--check`. Text occurrence is not proof of the target reading/sense or native-speaker review. |
| [tatoeba-positive-inventory.md](tatoeba-positive-inventory.md), [JSON audit](tatoeba-positive-inventory.json) | Official `cmn` snapshot: exact OK vs +1 marks/overlap, exclusions and stale marks, direct-English/pinyin coverage, possible additional exact characters and audio-count/licence audit. Generated by `python scripts/prepare-tatoeba.py --filter --write`; source hashes and positive-only working sets live in [the importer collection](../importer/data/tatoeba/README.md). No linguistic/AI certification or app import. |
| [tatoeba-translation-review.tsv](tatoeba-translation-review.tsv) | Minimal external-review handoff: exactly `id`, `character`, `sentence`, `translation`, one representative candidate for each of 1,224 currently uncovered exact Characters records. Only eligible positive Mandarin and directly linked English without holds; candidates prioritize OK tags, positive English marks, self-reported native Mandarin ownership and shorter text, never a generated quality score. Stable ID `tatoeba:<Chinese sentence ID>:<English sentence ID>:U+<character code point>` preserves exact matching for reviewer feedback. Text/translation remain unchanged and unapproved. Generated by `python scripts/export-tatoeba-translations.py`; `--check` verifies it. |
| [Chinese + English review Batch 1](tatoeba-chinese-english-review-01-ok.tsv), [Batch 2](tatoeba-chinese-english-review-02-positive.tsv), [reviewer guide](tatoeba-chinese-english-review-guide.md) | First-candidate priority batches: 375 exact-OK rows first (220 distinct Chinese texts), then 849 positive-rating-only rows. Same four columns/IDs/text as the full handoff, ordered by recorded character frequency. The guide explicitly requests Chinese naturalness/grammar and English fidelity review, with character-context flags and separate Chinese/English outcomes. Generated/checked by `scripts/export-tatoeba-translations.py`; nothing is approved or imported. |
| [Tatoeba teaching-example selection](tatoeba-example-import.md), [input hashes/counts and held candidates](tatoeba-example-import.json) | Short Pass-only selection from 1,224 reviewed candidates, with suitable exact-target alternatives and separately checked complete bilingual excerpts. Retains full source attribution, parent review IDs and span checks. Unresolved/long/template cases stay offline; remaining gaps are explicit. Generated with `scripts/import-tatoeba-examples.py`; runtime data stays separate from catalogue and vocabulary records. |
| [hsk-level1-lessons-3.2.0-import.json](hsk-level1-lessons-3.2.0-import.json) | HSK1 lesson package: 21 stable lessons, 33 revised card examples, three synchronized quizzes, all 300/600 word/example matches and unchanged teaching plans/course/other collections. |
| [hsk-level2-lessons-import.json](hsk-level2-lessons-import.json) | HSK Level 2 lesson import (Rev. 2 package): checksum, per-lesson introduced/reviewed entry IDs, examples matched to the word cards (no corrections) and required/optional tasks for all 25 lessons. |
| [lesson-core-3.2.0-import.json](lesson-core-3.2.0-import.json) | Exact hashes of the 19 owner-supplied Core Project Sources and schema checks for all 38 active lessons plus two curricula. |
| [hsk-level1-lessons-classification-changes.csv](hsk-level1-lessons-classification-changes.csv), [hsk-level1-lessons-source-example-discrepancies.json](hsk-level1-lessons-source-example-discrepancies.json) | Original supplied audits, preserved byte-for-byte. The entry 36 pinyin discrepancy is already resolved in runtime vocabulary and lesson data; raw vocabulary handoff stays unchanged. |
| [hsk-level4-1.1.1-import.json](hsk-level4-1.1.1-import.json) | Level 4 sentence-only revision: 43 revised examples across 38 entries, 1,957 retained example IDs, 797 preserved word recordings and idempotent reimport checks. |
| [hsk-level3-1.1.2-import.json](hsk-level3-1.1.2-import.json) | Level 3 v1.1.2: 23 revised examples across 21 entries, 977 retained example IDs, 443 preserved word recordings and idempotent reimport checks. |
| [hsk-level2-1.1.1-import.json](hsk-level2-1.1.1-import.json) | Level 2 sentence-only revision: 25 updated examples, 10 new sentence texts, 390 retained example IDs, 166 preserved word recordings, and idempotent reimport checks. |
| [hsk-level1-1.7.1-import.json](hsk-level1-1.7.1-import.json) | Level 1 v1.7.1: 33 revised examples across 32 entries, 276 word recordings and 567 unchanged example IDs preserved. |
| [hsk-level5-1.0.5-fonts.json](hsk-level5-1.0.5-fonts.json) | Public font-slice URLs, checksums and locally verified coverage for the two new example characters (灌, 骤) in both vocabulary font families. |
| [hsk-level5-1.0.5-import.json](hsk-level5-1.0.5-import.json) | Level 5 v1.0.5: 190 revised examples, 69 revised meanings, all 1,306 word recordings preserved; compact output is 7,515,284 bytes, below 10 MB. |
| [hsk-level5-1.0.1-import.json](hsk-level5-1.0.1-import.json) | Level 5 v1.0.1: 1,600 stable terms, 30 revised meanings and 3,200 rewritten draft examples, with source verification limits retained. |
| [hsk-level1-5-example-fonts.json](hsk-level1-5-example-fonts.json) | Additional public font slices selected and verified locally for the updated example text; no vocabulary text sent in requests. |
| [hsk-level5-import.json](hsk-level5-import.json) | Initial Level 5 terms-only import: 1,600 draft records, source checksum and verification limits; 3,200 draft examples deferred. |
| [missing-audio-import.json](missing-audio-import.json) | Per-file supplemental audio report after official-ID migration: all 318 supplied clips (307 word-referenced, 19 character-referenced, 8 shared), exact and listening-review outcomes, CDN URLs and exact record references. Attaches 8 exact + 196 reviewed words, standalone 哇 wa and 25 yán replacements; 21 mismatched words and non-neutral 呀 remain unattached. Generated by `scripts/import-missing-audio.py --write --report`. |
| [missing-audio-v2-import.json](missing-audio-v2-import.json) | Second round: all 79 clips with automatic transcripts, pinned source/sandhi screening, exact references, 25 selected word attachments and unresolved holds. Source/ASR screening is not native-speaker listening or acoustic tone certification. Generated by `scripts/import-missing-audio-v2.py`; original package metadata lives in `importer/data/missing-audio/v2/`. |
| [missing-audio-v2-review.md](missing-audio-v2-review.md), [CSV](missing-audio-v2-review.csv), [JSON](missing-audio-v2-review.json) | Owner-requested reassessment of all 40 held words and three character-reading slots: 37 neutral/citation conflicts, three other word ambiguities, exact source-index checks and per-candidate transcripts/checksums. No new attachments; native-speaker listening remains required. Markdown is the readable report, CSV lists 50 candidate references, JSON retains all 79 clips and decisions. |
| [hsk-level6-audio-package.json](hsk-level6-audio-package.json) | Verified external Level 6 CDN-upload package: 1,313 matched entries, 1,311 unique MP3s, 51 reading mismatches, 436 missing words, and external ZIP checksum. Generated from `hsk3_level6_0.1.0.json`; no Level 6 audio attached. |
| [hsk-level5-audio-package.json](hsk-level5-audio-package.json) | Verified external CDN-upload package: 1,306 matched entries, 1,304 unique MP3s, 42 reading mismatches, 252 missing words, and ZIP checksum. Its audio is now attached; see [hsk-level5-audio.md](hsk-level5-audio.md). |
| [hsk-level5-fonts.json](hsk-level5-fonts.json) | Public font-slice URLs, hashes and locally verified coverage for 431 additional Han glyphs in both vocabulary families. |
| [hsk-level1-import.json](hsk-level1-import.json) | Initial Level 1 replacement counts, input checksums, preserved recording/identity checks and source verification limits; [compatibility summary](hsk-level1-import.md). |
| [hsk-level2-import.json](hsk-level2-import.json) | Initial Level 2 replacement: 200 entries, 400 styled examples, 200 retired legacy example IDs, shared topic checksum and source verification limits; [compatibility summary](hsk-level2-import.md). |
| [hsk-level5-audio.json](hsk-level5-audio.json) | Level 5 exact word/reading audio coverage: 1,306 attached, 42 reading mismatches, 252 missing; [audit and upload state](hsk-level5-audio.md). |
| [hsk-level4-audio.json](hsk-level4-audio.json) | Level 4 exact word/reading audio coverage; [audit and upload state](hsk-level4-audio.md). |
| [hsk-level3-audio.json](hsk-level3-audio.json) | Level 3 exact word/reading audio coverage; [audit and upload state](hsk-level3-audio.md). |
| [hsk-level2-audio.json](hsk-level2-audio.json) | Exact word/reading audio coverage and pending CDN uploads; [source audit and Lovable handoff state](hsk-level2-audio.md). |
| [etymology-association-audit.json](etymology-association-audit.json) | Generated Howell/Shuowen associations, English draft coverage/uncertainty counts, unmatched/duplicate headwords, contextual review targets and BabelStone exclusions; [review guide](etymology-association-audit.md). No historical interpretation or English draft is marked verified. |
| `shuowen-english-review.txt` (local) | Single UTF-8 review handoff for all 9,833 drafts: one entry per line, blank lines between entries, clearly labeled key / Chinese headword + original explanation / English draft separated by `    \|\|    `. Includes uncertainty markers and full source notices. Generated by `python scripts/export-shuowen-review.py`; reviewers retain exact keys. Not loaded by the app or imported as approved corrections. |
| `shuowen-review-handoff.zip` (local) | User-supplied partial review. The importer preserves an exact-byte copy with checksums under [translation review inputs](../importer/data/etymology/translations/review/README.md), applies the corrected English copy, and keeps the 28 Chinese readings separate from the original source. |
| `shuowen-still-uncertain-only.zip` (local) | User-supplied 884-entry follow-up subset; six English edits, no cleared flags at that stage. Its 15 omitted cases were subsequently resolved explicitly in the full v2 file. Preserved with its own manifest under the translation review inputs. |
| `shuowen-english-uncertainty-reviewed-v2.txt` (local) | Complete supplied 9,833-entry v2 working copy. Adds 11 English edits and explicitly resolves 15 uncertainty flags; 884 remain. Preserved byte-for-byte with a full-file hash and checked against the subset. |
| `shuowen-884-external-verification-v3.zip` (local) | Supplied v3 case register/evidence and complete master: 222 cases reported checked, 166 English revisions, 109 flags cleared, 775 remaining. Preserved and validated under translation review inputs. |
| `shuowen-remaining-uncertain-v3.txt` (local) | Exact remaining-775 subset from the supplied v3 ZIP, checked against its complete master and extracted for further review. Its Chinese is the review working edition; it is not a replacement of the imported original. Not read by the app. |

The exception is [public/data/radical_variant_etymology_audit.json](../public/data/radical_variant_etymology_audit.json): `src/components/tutor/radical-variant-etymology.tsx` fetches it lazily for variant details. It also supplies the offline contextual-identity importer and its provenance tests, so its public URL remains unchanged.

Files such as `character-variants-v1.4.0.json` contain runtime associations and notes, and the enrichment sidecars contain runtime annotations. They remain in the data directories; descriptive fields inside a loaded dataset do not make the whole dataset an offline report. Historical provenance filenames in source datasets remain recorded text rather than new fetch URLs.

## Levels 1-5 official-numbering migration

[Migration report](hsk-level1-5-official-numbering-migration.md),
[source/audio build audit](hsk-level1-5-official-numbering-migration.json) and
[runtime import audit](hsk-level1-5-official-numbering-import.json) record the
owner-approved migration of all 3,600 entries, 1,092 changed official IDs,
POS/example corrections and preserved UUIDs/audio/lesson bindings.

## Shared Levels 7-9 examples

The [sentence review](hsk-level7-0.0.1-sentence-review.md) records whole-list
mechanical checks, targeted language corrections and remaining source cautions.
The [sentence validation](hsk-level7-0.0.1-sentence-validation.json) records all
5,600 examples, styles, alignment results and handoff size/checksum. Examples
remain editorial drafts and English word meanings/classifications remain pending.

[Current app-reference audit](hsk-current-app-references.md) and [machine results](hsk-current-app-references.json) verify all runtime HSK identities, current lesson/course/manifest labels and removal of app historical-ID fields.

## Shortened HSK examples

[Replacement report](hsk-short-sentence-replacements.md),
[source build](hsk-short-sentence-release.json),
[runtime validation](hsk-short-sentence-validation.json) and
[lesson sync](hsk-short-sentence-lessons.json) cover all 32 over-ceiling examples,
new versioned sources and preservation checks. Counts include punctuation;
written examples of 17-20 characters remain unchanged.

## Example-sentence pinyin spacing

[Pinyin spacing review](pinyin-spacing-review.md) lists the 91 example sentences where

[pinyin-spacing-corrections.md](pinyin-spacing-corrections.md) holds the proposed corrected pinyin for the mis-spaced sentences, awaiting owner approval; nothing is applied until approved.
grouping words by the recorded pinyin spaces leaves more loose characters than the
vocabulary alone would; about half look like mis-spaced recorded pinyin to correct at the
source. Word grouping reads these spaces through `src/lib/phrase-pinyin-align.ts`.

[Source-only etymology variants: historical-status audit request](etymology-variant-historical-audit.md)
lists all 248 source-only variant forms and their 260 exact record links with empty
verdict/evidence columns for an external reviewer; no generator, filled in by hand.
The app may label a form "Historical variant" only from a verified row.
