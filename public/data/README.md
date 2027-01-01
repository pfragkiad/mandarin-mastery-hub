# Public runtime data

Files here are served directly below `/data/`. They are publicly downloadable from the deployed app. JSON is fetched at runtime rather than imported into page JavaScript bundles.

`study_lessons/lessons/` mirrors the active source lesson JSON through
`scripts/sync-public-data.py`, retaining the existing lazy URLs. Apply the
[source-bound example reconciliation](../../importer/data/lessons/example-reconciliation/README.md)
before `generate-lesson-summaries.py` and public sync: 194 topic documents use
local runtime 3.4.1 with selected Pass/held word-bank lists and individual source
attribution. Source ZIPs/Core schemas remain exact; source-side and public lesson
JSON must match after LF/CRLF-only text canonicalization (or as parsed JSON).

The [meaning-reference word character batch](../../importer/data/vocabulary-references/characters/README.md)
adds 147 exact Characters cards, including 㺝, with preserved original tuples and
word records. The catalogue now has 12,647 raw rows / 12,608 selectable Characters.
Fifty-four definitions use attributed, unreviewed AI translations of exact Chinese
dictionary entries. Script evidence, dictionary radicals and geometry stay independent.

The [practical English review](../../importer/data/character-meanings/practical-glosses/README.md)
prepends 638 source-bound English translations on 564 Characters while retaining
the exact original usage notes and other readings. It uses the existing lazy
catalogue `definitionSupplements` layer, with original-tuple and complete-reading-map
guards. Sources are credited in Preferences → Sources and licenses. Generate/check
with `scripts/import-missing-character-definitions.py`; see [the audit](../../reports/practical-character-glosses.md).

The [Wiktionary-related batch](../../importer/data/wiktionary-character-expansion/README.md)
adds 2,311 source-backed entries, bringing the selectable Characters total to 12,438.
It preserves previous tuples/recordings, exact identity, lazy loading, independent
source routing and corpus measurements. Unpartitioned glosses keep source readings
separate from sense review. Font fallback loads only for the exact displayed glyphs.

The subsequent [Pinyin coverage batch](../../importer/data/pinyin-character-coverage/README.md)
adds 20 exact Characters records, bringing the selectable total to 10,127, and
supplies two compound-scoped readings through the existing review pipeline. Its
separate provenance remains in `characterAdditions.batches`; the earlier frozen
selection is unchanged. Shared Sound detail matching includes primary and
secondary readings, subject to the learner's remembered Secondary entries switch.

The [frozen 571-character expansion](../../importer/data/character-expansion/README.md)
adds exact app/corpus gaps to `characters.json`, with tuple-bound `characterAdditions`
in `catalog.json`. Shared indexes, source attribution and etymology routing resolve
their own records. Dictionary radical assignments never become radical-form
identities; raw English blanks and unavailable script/geometry stay preserved.
Independent dictionary supplements now provide English for all 571. See [the catalogue
contract](catalog.md#frozen-appcorpus-character-expansion).

The complete glyph file layout and migration contract are in [catalog.md](catalog.md). Use the shared `loadCatalog()` in `src/lib/catalog-store.ts` instead of adding category fetches to individual components. It loads the catalogue files and required sidecars together, retains row-array identities, and publishes a new runtime version after loading succeeds.

| File or directory | Purpose and consumer |
| --- | --- |
| `inferred-stroke-orders.json`, [inferred-stroke-outlines/](inferred-stroke-outlines/README.md) | Schema-v2 orders and actual paths/medians for 123 inferred glyphs: 53 parent extractions plus 69 repeated forms and 冇's source-attested stroke removal. Enable native Draw/Trace/Recall with validated geometry, inference notes and retained exceptions. The shared writer uses the exact-record, checksum-validated fallback only after a confirmed missing outline; context stays hidden under the Recall lock. See [the contract](INFERRED_STROKE_ORDERS.md). Generate/check with `scripts/audit-babelstone-stroke-candidates.py`. |
| [character-mnemonics/](character-mnemonics/README.md) | Independent Make Me a Hanzi hints for future **Facts** integration; lazy source-attributed index/shards with exact record/family-form gates. Generated/checked by `scripts/import-glyph-notes.py`; not historical etymology. |
| [etymology/wiktionary/](etymology/wiktionary/README.md) | Independent English Wiktionary glyph-origin source for future **Etymology** integration, retaining exact text/template evidence and mixed-context scope. Own index/shards; existing Howell/Shuowen UI is unchanged. |
| `glyph-notes.schema.json` | JSON Schema version 1 for both independent glyph-note datasets. See the [frontend handoff](../../reports/glyph-notes-frontend-handoff.md). |
| `.gitattributes` | Keeps exact bytes for the sentence import's generated inputs and runtime JSON so checksum audits survive Windows/Linux checkouts. |
| `idioms.json` | Ranked idioms loaded lazily by `src/lib/idioms.ts` for library cards, search and games. Generated/checked by `scripts/import-idioms.py` from the [idiom handoff](../../importer/data/idioms/README.md), including exact pronunciation corrections generated by `scripts/import-idiom-pronunciations.py` under the owner's CC-CEDICT-first policy, plus persistent owner-requested exact-ID duplicate exclusions: idiom-8090 is omitted on every import, retaining canonical idiom-649. Contains 8,518 unique simplified headwords; source bytes and retained record metadata stay unchanged. |
| `characters.json`, `components.json`, `radicals.json`, `strokes.json` | Recorded glyph row arrays, each under its matching top-level key. The shared loader exposes them through one logical catalogue. |
| `catalog.json` | Schema version 2 shared metadata: decomposition trees, audio bindings, component radical assignments, and reviewed reading/meaning annotations. No category row arrays are embedded here. |
| `translation-sense-leads.json` | Compact authored sense boundaries and exact source English for every reviewed reading. Loaded with the catalogue so every character card can show the primary meaning of its primary reading with the correct `+N meanings` count; stale exact-text matches fail closed. The full review remains lazy. Generated/checked by `scripts/import-translation-senses.py`. |
| `translation-senses.json` | Complementary, exact-English/exact-pinyin editorial sense partitions for reviewed added-reading records. Loaded only when All readings opens through `src/lib/reviewed-translation-senses.ts`; pending records retain the existing fallback. Generated/checked by `scripts/import-translation-senses.py`. Source text, spans and metadata are retained independently of display order; see the [review guide](../../importer/data/character-readings/senses/README.md). |
| `character-hsk-examples.json` | Exact HSK/conversational lesson passage fallbacks for Characters without vocabulary examples, including unchanged pinyin/English, lesson links, draft status and source hashes/pointers. Generated by `python scripts/build-character-hsk-examples.py --write`; loaded lazily by `src/lib/character-hsk-examples.ts` only for a card with no existing usage. Does not change lexical readings, senses or catalogue records. |
| `character-tatoeba-examples.json` | Version 2: short Pass examples selected from 1,224 reviewed candidates, with exact-target alternatives or individually checked bilingual excerpts. Preserves original Chinese/English attribution, source/display hashes and review evidence. Unresolved, long and template candidates stay offline. Loaded lazily by `src/lib/character-tatoeba-examples.ts`; supplements existing examples. Generated/checked by `scripts/import-tatoeba-examples.py`; see [the frontend annotation contract](TATOEBA_SENTENCES.md). |
| `character-sentence-index.json` | Small exact-record availability index for Tatoeba and HSK/lesson sentences, used by the grid's quotation-mark indicator without loading sentence bodies. Generated with the Tatoeba import. |
| `catalog_ids.json` | Exact hanzi → selectable `Characters:` record IDs for lesson authoring and external consumers, under a `characters` object. Generated by `node scripts/export-catalog-ids.mjs` from the shared catalogue and its section files using the library adapter. Not automatically loaded by the app. |
| `radical-identities.json` | Generated exact Kangxi identities and contextual shared-form rules; loaded with the catalogue. |
| `radical-strokes.json` | Generated family-qualified radical forms, recorded stroke sequences, and provenance; loaded with the catalogue. Exact-form source reviews are documented in [the radical stroke audit](../../reports/radical-stroke-name-review.md); check regeneration with `node scripts/run-radical-strokes.mjs --check`. |
| [stroke-names/](stroke-names/README.md) | Complementary exact-recorded names and explicitly provisional source versions, loaded lazily after existing names miss. Exact outline checksums/counts and family keys guard bindings; basic display fallback stays available. |
| `usage-order.json` | Legacy written per-scope ranks/exposure plus `characterFrequencySources.written`, `.subtlex` and `.chipola`: independent exact-character ranks and corpus statistics, with attribution and source checksums. Loaded lazily with the catalogue; frontend source selection is not implemented by this data import. See the contract below. |
| `word-frequency.json` | Independent runtime-ready word-frequency sidecar for exact existing vocabulary forms and IDs, with separate SUBTLEX/Chipola word ranks, full-source statistics and provenance. Generated by `scripts/import-word-frequency.py`; intended for lazy fetching, with no frontend loader/UI changes in this import. No Written word source or HSK-derived ranking. See [WORD_FREQUENCY.md](WORD_FREQUENCY.md). |
| `character-variants-v1.4.0.json` | Active owner-curated script associations and lexical caveats; loaded with the catalogue. Also carries `regionalForms` (every character whose pinned OpenCC Taiwan and Hong Kong table outputs differ, targets in source order; presentation links and sentences only, never merged records) and, on strict printed-shape pair notes, `oneToOneShape.regions` for the 1-1 marker hint. Both are written by `scripts/audit-character-variants.py`. The old generated `character-variants.json` is not the active source. |
| `character-meaning-normalizations.json` | Independent, lazily fetched editorial gloss sidecar for 74 reviewed script pairs. Preserved across base catalogue imports; generated/checked by `scripts/import-character-meaning-normalizations.py` from [the review](../../importer/data/character-meanings/README.md). Original rows remain unchanged. |
| `graphical-relationships.json` | Lazily fetched by `src/lib/graphical-relationships.ts`. Owner-approved "related historical form" links for graphical components, each bound to one exact parent occurrence and source passage; currently holds no relationships. Generated by `scripts/export-graphical-relationships.py` from [the approvals file](../../importer/data/components/README.md); never hand-edited, and the offline candidate queue is never loaded by the app. |
| `radical-families-source.json` | Shared versioned input for stroke/outline importers, also linked by radical-family details for source and license notices. Raw bytes are preserved by `.gitattributes` because the stroke-name sidecar binds its checksum. |
| `radical_variant_etymology_audit.json` | Lazily fetched by variant details; also supplies the contextual-identity importer and provenance tests. Its audit filename does not make it an offline-only report. |
| [character-enrichment/](character-enrichment/README.md) | Optional per-glyph decomposition/stroke mappings, validated against source checksums. |
| [etymology/](etymology/README.md) | Complementary source explanations, separate unreviewed English Shuowen drafts, exact record/family-form associations, full notices and textual BabelStone occurrence references; lazy index/shards consumed by the shared Etymology adapter. Never merged into catalogue rows or geometry. |
| [supplementary-outlines/](supplementary-outlines/README.md) | Owner-reviewed supplementary handwriting geometry for explicitly recorded forms. |
| [hanzi-writer-data/](hanzi-writer-data/README.md) | All 9,574 original Hanzi Writer Data 2.0.1 geometry files, self-hosted and loaded lazily per exact code point by `loadStrokeGeometry()`. Generated/verified by `scripts/import-hanzi-writer-data.py`; original bytes and licence notices preserved. |
| `finder-medians.json` | Hanzi finder comparison index: each catalogue glyph's recorded Hanzi Writer Data stroke medians (plus exact-code-point supplementary outlines), resampled and quantised. Built by `python3 scripts/build-finder-medians.py`, which checks the pinned hanzi-writer-data tarball checksum; glyphs without recorded geometry are listed under `missing`. Lazily fetched only by the Hanzi finder page (`src/lib/hanzi-finder.ts`). |

Keep exact recorded glyphs, row order, IDs, source fields, and nulls intact. Do not infer missing pronunciations, script identities, or stroke paths. Audio attachments contain CDN URLs and attribution, never repository media binaries.

## Three character-frequency sources

The existing `usage-order.json` remains schema version 2 with an additive
`characterFrequencySources` object. Source IDs and labels are:

| ID | Label | Source and scope |
| --- | --- | --- |
| `written` | Written | Jun Da; exact mirror of the existing `scopes.all` character measurements. Legacy `scopes.all` / `scopes.simplified` still determine written scope eligibility. |
| `subtlex` | SUBTLEX | All 5,936 exact characters in the recorded SUBTLEX-CH film/TV subtitle table. |
| `chipola` | Chipola | All 4,613 exact characters in the recorded podcast character table. |

Each source contains `label`, `unit: "character"`, `source`, `method`,
`statistics` and `characters`. The spoken sources additionally contain
checksum-bound `provenance`. Access a measurement by exact source ID and glyph:

```js
const measurement = data.characterFrequencySources.subtlex.characters['啥'];
// rank: 1060; percent: about 0.009327%; perMillion: about 93.272794
const podcast = data.characterFrequencySources.chipola.characters['啥'];
// rank: 568; percent: about 0.022123%; perMillion: about 221.231905
```

| Measurement field | Contract |
| --- | --- |
| `rank` | Source-specific character rank. Written preserves its supplied ranks; spoken sources use descending numeric counts and competition ties (`1,2,2,4`). Never use object/CSV row position as rank. |
| `percent` | This character's **individual** share of all character tokens in that source, on a 0–100 scale. Use this for a detail-card frequency, not cumulative coverage. |
| `perMillion` | Occurrences per million character tokens; written converts its exact existing percentage by multiplying by 10,000. |
| `cumulativePercent` | Source corpus coverage through that rank, also on a 0–100 scale. Spoken ties include the entire tied group. |
| `count` | Recorded character occurrences; null for written because the existing sidecar has no raw counts. |
| `contextCount`, `contextPercent` | Films/episodes (SUBTLEX) or transcripts (Chipola) containing the character; context percentage is 0–100. Both are null for written. Never sum context percentages across characters or confuse them with token shares. |

Spoken records retain `sourceRow`, `sourcePerMillion` and `sourceContextPercent`
for traceability. `statistics` retains token/context denominators, type counts,
top-rank corpus coverage and `groupCumulative` at the legacy character rank-band
boundaries. Written retains its exact recorded group coverage; its unavailable
denominators remain null and `rankedTypes` counts sidecar records, not all corpus
types. A missing glyph is unranked in that source, not a measured zero or a reason
to borrow another source's rank. The sources do not split frequencies by reading
or sense, add catalogue records, or provide spoken component/radical exposure.

Spoken corpus ranks and percentages remain unchanged when filtering scripts or
catalogue membership. Do not synthesize simplified/traditional aliases. The
Chipola character denominator is **46,679,524** (validated against the table's
counts and per-million rates); its paper abstract's 41.7 million estimate differs.
SUBTLEX's character denominator is **46,841,097**. Full word tables remain offline;
exact vocabulary word matches have their own [word-frequency handoff](WORD_FREQUENCY.md).

Generate with `python scripts/import-character-frequency-sources.py --write`;
check with `--check`; test with `python scripts/import-character-frequency-sources.test.py`.
The existing `scripts/import-usage-order.py` preserves the two independent spoken
sources on base reimports and refreshes the written mirror. Regenerate the
[offline comparison reports](../../reports/spoken-frequency/README.md) afterward
because they bind to the updated usage file checksum. Original source bytes and
attribution/reuse notices remain in [the source guide](../../importer/data/spoken-frequency/README.md).
Public export is owner-requested; no additional reuse license is inferred.

The planned detail-card block showing all three sources and the grid's rank-source
selector are context only. This import changes data and documentation; no frontend
source selection, rendering, sorting or filter behavior is implemented here.

Store importer-only source material in [importer/data/](../../importer/data/README.md), and standalone offline reports in [reports/](../../reports/README.md). Deploy changed JSON files with the matching loader code. See [scripts/README.md](../../scripts/README.md) for the generators and [src/data/README.md](../../src/data/README.md) for data packaged through TypeScript imports.
