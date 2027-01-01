# Importers and font builders

`python scripts/check-css-controls.py` checks computed focus, border, loading-card
spacing/corners and checklist hover styles in the published CSS at narrow/wide
widths and in light/dark themes. Run `npm run build` first; the script discovers
Chrome/Edge or accepts `--browser PATH` / `CHROME_BIN`. `--css PATH` selects a build.
It uses temporary DOM fixtures without app data or additional Python packages.
The companion `src/test/css-tokens.test.ts` rejects required CSS variables without
a stylesheet declaration or a documented runtime owner.

`python3 scripts/self-host-google-fonts.py prepare|install|check --cache /tmp/tutor-font-self-host`
mirrors every runtime Google WOFF2 onto the Lovable CDN, removes the root Google
stylesheet and verifies exact source/license bytes and installed ranges. See
[self-hosted fonts](../public/fonts/self-hosted/README.md). It changes hosting
only, not glyph designs; self-hosting alone is not offline support.

`python3 scripts/build-style-font-coverage.py --source-dir /tmp/style-fonts
--output-dir /tmp/style-build [--check]` builds/checks the shared style-matched
sans and print Extras subsets, reusing the existing exact subset generator.
Original sources, Google range snapshots, licenses, manifests and asset pointers
are documented in [style coverage](../public/fonts/style-coverage/README.md).
The separate [original WenKai builder](../public/fonts/wenkai-coverage/README.md)
continues to own handwritten coverage; neither builder changes catalogue data.

`python scripts/import-word-reference-characters.py --write` / `--check` fills
147 exact character-card gaps in the meaning-reference Words expansion and its
newly cited contexts. It preserves prior rows/IDs/audio/geometry, binds Unicode,
CC-CEDICT and dictionary evidence, and keeps 54 English drafts unreviewed. Two
Cantonese context Words records retain empty Mandarin pinyin. See the
[batch guide](../importer/data/vocabulary-references/characters/README.md) and
`python scripts/import-word-reference-characters.test.py`.

`python scripts/audit-babelstone-stroke-candidates.py --write` / `--check`
generates the [offline BabelStone stroke-candidate audit](../reports/babelstone-stroke-candidates/README.md)
and the separate [inferred-order runtime handoff](../public/data/INFERRED_STROKE_ORDERS.md)
for the frontend agent. The latter includes 123 inferred geometry assets
with actual paths and medians for native Draw/Trace/Recall, exact-ID orders,
inference notes and parent bindings. Catalogue count differences are disclosed
as derived-form warnings. Native renderer/quiz check:
`node scripts/inferred-stroke-practice.test.mjs` (246 Trace/Recall rounds).
It checks exact standalone availability, every direct-G parent occurrence,
record kind/family selection, original geometry/tree bindings and independently
inspected stroke boundaries. The 𠂆 test case preserves the distinct 厂 source
label and holds 戶's ambiguous boundary. No catalogue or recorded-geometry edits, standalone
path synthesis or derived-parent chaining occurs. Tests:
`python scripts/audit-babelstone-stroke-candidates.test.py`.

The same generator calls `scripts/source_derived_strokes.py` for the separate
[source-attested construction audit](../reports/source-derived-strokes/README.md):
69 repeated forms and 冇's stroke removal, with exact source-entry/text bindings
and reviewed layouts. Repetitions use the owner's top-to-bottom, left-to-right
part order. Each part reuses original recorded paths under a positive affine
transform; derived geometry never supplies another derivation. Test with
`python scripts/source-derived-strokes.test.py`. These are a separate proof
route and never claim direct-G target occurrences in the source glyphs.

`python scripts/import-wiktionary-gap-characters.py --write` / `--check` imports
the [frozen 2,311 Wiktionary-related gaps](../importer/data/wiktionary-character-expansion/README.md)
using the existing exact-row addition adapter. Per-reading English remains
source-bound; unpartitioned multi-reading glosses retain an independent source
primary. Earlier imports preserve later additions and all original recordings.
Test: `python scripts/import-wiktionary-gap-characters.test.py`. Its one-time
`--prepare-reading-comparison` retains the old Unicode source and freezes the
expanded comparison snapshot. Refresh IDs, source routing, Finder and coverage
audits afterward. `import-wiktionary-character-fonts.py --write` / `--check`
checks 25 licensed, renamed, demand-loaded exact glyph subsets; rebuilding uses
the documented original sources, fonttools 4.69.1 and brotli 1.2.0.

`python scripts/audit-wiktionary-gap-lexical-sources.py --write` / `--check`
generates the [missing-character lexical-source report](../reports/wiktionary-gap-lexical-sources.md)
and available/remaining CSVs from the checked missing-entry inventory, frozen
Wiktionary subset, pinned CC-CEDICT and original Unicode 17 Unihan archive.
It includes explicit Mandarin lexical fields from held glyph-origin rows without
promoting those rows to etymology. It retains raw sound/sense tags, dictionary
locations and source lines; no runtime records or reading priorities change.
The ignored local Unihan archive must be present, or supplied with
`--unihan-archive PATH`; its archive/member hashes are verified before use.

`python scripts/audit-wiktionary-character-gaps.py --write` / `--check` generates
the [Wiktionary missing-entry inventory](../reports/wiktionary-missing-characters.md).
It reuses the glyph-note importer's exact scope gate and checksum-pinned subset,
keeps source headwords, exact link/template references and prose separate, and
cross-checks other library sections, existing Howell/Shuowen heads and recorded
lexical/frequency evidence. Run the catalogue ID exporter and glyph-note importer
with `--check` first. The audit owns reports only; it creates no lexical identity,
reading, translation, stroke binding or frontend integration.
`export-wiktionary-display-characters.mjs` is its offline Node bridge over the
shared presentation helpers: it keeps full source references separate from the
exact characters retained by current passage deduplication and display omission.

`python scripts/import-glyph-notes.py --write` / `--check` generates independent
Make Me a Hanzi **Facts** mnemonics and Wiktionary **Etymology** glyph-origin
indexes/shards from pinned offline inputs and the shared exact identity adapter.
No frontend integration or existing etymology regeneration is performed.
Test: `python scripts/import-glyph-notes.test.py`. See the
[source guide](../importer/data/glyph-notes/README.md) and
[frontend handoff](../reports/glyph-notes-frontend-handoff.md).

`node scripts/audit-missing-etymology.mjs --write` / `--check` audits all
selectable `Characters` for completely missing etymology sources (excluding
Simplified characters that inherit Traditional notes via `inheritableCounterpart`)
and writes [missing-etymology.md](../reports/missing-etymology.md) and
[missing-etymology.json](../reports/missing-etymology.json).

`python scripts/import-character-stroke-supplements.py --write` / `--check` imports
64 count-matched Mainland (`svgsZhHans`) AnimCJK outlines and 9 provisional
`cnchar-trad`/`hanzilib` stroke-name sequences for Characters missing from Hanzi
Writer Data (including `齉`). Test: `python scripts/import-character-stroke-supplements.test.py`.

`python scripts/audit-missing-pronunciations.py --write` / `--check` reports the
13 owner-approved post-expansion reading additions and the wider Unihan reading
candidates, with exact source locators and no inferred translations. Run after
`audit-reading-coverage.mjs --write` and `audit-pinyin-character-coverage.mjs
--write`. The existing note compiler applies explicit Traditional/Taiwan primary
choices only against unchanged script fields and exact regional source notices.

`python scripts/import-pinyin-coverage-characters.py --write` / `--check` imports
the [20 exact Pinyin-gap characters](../importer/data/pinyin-character-coverage/README.md)
through the shared source compiler while preserving all earlier tuples and batches.
It reuses the chart's exact recorded syllable CDN pointers with attribution. Two
existing-character reading supplements use the regular reading importer. Rebuild
the coverage report with `node scripts/audit-pinyin-character-coverage.mjs --write`
and verify it with `--check`; no word-internal neutral tone creates a character
reading. Run `python scripts/import-pinyin-coverage-characters.test.py` for source
guard and coexistence checks.

`python scripts/import-pinyin-coverage-fonts.py --write` / `--check` maintains the
exact additional rare-glyph ranges for the existing three character styles.
Its optional `--source-font` rebuilds the tiny original-WenKai web subset from a
checksum-pinned v1.530 TTF (fonttools/brotli required). Source CSS, cmap coverage,
byte hashes and unchanged OFL license stay attached to the coverage import.

`python scripts/import-missing-app-characters.py --write` / `--check` imports the
[owner-frozen 571-character selection](../importer/data/character-expansion/README.md),
preserving all base rows and independent source data. Source-bound definitions,
per-reading meanings, script evidence and dictionary radical alternatives live in
`catalog.characterAdditions`; exact shared syllable recordings may be attached,
while source blanks/script/geometry stay preserved. The shared missing-definition
importer adds separately sourced English for all 46 new blanks. Rebuild catalogue IDs,
etymology/source-variant routing, Finder missing coverage and affected offline
audits after import. Its own check verifies exact appended tuples and source hashes.

`python scripts/audit-missing-characters.py --write` / `--check` generates the
[missing-character usage inventory](../reports/missing-character-usage.md), CSV
and checksum-bound JSON evidence. It compares exact single-character CC-CEDICT
Han headwords with selectable catalogue IDs, then audits canonical app content,
etymology source/routing/text and recorded breakdown tokens. It separates direct
gaps from prose mentions and unused source coverage, and measures current
catalogue payload sizes without modifying runtime data. First run
`node scripts/export-catalog-ids.mjs --check` to verify the shared adapter's ID export.
Its separate frequency-gap CSV includes exact corpus-ranked forms without a
CC-CEDICT headword, preserving the three source ranks/counts independently.

`node scripts/audit-meaning-presentation.mjs --write` / `--check` scans every
library translation, all recorded readings, vocabulary meanings and stored
example translations using the exact browser `meaning-presentation.ts` policy.
It generates the [full review](../reports/parenthesized-meaning-label-review.md),
pill-only term snapshot, TSV and source-bound occurrence ledger, including nested parentheses and bare
grammatical explanations. Sources are read-only; Node 22.18+ is required for
native TypeScript imports.

`python scripts/check-stroke-name-delivery.py` runs the six original stroke-name
Python generator checks, native radical generation, both complete radical/component
audits, the additional component importer and finder index checks, all five Python
suites, both Node viewer suites and the native-review rejection tests. It requires committed inputs, Python, Node
and the normal installed app dependencies for the TypeScript radical importer.
`--app` also runs the entire app test
suite, TypeScript and the production build using installed app dependencies.
`--verify-raw` additionally requires the original local website/reference archive
and checks its exact bytes and parsed names. Every selected command runs even
after a failure, and the final exit code reflects every result. Browser tests
use JSDOM storage, with Node's competing web storage disabled in all workers.

`python scripts/import-component-stroke-supplements.py --write` / `--check`
validates all 22 exact component tuples, pinned source SVGs, original Unicode
counts and recorded naming evidence. It emits eleven exact outlines, a tiny
manifest and nine provisional name versions. `--verify-raw` also reparses the
original Unicode, CNS and KanjiVG archives. Four negative source-gate tests run
with `python scripts/import-component-stroke-supplements.test.py`.
`node scripts/audit-component-stroke-names.mjs --write` / `--check` proves complete
scope coverage, validates mapped parent occurrences through the shared adapters,
and checks the actual basic fallback. Both scripts preserve original records.

`node scripts/audit-radical-variants.mjs --write` / `--check` compares all 68
family-qualified variants with current exact-glyph character occurrences through
the shared tree/raw-geometry/name/fallback adapters. It generates
`reports/radical-variant-audit.json` and `.md` from the exact reviewed decisions,
keeps other-family and alias comparisons separate, and never writes runtime names.
Add `--verify-raw` to check the additional local teaching PDF's original bytes.

`python scripts/build-stroke-name-frontend-handover.py --write` / `--check`
generates the final frontend handover and exact asset/code bindings from current
naming data. It does not execute tests or assert deployment; executed results
remain in `reports/stroke-name-verification.md`.

`python scripts/gather-longer-stroke-name-review.py --acquire` collects the
1,151-position longer-name inventory: 1,131 original single-winner proposals and
20 extra tied-longest cases. `--write` / `--check` generates an exact-position
JSON/CSV/Markdown review and an offline SVG viewer. Source comparisons preserve
current choices, discarded alternatives, geometry hashes and review status;
they do not apply changes or approvals. Runtime names are read as a checksum-bound
snapshot only. See [the input guide](../importer/data/stroke-names/web-review/README.md).

`python scripts/review-smaller-stroke-name-groups.py --acquire` collects the
408-position continuation across 17 smaller groups, reusing verified same-day
pages without replacing the first review's snapshots. `--write` / `--check`
produces the separate JSON/CSV/Markdown audit. Clear basic-direction conflicts
against the actual Hanzi Writer order reject a website sequence; compound/dot
conventions remain unassessed. Accepted choices remain provisional and imported
through the existing complementary stroke-name pipeline.

`python scripts/review-stroke-name-web-evidence.py --acquire` collects dictionary
pages for the frozen 531-position, three-pair review. `--write` / `--check` verify
committed name extracts and exact glyph/count/order compatibility offline, producing
`reports/stroke-name-web-review.json/md`. Both dictionaries must publish the same
single detailed name; source slashes and order mismatches abstain. Official naming
charts are preserved separately and animation availability never supplies a name.
Add `--verify-raw` to require and reparse the original local HTML/reference bytes.
Regression tests: `python scripts/stroke-name-web-review.test.py`.
See [the inputs](../importer/data/stroke-names/web-review/README.md).

`python scripts/import-stroke-name-supplements.py --write` / `--check` imports
complementary exact-recorded names and explicitly provisional source versions,
preserving existing records and exact outline/family bindings. The owner policy
uses conservative median direction arbitration and slash
alternatives. `python scripts/build-stroke-name-review-batches.py --write` /
`--check` produces the position-scoped review JSON/CSV/Markdown and a self-contained
SVG/HTML viewer. Both use the frozen pre-import evidence and require only Python's
standard library plus Node. Tests:
`python scripts/import-stroke-name-supplements.test.py` and
`node --test scripts/stroke-name-review-batches.test.mjs`.
See [the runtime contract](../public/data/stroke-names/README.md).

The current policy gives original recorded sources priority. Name length is used
only to order explicitly estimated mixed-length fallback alternatives; it never
validates a name or removes a shorter candidate. The earlier longer-name inventory
is historical and uses `runtime-longer-priority-snapshot.json` for reproducibility.

Complete missing-name research pipeline:
`python scripts/acquire-stroke-name-materials.py --download` preserves the bounded
44-resource collection; `--check` verifies its bytes offline.
`node scripts/audit-missing-stroke-names.mjs --write` / `--check` uses the real shared
catalogue/name adapters and geometry/tree validation to inventory exact raw records
and family selections. `python scripts/audit-stroke-name-materials.py --write` /
`--check` joins the preserved detailed-name tables, CNS, KanjiVG and donor context,
verifies PDF lengths and snapshot members, and writes
`reports/missing-stroke-names.md/json/csv`. Requires isolated hanzilib 0.0.12,
SQLAlchemy and pypdf[crypto] 7.4.0 plus Node; no app dependency changes.
See [the source guide](../importer/data/stroke-names/README.md).

`python scripts/audit-stroke-name-sources.py --write` / `--check` compares actual
cnchar 3.2.6/order/Traditional and hanzilib 0.0.12 stroke lookup results with the
self-hosted Hanzi Writer glyphs. `--download` acquires checksum-bound inputs under
[importer/data/stroke-names](../importer/data/stroke-names/README.md).
Requires Node and a separate Python environment with hanzilib 0.0.12/SQLAlchemy.
Owns only the offline JSON report; source coverage and equal counts are not
geometry validation or approval. No application dependency changes are needed.

`node scripts/import-component-presentation.mjs --write` / `--check` validates
the four owner-requested component resolutions against original component/parent
tuples and pinned CC-CEDICT evidence, exporting only the small browser presentation
subset to `src/data/component-presentation-review.json`. Never changes raw catalogue,
identities, recordings or geometry. Regression tests: `src/lib/component-presentation-review.test.ts`.

Full frontend completeness handoff: `node scripts/audit-glyph-completeness.mjs --write`
or `--check` combines the full Character and Component scans into
`reports/glyph-completeness-frontend-handoff.md/json/csv`. Tracks all affected
exact IDs, distinguishes stored component-only rows from browsable Characters,
and records release status, implementation contracts, source cautions
and frontend acceptance checks. Owns report files only. Tests:
`node --test scripts/audit-glyph-completeness.test.mjs`.

Component completeness: `node scripts/audit-component-completeness.mjs --write`
or `--check` scans the full Components library through the real adapters and
tracks raw/presented English, lexical pinyin, component names and family readings
separately. Writes only `reports/component-completeness.md/json/csv`; checks
source-bound follow-ups under `importer/data/components`. Tests:
`node --test scripts/audit-component-completeness.test.mjs`.

Missing Character English: `acquire-missing-character-definitions.py --write`
preserves dictionary evidence for the 37 empty-English imported tuples;
`import-missing-character-definitions.py --write` / `--check` validates the
review and compiles only catalogue `definitionSupplements` plus
`reports/missing-character-definitions.md`. Original rows, readings, audio and
polyphone reviews stay intact. Tests: `python scripts/import-missing-character-definitions.test.py`.
See [the review guide](../importer/data/character-meanings/README.md).

The same compiler calls `practical_character_glosses.py` for the
[practical English review](../importer/data/character-meanings/practical-glosses/README.md):
638 reading-specific leads on 564 Characters across the initial and follow-up
reviews, including the initial 81 “only used in…” senses and qualified usage,
compound pointers and selected explicit variants. It preserves original usage and complete reading maps, source-binds
compound context without importing its pronunciation, and adds
`reports/practical-character-glosses.md`. The original 106 definition records
remain intact. Repository-text fingerprints use UTF-8 CRLF-to-LF only; source
archives/HTML/JSONL response hashes remain exact. The shared catalogue adapter
and Licenses/Credits register consume this review's provenance.

`audit-character-translation-coverage.mjs --write` / `--check` scans every browsable
Character and validated reading through the shared runtime adapters and writes
`reports/character-translation-coverage.json` / `.md`. It verifies every follow-up
lead, distinguishes literal blanks and explicitly unattested meanings, and lists
naming functions and remaining usage/reference screening candidates without
asserting that all candidates lack meanings. Tests:
`node --test scripts/audit-character-translation-coverage.test.mjs`.

Run scripts from the repository root. Importer-only pinned inputs belong in [importer/data/](../importer/data/README.md); runtime outputs belong in [public/data/](../public/data/README.md) or [src/data/](../src/data/README.md). Standalone analysis outputs belong in [reports/](../reports/README.md). Read [catalog.md](../public/data/catalog.md) before changing catalogue inputs or output schemas.

| Script | Usage and output |
| --- | --- |
| `prepare-catalogue-reading-expansion.py` | Compiles explicitly selected [pronunciation expansion batches](../importer/data/character-readings/README.md) with `--write`; `--check` verifies exact headword/source/tuple bindings. Preserves dictionary qualifiers, converts recorded tone numbers, and proposes only existing exact-tone audio. Does not overwrite curated decisions. Follow with `python scripts/import-reading-meanings.py --write` to update existing runtime metadata and the single additions audit. |
| `audit-reading-coverage.mjs` | `--write` saves the full [character/radical coverage audit](../reports/character-reading-coverage.md) and JSON; `--check` verifies exact source/review checksums and current shared display. Compares every Characters row and all 214 radical headings, retains scoped candidates and existing historical-section coverage, and documents the current `readingMeanings` / `readingRevisions` augmentation convention. No application-data edits. Test with `node --test scripts/audit-reading-coverage.test.mjs`. |
| `build-spoken-frequency.py` | `--download --write` acquires checksum-pinned SUBTLEX-CH and Chipola character/word counts; `--write` generates full rankings, exact-record comparison CSVs and corpus/application coverage under `reports/spoken-frequency/`; `--check` reproduces outputs offline. Shares verified source loading/parsers with the character-only runtime importer. Regenerate reports after changes to the runtime usage JSON. Tests: `python scripts/build-spoken-frequency.test.py`. |
| `import-character-frequency-sources.py` | `--write` augments the existing `public/data/usage-order.json` with `characterFrequencySources.written/subtlex/chipola`, preserving legacy scopes and exposure fields. `--check` verifies all values and source checksums offline. The base written importer preserves the spoken sources and refreshes the written mirror. Tests: `python scripts/import-character-frequency-sources.test.py`. No frontend changes. |
| `import-word-frequency.py` | `--write` exports `public/data/word-frequency.json` with exact Vocabulary ID/form bindings and independent SUBTLEX/Chipola word ranks, counts, percentages and full-source statistics. Includes verbs/all explicit word kinds; preserves vocabulary/HSK/audio and character data. `--check` verifies all outputs/checksums offline; `--vocabulary` accepts a split directory or combined JSON fixture. Audits: `reports/spoken-frequency/word-import.md/json`; tests: `python scripts/import-word-frequency.test.py`. Regenerate after vocabulary changes; no frontend changes. |
| `import-shared-spoken-words.py` | `--prepare --cutoff 10000` freezes the owner's missing-form overlap selection; `--write` imports 1,412 exact CC-CEDICT tuples for 1,176 forms ranked <=10,000 in both sources. Preserves existing records/order, later examples/audio and exact reviewed reference-gloss prefixes; new words are unlevelled drafts without inferred POS/audio/examples. `--check` validates source bindings and records; tests: `python scripts/import-shared-spoken-words.test.py`. Reapply the English-prefix review after base imports, then regenerate frequency, coverage, variant-gloss, summary/search and public data. |
| `vocabulary_reference_glosses.py` | `--write` prepends source-bound English to 73 reference-only words, including 星系, preserving every original note and exact record/reading/source/audio/example identity. `--check` verifies application and all 168 reference-only dispositions. Review/evidence: [vocabulary-glosses](../importer/data/vocabulary-glosses/README.md); tests: `python scripts/vocabulary_reference_glosses.test.py` (LF/CRLF included). Reapply after base imports, before lesson/vocabulary summaries, public sync and word-frequency regeneration. |
| `vocabulary_meaning_references.py` | `--write` applies 1,235 exact-source word/reference-expression records to cover every multi-character reference in Vocabulary and glyph meanings, recursively, with exact attached word-reading coverage. Preserves existing records; missing word pronunciations and independent definitions stay explicit. `--check` verifies records, exact source bytes and coverage; `--check-fonts` verifies 10 fallback subsets for 821 glyphs. Tests: `python scripts/vocabulary_meaning_references.test.py` (LF/CRLF included). Reapply after base/example/pronunciation/English overlays, then regenerate variant glosses, lesson/vocabulary summaries, public mirrors and word frequency. [Source guide](../importer/data/vocabulary-references/README.md). |
| `import-conversational-final.py` | Audit by default; `--write` includes all 817 checksum-bound final study entries in the existing 17 Conversational Mandarin topic lessons. Separate vocabulary banks include every source word regardless of library coverage; explicit source-ID assignments, exact text/notes and progress IDs are validated. Updates JSON, companion review banks, editorial reports and `reports/conversational-final-*`; `--check` verifies output. Run lesson summary/public-data generators afterward. Tests: `python scripts/import-conversational-final.test.py`. |
| `audit-component-meanings.mjs` | Read-only audit using the actual shared component/script/family presentation adapters. `--write` saves only `reports/component-meaning-audit.json`; `--check` verifies reproducibility. Covers all Components records, recorded script pairs, family-card descriptions and exact same-glyph cross-section definitions. Similarity and shared families are review cues only; never edits runtime data or the reviewed gloss sidecar. |
| `import-character-meaning-normalizations.py` | `--write` compiles the separate `public/data/character-meaning-normalizations.json` sidecar and `reports/character-meaning-normalizations.json` from [explicit source-bound gloss decisions](../importer/data/character-meanings/README.md). Run `--check` after any catalogue/variant import; changed tuples or contextual associations require review. Keeps original row files, audio and geometry intact. The audit inventories every current differing same-reading pair; similarity never authorizes a merge. Tests: `python scripts/import-character-meaning-normalizations.test.py`. |
| `export-graphical-relationships.py` | `--write` compiles owner approvals in `importer/data/components/graphical-relationships-approved.json` into `public/data/graphical-relationships.json`; `--check` verifies it is current. Fails on any approval whose occurrence, tree checksum, source text hash or target row is not exact and current. Test with `python scripts/export-graphical-relationships.test.py`. |
| `classify-chengyu-topics.py` | `--write` creates the separate 8,519-row idiom topic JSON under [idioms](../importer/data/idioms/README.md), using exact Vocabulary taxonomy v2.0.0 IDs and parented subtopics. Keeps English meanings, matching evidence, editorial drafts/holds and all five exact HSK overlaps; no runtime mutations or acceptance claims. `--check` verifies regeneration; tests: `python scripts/classify-chengyu-topics.test.py`. |
| `prepare-idiom-pronunciation-secondary.py` | Rebuilds compact verbatim MOE/Cross-Strait dictionary subsets and evidence for the frozen 2,461-row review from full checksum-recorded local archives; see [sources](../importer/data/idioms/sources/README.md). Not needed for routine offline checks. |
| `resolve-idiom-pronunciation-secondary.py` | `--write` / `--check` resolves all 2,461 secondary rows using attributed dictionaries and contextual source bindings. Accepts single-source evidence, including Wiktionary; retains attested regional alternatives and flags conflicts. Produces [follow-up decisions and report](../reports/idiom-pronunciation-followup.md). Tests: `python scripts/resolve-idiom-pronunciation-secondary.test.py`. |
| `import-idiom-pronunciations.py` | `--write` / `--check` audits all 8,519 idioms and generates exact-record pronunciation corrections: CC-CEDICT first, then the source-bound secondary decisions under the owner's single-source policy. Keeps phonetic and regional evidence separate and flags unresolved records. Run the secondary resolver first. Writes the [full audit](../reports/idiom-pronunciation-audit.md) and TSV. Tests: `python scripts/import-idiom-pronunciations.test.py`. |
| `import-idioms.py` | `--write` / `--check` builds lazy `public/data/idioms.json` from the supplied idiom review, rank/topic handoffs and generated pronunciation corrections. Validates correction input hashes and exact source tuples, including persistent exact-ID duplicate exclusions from import-exclusions.json (omit idiom-8090, retain idiom-649). Rejects stale canonical tuples and remaining duplicate simplified headwords; preserves retained IDs, meanings, ordering and frequency metadata. Run the pronunciation generator first after source changes. |
| `populate-chengyu-english.py` | `--write` fills only missing English in the owner's 8,519-row idiom TSV and creates a complete pronunciation list with supplied pinyin, separate sourced alternatives, recording links, provenance and checksum audit under [idioms](../importer/data/idioms/README.md). Preserves all 105 supplied translations and all other cells/IDs/order. New English and recording matches remain unreviewed; no runtime data changes. `--check` checks regeneration; tests: `python scripts/populate-chengyu-english.test.py`. |
| `import-reading-meanings.py` | Apply the complete source-reviewed multi-reading inventory under [character-readings](../importer/data/character-readings/README.md): `--write` updates catalogue `readingMeanings` and explicit `readingRevisions` metadata and generates the complete reading audit JSON/Markdown under `reports/`; `--check` verifies hashes, exact original tuples, source-bound pronunciation choices, existing exact-reading audio, full coverage and reproducible output. Original on-disk rows, readings, historical text, audio and geometry stay intact. Run `python scripts/import-reading-meanings.test.py`. |
| `import-etymology.py` | Run `python scripts/import-etymology.py --write` to generate complementary `public/data/etymology/index.json`, lazy glyph shards and `reports/etymology-association-audit.json`; `--check` verifies regeneration without writes. Uses verified source downloads and the shared Node bridge, with no network/database. Run `python scripts/import-etymology.test.py` for source-text, duplicate-ID, ambiguous-form, contextual and graphical-boundary checks. See [the frontend contract](../public/data/etymology/README.md). |
| `export-etymology-context.mjs` | Read-only bridge called by the etymology importer with a temporary output path. Uses shared library/radical/contextual adapters, direct-G selection and IDS parsing; exports exact identity snapshots and textual structural evidence, never geometry or replacement trees. |
| `shuowen-translation-batches.py` | `--prepare` extracts 99 exact, checksum-bound batches from the pinned Shuowen archive. Authors use `save_batch` to store complete English AI draft dictionaries; it does not call a translation service. The etymology importer requires all 9,833 source IDs and validates source-text hashes before attaching separate English fields. See [the translation guide](../importer/data/etymology/translations/README.md). |
| `export-shuowen-review.py` | Run `python scripts/export-shuowen-review.py` to write `reports/shuowen-english-review.txt`: all 9,833 source-bound drafts in numeric ID order, one entry per line with explicit field labels, wide visible separators, blank lines, uncertainty markers and source notices. Reads and validates the existing sources/drafts without modifying them. |
| `import-shuowen-review.py` | `reports/shuowen-review-handoff.zip --write` applies the supplied English/uncertainty corrections and preserves the ZIP/manifest under `importer/data/etymology/translations/review/`. `--check` validates current drafts against the corrected copy. Original Chinese stays unchanged; the etymology generator attaches the 28 alternative readings as explicit editorial apparatus. Run `python scripts/shuowen-review.test.py`. |
| ↳ uncertainty follow-up | `python scripts/import-shuowen-review.py --uncertain-followup reports/shuowen-still-uncertain-only.zip --write` applies the six English differences in the supplied 884-entry subset and preserves both review inputs. Included and omitted uncertainty flags remain unchanged. Later `--check` validates the combined working copy. |
| ↳ complete v2 working copy | `python scripts/import-shuowen-review.py --full-v2 reports/shuowen-english-uncertainty-reviewed-v2.txt --write` applies the full file's 11 further English edits and 15 explicit flag resolutions. Verifies all keys/Chinese readings and exact agreement with the 884-entry subset; preserves the input and its manifest. Later commands replay all saved review stages. |
| ↳ external v3 case review | `python scripts/import-shuowen-review.py --external-v3 reports/shuowen-884-external-verification-v3.zip --write` validates the 884-case register, 222 evidence records, full master, remaining subset and reported counts; applies 166 English edits and 109 flag clearances. Keeps unchecked cases unchanged and supplied case evidence separate from lexical pronunciation/geometry. |
| `download-etymology-sources.py` | Run `python scripts/download-etymology-sources.py --download` to stage pinned Howell text/PDF and Shuowen JSON source archive, license notices and `manifest.json` under `importer/data/etymology/`; `--check` audits source hashes, inventories and embedded metadata/notices offline. `--refresh-metadata` rebuilds root dataset metadata from verified originals, preserving acquisition dates and source revisions. Original bytes stay outside runtime data; no upstream code is executed. See [the collection guide](../importer/data/etymology/README.md). |
| `export-source-variant-forms.mjs` | Run `node scripts/export-source-variant-forms.mjs` to write `src/data/source-variant-forms.json`; add `--check` to verify it. Derives, only from the generated etymology shards, which exact catalogue glyphs link to source-only variant forms (爲 for 为/為) so Hanzi searches for the variant find those records. Rerun after `import-etymology.py --write`. |
| `export-catalog-ids.mjs` | Run `node scripts/export-catalog-ids.mjs` to write `public/data/catalog_ids.json`; add `--check` to verify it without writing. Joins shared `catalog.json` metadata with section files and recorded radical sidecars, then uses the shared library adapter to export exact selectable Characters IDs. Uses the existing toolchain's `jiti` loader; no network access required. |
| `build-character-hsk-examples.py` | Audits current HSK 1–5 source/runtime sentence coverage plus active HSK and Conversational Mandarin lesson sentences. `--write` extracts exact missing-character lesson passages into `public/data/character-hsk-examples.json` and writes `reports/character-hsk-examples-audit.json`; `--check` verifies both. Preserves full text/pinyin/English, exact IDs, source SHA-256/JSON pointers and draft status; no catalogue/vocabulary edits or inferred readings. Run the exact-ID exporter check first when catalogue membership changes. |
| `prepare-tatoeba.py` | `--download --check` acquires checksum-bound official `cmn` text, tags, ratings, pinyin/conversions, direct English and audio metadata to `importer/data/tatoeba/`. `--filter --write` identifies exact OK/+1 marks, holds negative/archaic/native-check/correction/stale marks, and writes attributed review parts/spreadsheets plus `reports/tatoeba-positive-inventory.json`. `--filter --check` checks derived outputs. No app import, media download or AI review. Tests: `python scripts/prepare-tatoeba.test.py`. |
| `export-tatoeba-word-review.py` | `--write` reproduces the frozen 851-example baseline as source-bound CSV/TSV with exact app/source IDs, headword context, original text, preliminary AI findings and blank further-review columns. Reads checksum-pinned baseline/decisions under `importer/data/tatoeba/word-review/`; writes only `reports/tatoeba-word-review/`. `--check` rejects changed bindings or outputs. No runtime edits. Tests: `python scripts/export-tatoeba-word-review.test.py`. |
| `import-tatoeba-word-examples.py` | `--write` applies the owner's Pass-only AI selection: 574 unchanged historical examples plus 60 new exact source pairs from batch 002. Holds 277 historical and 40 new non-Pass assignments offline; preserves lexical fields, IDs/order, word audio and other examples. `--check` verifies bindings, replay and reports. Reapply after base HSK imports, then regenerate lesson summaries, public data, vocabulary summary/search and word frequency. Tests: `python scripts/import-tatoeba-word-examples.test.py`. |
| `prepare-tatoeba-word-batch.py` | `--limit 100 --write` prepares a bounded candidate batch from exact positive-marked source pairs, prioritizing Pass-only gaps and one-example words. Refuses to overwrite batch 002. Discovery does not approve boundaries/readings/senses or translations; row-by-row decisions must be bound before import. |
| `align-tatoeba-word-examples.mjs` | Internal stdin/stdout bridge for the word-example importer. Aligns supplied reviewed pinyin through the shared browser adapter and recorded syllable inventory; fails closed on ambiguous/mismatched splits, never generates readings. |
| `export-tatoeba-review-500.py` | `--prepare` freezes 500 distinct new word-example bindings, prioritizing the newly imported shared-corpus dictionary words; `--write` exports CSV/TSV, five 100-row parts and hashes under `reports/tatoeba-word-review/review-500/`; `--check` validates them. All 500 remain pending, with blank reviewer columns and original numbered source pinyin. No runtime publication. Tests: `python scripts/export-tatoeba-review-500.test.py`. |
| `verify-tatoeba-review-chains.py` | `--write` records structural validation of the returned 851-, 100- and 500-row AI review chains: exact original/source bindings, CSV/TSV equivalence, checksums, predecessor links, status/proposal counts and every delta. `--check` verifies the audit. No linguistic certification, proposal application or runtime publication. |
| `import-tatoeba-reviewed-500.py` | `--write` publishes the returned 445 Pass rows after bound application review, preserving Chinese/English and exact identities. Applies checked pinyin with two explicit annotation corrections; holds 55 flagged rows, retains source transcriptions and never guesses missing token bindings. Reapply after the earlier Pass overlay, before public/search/frequency sync. `--check` verifies replay/audit; tests: `python scripts/import-tatoeba-reviewed-500.test.py`. |
| `export-tatoeba-translations.py` | Writes `reports/tatoeba-translation-review.tsv`: only ID, exact character, Chinese sentence and direct English translation, one positive candidate per currently uncovered character. Also writes Chinese/English review Batch 1 (exact OK), Batch 2 (positive-only) and their reviewer guide, preserving those first choices and ordering each batch by supplied character frequency. `--check` verifies all outputs. Source/marker metadata stays in the Tatoeba JSONL evidence, not extra review columns. |
| `reconcile-tatoeba-reviews.py` | `--write` creates the consolidated review report, full comparison TSV, minimal next-review TSV and structured history in `importer/data/tatoeba/reports/`. Restricts outputs to the 375 exact-OK first candidates, applies the explicit returned-reviewer-2/otherwise-accepted-reviewer-1 rule, and validates the partial Round 3 return against the exact Part 1 handoff. Keeps original, assistant and reviewer proposals separate, records returned/pending statuses, and never approves app content. Preserves original text/report hashes and exact targets. `--check` verifies outputs; tests: `python scripts/reconcile-tatoeba-reviews.test.py`. |
| `import-tatoeba-examples.py` | `--write` selects short Pass teaching examples from the 1,224 reviewed first candidates into the lazy runtime sidecar and availability index (version 2). Limits: 20 Han/40 total Chinese characters, 180 English characters, no unfinished templates. Unsuitable first choices use reviewed alternatives or checked exact bilingual spans from `importer/data/tatoeba/teaching-excerpts.json`. Full source/review bindings and separate excerpt checks remain attached; held candidates and gaps stay in `reports/tatoeba-example-import.json`/`.md`. The frontend repeats the gate and preserves existing pinyin/audio controls. `--check` verifies outputs; tests: `python scripts/import-tatoeba-examples.test.py`. |
| `import-radical-identities.py` | Reads pinned Unicode/identity inputs, the explicit [component metadata review](../importer/data/components/README.md) and current catalogue records; writes exact sourced `public/data/radical-identities.json`. `--check` verifies without writing. |
| `import-component-form-references.py` | `--write` compiles the four [reviewed form references](../importer/data/components/README.md) into the small `src/data/component-form-references.json` presentation subset; `--check` validates current tuples, pinned dictionary entries/checksums and output. Never changes catalogue rows, readings, family identities or geometry. |
| `audit-pronunciation-recordings.mjs` | Offline runtime/metadata audit using the shared pronunciation adapters and pinned Shtooka source index. `--write` saves [the review report](../reports/pronunciation-recording-audit.md) and exact JSON evidence; `--check` verifies them. Uses Node and Python's standard library; no network, listening certification or application-data changes. |
| `import-radical-strokes.ts` | Run with `node scripts/run-radical-strokes.mjs` (Node/jiti shared-alias runner), or Bun. Reads `radicals.json`, `strokes.json`, the shared versioned family source and [exact-form source reviews](../importer/data/stroke-names/radical-form-review/README.md); writes `public/data/radical-strokes.json`. `--check` validates without writing and accepts Git's generated-text line-ending conversion. Source-review geometry checks remain byte-exact. |
| `import-component-radicals.py` | Takes a supplied Unihan IRG source path; updates shared `catalog.json` component radical assignments from recorded kRSUnicode values. |
| `import-character-variants.py` | Takes a supplied Unihan variants path; writes the legacy `public/data/character-variants.json` export. It does not replace the active owner-curated `character-variants-v1.4.0.json`. |
| `import-character-enrichment.py` | Takes a supplied enrichment handoff JSON; splits it into public per-glyph sidecars and a manifest, checking catalogue-tree compatibility. |
| `import-radical-contextual-identities.py` | Extracts reviewed contextual identities from the runtime etymology audit into `src/data/radical-contextual-identities.json`. |
| `import-supplementary-outlines.py` | Downloads only explicitly owner-reviewed outlines and writes public geometry plus the small `src/data` manifest. |
| `import-babelstone-components.py` | Takes a supplied IDS text path; writes numbered component definitions to `src/data/babelstone-components.json`. |
| `import-usage-order.py` | Takes a usage-order directory and optional component-classes directory; writes sourced written ranks and component/radical exposure statistics to `public/data/usage-order.json`. Preserves independent spoken character sources and refreshes their written counterpart if the three-source extension is present. |
| `import-pinyin-audio.py` | Takes supplied material and upload-manifest directories; verifies recordings and writes CDN-reference sidecars under `src/data/pinyin/`. |
| `import-preferred-pinyin-audio.py` | `--write` applies all owner pronunciation reviews to the actual vocabulary pinyin, word-context tokens and recording bindings; `--check` requires the exact applied states. Archives originals in `importer/data/hsk-audio/pinyin-application-review.json`, preserves IDs/meanings/source bytes and rejects changed/new recordings. Produces the preferred Sound chart layer plus word/reading-coverage/application reports. Reapply after imports, then regenerate lesson/vocabulary summaries, sync public data and check word frequencies. `--verify-reviewed-audio` hashes the 19 original reviewed clips exactly. Generated repository text checks use UTF-8 CRLF-to-LF only; upstream media/index/notice retain exact byte checksums. Test with `python scripts/import-preferred-pinyin-audio.test.py`. |
| `import-hsk-level1.mjs` | Audits the supplied v1.3.0 JSON and v2.0.0 parent/subtopic sidecar; retains exact subtopic IDs in study metadata; `--write` replaces every Level 1 record, including removing legacy unofficial phrases, with exact identities/audio retained and validated pinyin tokens. See [the HSK source guide](../importer/hsk/README.md). Run `node --test scripts/import-hsk-level1.test.mjs` for importer boundary checks. |
| `import-hsk-level2.mjs` | Audits the pinned Level 2 handoff through the shared boundary in `import-hsk-level1.mjs`; `--write` replaces 200 entries' study content and 400 examples, retaining entry UUIDs, explicit kinds, compatible audio and syllabus provenance. Run `node --test scripts/import-hsk-level2.test.mjs`; see [the HSK source guide](../importer/hsk/README.md). |
| `import-hsk-level3.mjs` | Audits or imports the 500 Level 3 headwords and 1,000 examples using the same boundary and shared topics; creates stable syllabus-ID-based UUIDs and retains exact identities on reimport. Run `node --test scripts/import-hsk-level3.test.mjs`. |
| `import-hsk-level4.mjs` | Audits or imports the 1,000 Level 4 headwords and 2,000 examples using the same boundary and shared topics; preserves source readings and stable syllabus-ID-based UUIDs. Run `node --test scripts/import-hsk-level4.test.mjs`. |
| `import-hsk-level2-audio.py` | Audits exact headword/readings against pinned Shtooka metadata; `--prepare --cache <external-dir>` verifies audio-cmn Git blob bytes/SHA-256; `--stage` prepares the owner-requested importer MP3 handoff; `--upload` uses authenticated `lovable-assets`; `--write` attaches only available exact recordings/CDN pointers. Run `python scripts/import-hsk-level2-audio.test.py`; see [the source guide](../importer/data/hsk-audio/README.md) and [Lovable handoff](../importer/data/hsk-audio/LOVABLE_HANDOFF.md). |
| `import-hsk-word-audio.py` | Levels 3/4 (`--level N`), reusing the Level 2 exact-reading rules: validates the owner-supplied `levelN-manifest.json` against the preserved Shtooka index and pinned handoff, `--verify-cache` checks the extracted package MP3s (bytes, Git blob, SHA-256), `--upload` uploads each pending clip once (parallel, resumable), `--write` attaches only matched rows from the committed `levelN-uploads.json`. Run `python scripts/import-hsk-word-audio.test.py`. |
| `import-missing-audio.py` | Imports the current [supplemental package](../importer/data/missing-audio/README.md): verifies all 318 external clips, exact source-index readings and checksum-bound listening-review outcomes; attaches 8 exact + 196 reviewed word records, standalone 哇 wa and 25 reviewed yán replacements. Twenty-one mismatched words and non-neutral 呀 stay unattached. `--verify-cache`, `--upload`, `--write`, `--report`; test with `python scripts/import-missing-audio.test.py`. |
| `import-missing-audio-v2.py` | Second-round [79-clip package](../importer/data/missing-audio/v2/README.md): verifies original bytes and exact identities, checks pinned source readings and ordered transcripts, attaches only 25 initial 一/不 sandhi-screened words; neutral/partial/ambiguous readings stay held. `--package`, `--upload`, `--write`, `--report`; test with `python scripts/import-missing-audio-v2.test.py`. No acoustic/native-speaker certification. |
| `vocabulary-store.mjs`, `vocabulary_store.py` | Shared Node and Python readers/writers for the split [vocabulary](../src/data/vocabulary/README.md); one compact entry per line. Levels reaching 9 MB split into two ordered parts below 9 MB each. `.json` paths use a single combined object. Run `node --test scripts/vocabulary-store.test.mjs` and `python scripts/vocabulary_store.test.py` for storage checks. |
| `import-hsk-phrases.py` | Legacy XLSX importer for the former unofficial practice phrases; not compatible with the v1.6.0 JSON handoff. Running it explicitly re-adds that legacy phrase set. Requires `openpyxl`; see its argument parser for paths. |
| `build-vocabulary-fonts.py <out dir>` | Builds the vocabulary's two self-hosted subsets from the recorded web-font designs. Disjoint `text=` chunks avoid Google's URL limit and are merged back into one file per style. Requires fontTools, Brotli and network access; upload both outputs and update their `.asset.json` pointers and `src/fonts.css` ranges. |
| `build-kai-variant-font.py <TC ttf> <original ttf> <out dir>` | Builds the handwritten style's small override font for code points LXGW WenKai TC draws with another character's glyph, taken from the original LXGW WenKai. Requires fontTools and Brotli; upload the output and paste its rule into `src/fonts.css`. |
| `build-supplement-fonts.py` | Builds extra font coverage for recorded code points outside the Google Fonts slices. Requires fontTools and network access. |
| `import-mnemonics.py` | Run `python3 scripts/import-mnemonics.py` after dropping images named by glyph or code point into `importer/data/mnemonics/`. Batches square 1024 px WebP conversion and CDN upload, writes `src/assets/mnemonics/<code point>.webp.asset.json`, merges optional captions; skips existing unless `--replace`, `--dry-run` previews. |
| `build-finder-medians.py` | Run `python3 scripts/build-finder-medians.py` to write `public/data/finder-medians.json` and `src/data/finder-missing.json`; `--check` verifies both without writing. Reads checksum-verified self-hosted Hanzi Writer data offline when present (or downloads the pinned npm tarball with `--download`), adds exact source-reviewed supplementary/component outlines, and lists missing geometry. Rerun after geometry/catalogue changes. |
| `import-hanzi-writer-data.py` | `--write` / `--check` downloads the checksum-pinned 2.0.1 npm archive and exports/verifies all 9,574 original per-character files plus notices and a hash inventory under [public/data/hanzi-writer-data](../public/data/hanzi-writer-data/README.md). `--package <file.tgz>` works offline; `--out <dir>` supports isolated checks. Preserves exact bytes and existing geometry bindings. |

| `import-hsk-level5.mjs` | Audits/imports 1,600 Level 5 draft terms and 3,200 draft v1.0.5 examples through the shared boundary; split output uses one compact entry per line, with the Level 5 size guarded below 10 MB. Retains exact word IDs, compatible sentence IDs/audio and source verification limits; validates explicitly recorded pronunciation alternatives against exact glyph identities. Test: `node --test scripts/import-hsk-level5.test.mjs`. |
| `build-hsk-level6-release.py` | Builds/checks the offline Level 6 1.0.0 release and three audit artifacts from the checksum-bound baseline and [frozen revisions](../importer/data/hsk-level6/README.md). Run with `--write` or `--check`; Python standard library only. Preserves lexical fields and all historical review inputs. |
| `validate-hsk-level6.mjs`, `validate-hsk-level6-current.mjs` | Validates Level 6 1.0.1 against the current official PDF extraction, 1.0.0 lexical/example baseline, runtime vocabulary and versioned audio manifest. Checks 5,400 readings and repeat-import stability. `--source` selects a preserved historical handoff for the older validator. Does not certify language quality. |
| `import-hsk-level6.mjs` | Imports all 1,800 Level 6 1.0.1 words and 3,600 examples through the shared HSK boundary. Recognizes exact old/current source checksums to migrate 850 serials while preserving UUIDs and 1,313 recordings. Audit by default; `--write` outputs two compact 900-entry parts below 9 MB. `--report <path>` saves counts and sizes. Test: `node --test scripts/import-hsk-level6.test.mjs`. |
| `reconcile-hsk-level6-numbering.py` | Builds/checks the 1.0.1 handoff, versioned audio manifest and numbering audit from the preserved official PDF and 1.0.0 baseline. Run with `--write` / `--check`; legacy serials remain attached for exact UUID-preserving migration. |
| `review-hsk-level1-5-ids.py` | Validates every Levels 1–5 report remap against the current official PDF and all 3,600 handoff/runtime records. Saves a companion review with complete UUID mappings, report corrections, earlier-PDF evidence, recording-reading and lesson-binding findings. `--write` generates the review; `--check` verifies it. Never changes study data. |
| `prepare-hsk-level7.py` | Builds/checks the `hsk3_level7_0.0.1.json` advanced handoff with 5,600 checksum-bound editorial examples from [preserved official PDFs](../importer/data/hsk-level7/README.md): all 5,600 shared 7–9 entries, source audit and an exact Level 6 official-numbering crosswalk. Run with `--write` / `--check`; `--extract` reproduces the checksum-bound text with pypdf 6.21.4. Normal generation uses only Python's standard library. |
| `prepare-hsk-word-audio.py` | Downloads exact recorded words from the pinned audio-cmn/Shtooka source, verifies Git blobs/bytes/SHA-256, and builds a CDN-upload ZIP outside the repository. Supports Levels 3–6; Level 6 uses 1.0.1 and derives fresh UUIDs from preserved legacy IDs. Test: `python scripts/prepare-hsk-word-audio.test.py`. |
| `extend-vocabulary-fonts.py` | Extends vocabulary coverage using public font slices selected and verified locally, without sending vocabulary text to Google. Uses Noto Serif TC for exact traditional forms absent from SC. Requires fontTools/Brotli; `--cache` is external, `--label` identifies the CSS addition and `--report` records URLs and glyph checks. |
| `font-stylesheet.test.py` | Offline installer replay in disposable LF/CRLF checkouts: self-hosted install/check, rare-font stack updates in layout CSS, pinyin generation followed by mirroring, same-URL grouping with priority-conflict rejection, and extension reader/regenerator compatibility. Uses the documented fonttools/brotli installation; pinned assets stay byte-exact. |
| `vocabulary_font_css.py --check / --write` | Groups identical Tutor Vocabulary URLs into sorted exact ranges, preserving descriptors and the complete per-code-point candidate order. Refuses unsafe grouping before writing. Used by the vocabulary extender and self-hosted mirror; no fonts are rebuilt or uploaded. |
| `build-measure-words-lesson.py` | Builds and validates the Measure Words lesson package ZIP in `importer/data/lessons/` and prints its SHA-256; writes no runtime files. Edit the lesson content here. Requires `jsonschema`. |
| `import-lesson-measure-words.py [--write] [--report PATH]` | Checks the pinned Measure Words package (checksum, schema, catalogue references, named groups, saved-progress identities). Audit by default; `--write` installs its exact bytes and regenerates lesson cards, summaries, character references and public copies. Test: `python scripts/import-lesson-measure-words.test.py`. |
| `build-time-and-dates-lesson.py` | Builds and validates the independent "Telling the Time, Days & Dates" lesson, then regenerates lesson cards, summaries, character references and public lesson copies. Edit the content here, not in the generated JSON. Requires `jsonschema`. |
| `generate-lesson-summaries.py [--check]` | Generates small shared lesson summaries and separate exact character-reference tables in one source pass. Lesson/game routes import the large table separately. `--check` uses UTF-8 CRLF-to-LF-only comparison; original lesson files stay unchanged. Tests: `python scripts/generate-lesson-summaries.test.py`. Run `sync-public-data.py` afterward for full lazy lesson documents. |

| `import-hsk-level1-lessons.py` | Historical v3.2 migration; requires its removed input from Git history. Audits/imports the 21 supplied v3.2.0 HSK1 lesson packages; validates all 300 exact word identities and 600 examples against current vocabulary, catalog refs, schemas, subtopic parents and unchanged course/teaching plans. `--write` applies validated bytes; `--report` records the audit. Test: `python scripts/import-hsk-level1-lessons.test.py`. Requires jsonschema. |
| `import-lesson-core.py` | Historical v3.2 migration; requires its removed input from Git history. Cross-checks all templates and active lessons/curricula against the 19 supplied canonical Core v3.2.0 files, then copies exact source bytes with `--write`. Leaves local Python tools and legacy snapshots separate; `--report` records checksums. Requires jsonschema. |

Generation can overwrite its documented output files. Review the input version, intended output, and resulting diff. Preserve exact glyph identities, nulls, record IDs, source provenance, and checksum-bound bytes. Media exports contain CDN URLs and attribution; do not add audio binaries to the repository.

`review-graphical-relationships.py --write` / `--check` builds/verifies the complete
offline review of all browser-index graphical parts using
`graphical_relationship_inventory.py` and
`export-graphical-relationship-references.mjs`. The Node bridge uses shared Howell,
IDS and contextual radical adapters; the existing etymology exporter supplies
current tree/identity bindings. The original 30 proposals remain separate samples.
Parent Hanzi/BabelStone trees and nested radical accounting never authorize
residual identity, pronunciation or geometry inference. Test with
`python scripts/review-graphical-relationships.test.py`.
`acquire-graphical-relationship-evidence.py --unihan <Unihan.zip> --babelstone <IDS.TXT> --write`
extracts exact evidence from externally downloaded, checksum-pinned originals;
its `--check` mode reproduces the excerpt. Normal review generation makes no
network requests. See the [component source guide](../importer/data/components/README.md).

`validate-graphical-variants.mjs --geometry-dir <cache> --write` / `--check` evaluates
every current graphical part/parent case through the real runtime rules and writes
the [full validation report](../reports/graphical-variant-validation.md) and JSON.
It serves original local source bytes to the shared browser adapters, independently
checks live approval tree checksums and compares the combined structure leg with
the documented parent-radical rule. It never writes runtime data or approvals.
`prepare-graphical-validation-cache.py --package <hanzi-writer-data-2.0.1.tgz> --out <temporary-cache> --write`
creates the required external cache from the repository-pinned original npm archive;
`--check` verifies it without writing. Both tools run offline and preserve original
geometry bytes. Cache preparation rejects an archive whose SHA-256 differs.

Validate changed outputs with the relevant data, pronunciation, geometry, and font-coverage tests. For the full app run `npm test` and `npx tsc --noEmit`; Windows PowerShell may require `npm.cmd` and `npx.cmd`. Importer output comparisons should use temporary output directories when checking a path-only change.

- `import-component-strokes.py` — fills `public/data/components.json` rows that record no stroke count with Unicode Unihan 17.0.0 `kTotalStrokes` (single-valued only); radical supplement symbols Unihan doesn't cover stay uncounted. Run before `import-radical-strokes.ts`, which uses these counts for family forms its source leaves at null.

- `import-lessons-v3.3.1.py` — historical v3.3.1 deterministic Core/Other Lessons importer. Audit by default; `--write` copies validated source bytes; `--report` records the audit. Checks all 63 active lessons, both curricula, exact recorded HSK bindings and progress identities; preserves HSK lesson files and runtime vocabulary. Requires Python with `jsonschema` (on this Windows machine, `C:/Python/Python312/python.exe`). Tests: `python scripts/import-lessons-v3.3.1.test.py`.
- `import-lessons-v3.3.py` — historical migration/merge logic for superseded packages; its original inputs are available in Git history. Use the v3.4.0 importer for the current Core/Other Lessons release.

- `import-lessons-v3.3.2.py` — historical deterministic Core v3.3.2 / Other Lessons coverage v1.1.4 importer. Audit by default; `--write` copies validated source bytes and removes replaced collection notes; `--report` records hashes and checks. Validates 65 active lessons, both curricula, 574 recorded HSK bindings, preserved existing progress/placement identities, the two new course units, and supplied expression/crosswalk/marker references. No lesson generation, merging or inferred identities. Requires `jsonschema`. Tests: `python scripts/import-lessons-v3.3.2.test.py`.

- `import-lessons-v3.4.0.py` — historical deterministic Core/Other Lessons importer (coverage v1.1.5). Checks the backward-compatible general-schema extension, all 65 existing/staged lessons, exact dictionary/catalog bindings, stable progress, and five exact CMX-bound usage notes before `--write`. `--report` records hashes and validation. Requires Python with `jsonschema`; tests: `python scripts/import-lessons-v3.4.0.test.py`.

- `import-lessons-v3.6.1.py` — historical four-package importer (Core/HSK v3.6.1, Other Lessons v3.6.0). Audit by default; `--write` copies exact source bytes after validating all 65 lessons, old/new schema compatibility, 574 HSK bindings, catalog references, all existing identities, 146 three-line patterns and both curricula. `--report` records source and per-file hashes. Requires `jsonschema`. Tests: `python scripts/import-lessons-v3.6.1.test.py`.

## Levels 1-5 official-numbering migration tools

- `reconcile-hsk-level1-5-numbering.py --write` / `--check` builds/checks five new versioned handoffs and audio manifests against the preserved official PDF and exact runtime binding ledger.
- `hsk-runtime-references.mjs` keeps historical HSK fields/citations outside all runtime vocabulary exports; offline source identities remain available for UUID-preserving imports.
- Active `import-hsk-level1.mjs` through `import-hsk-level5.mjs` use source versions 1.7.2 / 1.1.2 / 1.1.3 / 1.1.2 / 1.0.6 and retain UUIDs, order and audio through explicit old/current checksum checks.
- `build-character-hsk-examples.py` selects exact currently imported handoffs, preventing historical duplicate versions from being mixed into the sidecar.

See the [migration report](../reports/hsk-level1-5-official-numbering-migration.md).

- `validate-hsk-level1-5-numbering.mjs` independently checks all current official tuples, runtime UUID/order/readings/audio against the frozen ledger, versioned manifest identities, compact sizes and repeat-import equality. Run `node scripts/validate-hsk-level1-5-numbering.mjs`.

## Advanced sentence drafting and validation

- `hsk_level7_sentences.py` loads the checksum-bound range drafts and assisted readings; normal assembly requires only the standard library.
- `draft-hsk-level7-pinyin.py --write` / `--check` reproduces the assisted reading overlay, using pinned pypinyin/jieba versions, the recorded HSK lexicon, explicit contextual rules and the shared alignment bridge. `--tools-dir` supports dependencies outside the repo.
- `hsk-level7-reading-lexicon.mjs` bridges offline drafting/validation to the existing frontend pinyin splitter and syllable inventory; it creates no runtime readings.
- `validate-hsk-level7.mjs` checks all 5,600 official tuples, complete examples, exact target spans, unique Chinese/English text, shared alignment and compact output size. `--report <path>` saves a reproducible audit. It does not certify native fluency.

## Current app-reference audit

- `reconcile-lesson-examples.py --write` / `--check` applies the separately frozen
  [lesson example review](../importer/data/lessons/example-reconciliation/README.md)
  after base lesson imports and Vocabulary overlays. Checks all 6,011 topic items,
  copies only exact selected Pass additions, removes only exact held rows, retains
  local IDs/notes and individual attribution, and declares local runtime 3.4.1.
  Original ZIPs/Core schemas remain exact; unexpected source/target drift fails
  without refreshing fingerprints. Then run `generate-lesson-summaries.py` and
  `sync-public-data.py`. Tests: `python scripts/reconcile-lesson-examples.test.py`,
  including both LF/CRLF checkout styles.

- `reconcile-hsk-app-references.mjs --write` / `--check` audits all current word/lesson/course/manifest/neutral-audio references; `--write` freezes removed metadata offline and strips historical HSK IDs from browser data.
- `reconcile-lesson-hsk-labels.py --write` / `--check` updates only numeric labels in exported HTML/Markdown, preserving all lesson wording/layout.
- `import-lessons-hsk3.py` validates the supplied Level 3 source package, normalizes exact source ID/headword/reading tuples offline, validates every combined course placement against current lesson refs, and normalizes companion labels before writing. It never adds an app compatibility map.
- `hsk-runtime-references.test.mjs` guards preservation of corpus sentence IDs, recordings and language content during HSK metadata cleanup.

## Short HSK example releases

- `build-hsk-short-sentence-release.py --write` / `--check` reproduces four new handoffs, versioned audio bindings and the complete before/after replacement report from frozen inputs.
- `sync-hsk-short-sentence-lessons.py --write` / `--check` updates only exact borrowed example triples and their HTML/Markdown copies, preserving local IDs/progress.
- `validate-hsk-sentence-lengths.mjs` checks every Level 1-5 example against punctuation-inclusive 16/20 ceilings and independently aligns all 32 new readings. `--before <snapshot-directory>` verifies preserved word identities/audio and all 10,768 unchanged example IDs; `--report <path>` saves results.

Active versions: Level 1 1.7.2; Level 2 1.1.3; Level 3 1.1.4; Level 4 1.1.3;
Level 5 1.0.7; Level 6 1.0.1. Word-number migration checks use the current
sentence release registry without changing the frozen original numbering audit.
## Source-scoped pronunciation notices

`import-translation-senses.py --write` / `--check` compiles explicit, exact-reading
editorial partitions from `importer/data/character-readings/senses/review.json`
into the lazy `public/data/translation-senses.json`, the catalogue-loaded compact
`public/data/translation-sense-leads.json` (first authored sense and count for every
character card), and the complete pending/reviewed audit. It never rewrites catalogue
glosses, readings or recordings. Test lossless
ownership, metadata and source guards with `import-translation-senses.test.py`.
`audit-translation-sense-benchmark.py --write` / `--check` compares the frozen
pre-fix heuristic with the separately authored 50-reading benchmark.
`audit-translation-sense-changes.mjs --write` / `--check` runs the frozen d1982092
heuristic and writes only changed entries, with before/after groups, metadata,
English additions and source evidence. It verifies raw catalogue/source content
and exact pinyin/audio identities against that pulled baseline.

`prepare-catalogue-reading-notes.py --write` / `--check` compiles the explicit,
checksum-bound selections in
[`pronunciation-note-selections.json`](../importer/data/character-readings/pronunciation-note-selections.json).
It preserves previous reviews and exact tuples, keeps whole-entry notes separate
from notes about particular senses, and attaches only existing exact-tone audio.
Then run `import-reading-meanings.py` and the meaning-normalization check.
`prepare-catalogue-reading-notes.test.py` verifies scope and prior-meaning retention.
An existing reading may append qualified meanings only with an explicit
`existingReadingAction` and exact prior English; this path preserves its pinyin
and audio. `audit-existing-reading-notes.mjs --write` / `--check` validates all
141 manually dispositioned notice cases against the pinned source and generated
output. Its correction list contains only the 110 changed targets.

## Tone-pair browser layout regression

`python3 scripts/check-tone-pair-layout.py` checks the running preview at
`http://localhost:8080/pinyin/tone-pairs` with Python Playwright and Chromium.
It sweeps 320–1280px in both directions with full and slim side menus and
both tone-filter modes, including exact navigation-boundary widths. It fails
on a second layout transition, a direction-dependent layout, wrapped audio,
or mismatched tone-heading styles. It also verifies the mockup's horizontal
Second syllable rule and centred vertical First syllable axis, hiding both
in selector mode. Fresh reloads retain Neutral.
Screenshots and failure evidence stay under `/tmp/browser/tone-transition/`.

## Original WenKai coverage

`build-wenkai-coverage.py --source-font <pinned v1.530.ttf> --output-dir /tmp/wenkai-build`
builds exact, disjoint handwritten fallback subsets. `--check` rebuilds and
compares source/subset byte hashes, current runtime points and installed CSS
against the [font manifest](../public/fonts/wenkai-coverage/README.md). Source
fonts stay outside the repository; upload outputs with `lovable-assets` and
retain the returned pointers. Never refresh a source hash to hide a mismatch.

`python scripts/generate-vocabulary-browse.py` emits the complete Words filter/sort
index and exact-ID part locations under public/data/vocabulary; `--check` rejects
stale output. generate-vocabulary-summary.py also calls it after imports. It
retains source entryOrder and exact glyphs, canonicalizing repository text only
from UTF-8 CRLF to LF for fingerprints. `python
scripts/generate-vocabulary-browse.test.py` checks output and both checkout
styles; `src/lib/vocabulary-browse.test.ts` checks full-runtime adapter parity.

`python scripts/renew-vocabulary-fonts.py --write` / `--check` maintains the
reviewed F1 ranges. `--cache` checks actual binary hashes/cmaps; `--source-font`
checks byte-identical rebuilding from pinned original WenKai v1.530. Three
`renew-vocabulary-fonts.test.py` tests cover exact outlines/advances, the 50
owner-approved source-absent Kai fallback points, and LF/CRLF priority. The eight
font-stylesheet replay tests protect installer compatibility; the self-hosted
installer replaces its block in place so preceding renewal rules never move.
See [the font handoff](../public/fonts/vocabulary-renewal/README.md).
