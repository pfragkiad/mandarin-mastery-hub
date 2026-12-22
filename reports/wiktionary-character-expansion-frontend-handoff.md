# Frontend handover: Wiktionary-related character expansion

Status: imported and integrated in `3b38affb9`, 2026-12-22. This handover describes
the shipped data and shared frontend behavior. It does not propose a new library,
etymology renderer, loader or database.

## What shipped

| Item | Result |
| --- | ---: |
| Newly imported exact Characters records | 2,311 |
| Total selectable Characters | 12,438 |
| Raw Characters tuples | 12,477 |
| Pure component rows excluded from Characters | 39, unchanged |
| Kangxi heading cards | 214, unchanged |
| New forms with their own selected Wiktionary origin headword | 1,868 |
| New referenced forms without their own selected origin headword | 443 |
| Gaps closed in pre-import existing-character notes | 498 |
| New forms with recorded Unihan radical/count data | 2,310 |
| New entries with per-reading source English | 2,022 |
| New entries retaining an unpartitioned multi-reading gloss | 289 |
| New recorded readings / exact syllable-recording bindings | 2,795 / 2,766 |
| Exact glyph font coverage | All 2,311, in 25 demand-loaded slices |
| Remaining forms without complete lexical source coverage | 928 |

All previous rows/order, IDs, existing addition records, recordings, null audio
bindings, source trees, editorial meaning decisions and corpus measurements were
preserved. Source availability is not independent linguistic or historical review.

The immutable imported list is in
[selection.json](../importer/data/wiktionary-character-expansion/selection.json).
The live available-candidates CSV is now empty because the selected entries have
been imported; it is not the batch history. The
[import report](wiktionary-character-import.md) and
[source guide](../importer/data/wiktionary-character-expansion/README.md) retain
the scope, evidence, licences and repeatable commands.

## Runtime loading

Use the existing shared catalogue loader. Section files are separate storage;
they do not establish independently loaded tab catalogues. `loadCatalog()` fetches
the shared metadata, section rows and required sidecars coherently, publishes
`catalog.version`, and lets the versioned shared indexes refresh.

| Asset | Frontend contract |
| --- | --- |
| `/data/characters.json` | Exact glyph/readings/English/note/optional-script tuples. Runtime fetch; never import into a page bundle. |
| `/data/catalog.json` | Existing metadata plus `characterAdditions.records` and the separate `batches.wiktionary-character-expansion` source binding. |
| `/data/catalog_ids.json` | Authoring/interoperability export of exact selectable IDs. Not a new required browser request. |
| `/data/etymology/index.json`, `glyphs/` | Existing lazy Howell/Shuowen availability, routing and source shards. |
| `/data/etymology/wiktionary/index.json`, `glyphs/` | Independent lazy Wiktionary source handoff. Preserve its own status, integrity and attribution. |
| `/data/character-mnemonics/index.json`, `glyphs/` | Separate lazy Make Me a Hanzi Facts hints; these are not historical etymology. |
| `/data/finder-medians.json` | Lazy drawing-finder index using recorded geometry only. |
| `src/data/finder-missing.json` | Small shared static availability list; no per-card outline probe is needed. |
| `/fonts/wiktionary-character-expansion/rare-*.woff2` | CSS `unicode-range` fallback slices, requested only for displayed glyphs. No preload. |

Deploy rows, metadata, generated indexes and font assets together. Importer source
archives/reports are offline evidence and must not become browser dependencies.

## Shared APIs to keep using

| Need | Existing entry point / rule |
| --- | --- |
| Catalogue readiness | `loadCatalog()` / `catalog.version` in `src/lib/catalog-store.ts`. Preserve shared loading and version invalidation. |
| Character browsing | `libraryEntries('Characters')` in `src/lib/character-library.ts`. Do not build a parallel list from raw JSON. |
| Written-form lookup | `glyphIndex()`; it retains the established cross-section priority. A known Characters selection still uses its exact `Characters:<glyph>` ID. |
| Breakdown navigation | `decompositionDestination()` / the shared decomposition lookup, whose priority is exact Components, Characters, then Radicals. |
| Library URLs | `libraryDestination()` and existing router helpers. Preserve script preference, exact selection, URL history and shared paging. |
| Addition provenance | `characterAddition(glyph)`. It validates the complete original tuple; stale or edited tuples fail closed. |
| Source primary | `primaryReading()` / `isPrimaryReading()`. A source-selected primary does not establish a sense split. |
| Per-reading English | `readingMeanings()` / `readingMeaning()`. A null result means the combined gloss must remain unpartitioned. |
| All-readings source text | `readingPopupData()`, the existing popup and shared meaning renderers. Wiktionary/combined dictionary overviews must not be labelled Unihan. |
| Radical facts | `characterDictionaryRadicals()` and `glyphRadicalLinks()`. These are dictionary assignments, independent of graphical radical-family form identities. |
| Meanings/presentation | `glyphPresentation`, existing meaning adapters and `MeaningText`; retain provenance and inline form descriptions. |
| Pronunciation | `characterAudioRequest()` / the shared `audio.ts` pipeline and `AudioPlaybackIcon`. Keep the exact selected reading. |
| Writing availability | `strokeOutlineMissing()` / `drawUnavailable()` in `src/lib/stroke-availability.ts`; use shared geometry loading only when available. |

Search and usage links discover the new records through these existing adapters.
Keep the versioned glyph index in reading-popup preparation; replacing it with a
full catalogue scan per search result reintroduces the measured slow search path.

## Readings, meanings and script scope

`characterAdditions` extends the existing source-bound format:

- `recordedRow` binds the entire raw tuple, including optional script metadata.
- `readings` contains source-backed reading/English pairs where supplied.
- Optional `primaryReading` designates a sourced pronunciation independently of
  a combined character-level gloss.
- `definitionSource` can be `unihan`, `cc-cedict`, `wiktionary` or null. Preserve
  the recorded source links and notes rather than assuming every overview is Unihan.

For 289 records, `readings` is empty and the raw tuple keeps multiple readings
together. `readingMeanings()` returns null. Their source primary remains useful
for Sound filtering, but the frontend must not copy the combined English into
every secondary reading or manufacture a reviewed sense partition.

Taiwan-only readings remain secondary on Common/Simplified/unknown forms;
recorded Traditional forms prefer explicitly sourced Taiwan readings. Unihan's
two-value kMandarin order has documented CN/TW scope. A Taiwan attestation does
not erase another source's unqualified/Mainland attestation for the same reading.
Unqualified alternatives retain their source order. Never derive script or locale
from appearance, normalization, a font's shape or a dictionary's location.

944 new raw rows have no established script classification. Preserve that missing
source field and the existing shared presentation behavior; do not write a guessed
classification back into data.

〇 has its own `Characters:〇` record, líng and “zero”, with no supplied Unihan
radical/count. Missing facts stay absent, not zero. 尛 mó uses a separately checked
ancient-form description; the two-syllable sānxiǎo slang gloss is not its meaning.
Existing 齉 nàng remains intact, including its earlier pronunciation/outline sources.

Neutral/missing recording bindings stay null. The 2,766 recorded bindings do not
authorize playing a neighbouring tone, borrowing a word's audio or inferring a
standalone reading from a word. This batch also fills two additional neutral Sound
gaps; the recorded sound inventory itself remains unchanged.

## Etymology, usage and graphical identity

The Wiktionary source is already integrated through `src/lib/glyph-notes.ts` and
the existing display-etymology resolver. Continue using the shared Etymology/Facts
components rather than reading raw shards from a new component.

An imported lexical record does not imply it owns a historical note. The 443
reference-only additions have exact library identities but no selected Wiktionary
glyph-origin headword. Display source absence/availability through the existing
index statuses. Held lexical rows can supply pinyin/English without qualifying as
glyph-origin entries. An exact headword remains attributed and unreviewed.

Keep exact source glyphs, record IDs, numbered IDS tokens, PUA forms, occurrence
paths and contextual identities separate. A new dictionary radical assignment
does not create a radical-family form key, component identity, decomposition tree
or stroke mapping. Continue using the shared source-attached decomposition renderer.

Vocabulary usage keeps each word's own reading and recording. A glyph link may
now open its exact character card; it must not replace the word's pronunciation.
Corpus ranks remain exact-glyph and independent across Written/SUBTLEX/Chipola.
Unavailable ranks remain unranked, with no script substitution or inferred zero.

## Fonts and drawing

The shared font stacks retain their existing preferred fonts and Extras faces,
then `Tutor Rare Han`, then the previous platform fallbacks. Each of the 25 slices
contains at most 100 exact code points. All added glyphs have verified source and
compiled cmaps. The sources are licensed BabelStone Han/Plangothic, with derivative
names changed and original notices retained beside the public files.

This is a common fallback appearance, not newly authored matching Kai/Sans/Serif
designs. Do not select another code point to obtain a visually similar glyph.
Use `Array.from` / `codePointAt` for supplementary characters.

Font outlines are not handwriting data. Where no exact recorded stroke geometry
exists, keep Draw unavailable and exclude the entry from drawing rounds through
the shared availability adapter. 龘 is a regression case: it remains searchable
and unranked, but has no supplied drawing outline. Never derive stroke paths or
names from a font, IDS tree, radical or related character.

## Performance and release expectations

| Measured gzip transfer | Before | After |
| --- | ---: | ---: |
| Character rows | 196,101 B | 258,362 B |
| Shared catalogue metadata | 499,596 B | 736,784 B |
| Combined | 695,697 B | 995,146 B |

The increase is **299,449 B (~293 KiB)**, including source metadata. A tuple-only
estimate understates it. Font slices total 781,656 B, with the largest slice
41,724 B, and are fetched only when needed. Etymology remains separately lazy.
Mobile latency and runtime RAM were not benchmarked; do not promise a fixed
millisecond or sub-250-KB memory cost from these transfer measurements.

Keep existing paging/card density and the shared search/filter caches. Avoid
per-card requests for the catalogue, rebuilding global lookups during rendering,
or preloading every font or etymology shard.

## Acceptance and known limits

1. Verify all 12,438 selectable Characters resolve and new IDs are stable after
   reload, paging, script changes, back/forward navigation and saved selection.
2. Verify exact glyph lookup for 〇 and a supplementary-plane addition; check font
   rendering in all three style settings and on a device without rare system fonts.
3. Check 㪅: its source primary is gèng, gēng is searchable, and the unpartitioned
   gloss is not turned into per-reading definitions.
4. Check 㻇: its overview identifies Wiktionary rather than Unihan. Check 尛: mó
   keeps its own ancient-form description and no borrowed slang gloss.
5. Open exact-headword and reference-only additions from existing notes. Preserve
   historical-source statuses, parent-record context and independent word audio.
6. Check 龘 remains in the library but outside drawing rounds; existing drawable
   齉 remains available through its previously recorded exact source.

Validation completed: 205 focused frontend tests, 46 Python checks, TypeScript
checking, production build and the generated-data/source-integrity checks pass.
Three playback assertions also fail in an untouched `990ea0af` checkout: the
progress-bar child selector, accuracy CSS selector and plain-image/group role
expectation. They are documented pre-existing UI failures, not waived import tests.
On the current Node installation, test commands need
`NODE_OPTIONS=--no-experimental-webstorage` for JSDOM browser storage.

The remaining 928 absent forms are tracked in the
[partial-source audit](wiktionary-gap-lexical-sources.md): 434 pinyin-only,
65 English-only, 425 with neither and four requiring cross-source reading/sense
matching. Do not turn these into confirmed entries by inferring missing fields.

## Script-form wording review (2026-12-22)

Current frontend status: synced `8e0d362bb`, which adds the separate `regionalForms`
presentation layer, plain printed-shape notes and the printed-shape 1–1 marker.
It supersedes the presentation gaps recorded in the earlier review below. The 23
missing exact character entries are still pending import; the official-source
follow-up at the end supplies concrete lexical proposals for the remaining gaps.

Reviewed after syncing frontend commits through `53ddfdab0`. The latest commit
changes 20 explanations (including 说), rather than 21. Its examples distinguish
the mainland 2013 character list from the project's OpenCC regional conversion
tables. 说 names Taiwan 說 and Hong Kong 説 separately; 为 names Taiwan/Hong Kong
為 and mainland-list 爲; 净 does not assign 凈 to an unsupported region.
These are checks against the pinned project inputs, not fresh verification of
each region's official orthographic standard.

The relationship data also keeps 数/數 in `verified1to1` (row 2999), records
兑/兌 as `regional_variant`, and splits context-dependent 着/著 onto separate
cards. The character-variant generator, reviewed meaning sidecar and etymology
handoff all pass their current `--check` commands.

Frontend consistency work identified at `53ddfdab0` (subsequently addressed by
`8e0d362bb`):

- **Visible wording:** 67 generated notes, including 兑/兌 and 温/溫, still start
  with the technical “8,105-character table without an Appendix 1 simplification
  entry” explanation. The plain-language change does not cover them. Their
  `usageCaveat` also calls the OpenCC regional outputs regional “standards”;
  conversion-table agreement alone should not be presented as an independent
  check of official regional standards.
- **Labels and badges:** `ScriptForms` still labels those regional shape pairs
  “Simplified / Traditional”, and `VerifiedPairBadge` still requires
  `verifiedOneToOneRow`. Consequently 数/數 has a 1–1 badge and 兑/兌 does not,
  although the latter's note describes a one-to-one shape correspondence.
  Relationship type, mapping cardinality and regional preference need separate
  presentation decisions. Keep `verified1to1` unchanged: it also controls Sound
  grouping and reviewed meaning behavior. A display-only correspondence must
  not authorize shared lexical readings, meanings or recordings.
- **Evidence popup:** keep the technical evidence and source link under the
  spelling note's (i). The 说 evidence string currently names Appendix 1 and
  `STCharacters` but omits `TWVariants`/`HKVariants`, despite using regional
  table data in the explanation. If changing this string, update the generator
  and regenerate its dependent handoffs rather than editing runtime JSON alone.

The earlier overlapping regional-pair implementation was preserved in a named
Git stash, “Preserve pre-sync regional pair draft; superseded in part by frontend
wording work”. It was not reapplied over these frontend changes; inspect it
before selectively reusing anything.

Review validation: 53 tests across character variants, script forms, spelling
notes, pair badges, syllable-character grouping and own-character meanings pass.
The spelling-note test's router mock was updated to supply `useLocation`, which
the current detail card requires. Runtime wording and data were not changed by
this review.

### Wider regional coverage follow-up

The [complete Taiwan/Hong Kong table audit](taiwan-hong-kong-character-coverage.md)
now checks every key in the pinned regional character tables independently of
the 2,006 app pairs. It finds 66 ordered-output differences: 58 first-target
differences and eight alternative-list differences. Of these, 60 touch raw
character rows and 18 of those have no associated pair in the group dataset.
Examples include 峰/峯, 群/羣, 檐/簷, 污/汙 and 泄/洩.

Existing notes also need review: 里/裏/裡 lacks named regional outputs, 卫/衛
mentions only the Hong Kong alternative, and 台's regional caveats are held in
unrendered `lexicalEvidence.additionalRegionalCaveat`. The JSON report preserves
the exact table lines and currently displayed note fields for all 66 entries.
The presence of an association note is not proof of complete coverage.

Twelve keys have multiple candidates on at least one side. Preserve alternatives,
sense scope and independent lexical records; these findings do not authorize
new `verified1to1` entries, catalogue merges or reading/meaning inheritance.

The [source-availability follow-up](regional-character-import-sources.md) checks
the 23 exact forms absent from Characters: 17 have readings and English together
in pinned Unihan or CC-CEDICT, while 挩、捝、涗、涚、蒀、蒕 have pinyin only in
those sources. None has an exact headword in the preserved Wiktionary subset.
Source differences remain explicit: 叄 has Unihan cān vs CC-CEDICT sān with different
source coverage; its Unihan aggregate definition does not bind ginseng to cān.
搵's Cantonese wěn entry must remain separate from literary Mandarin wèn;
梲/棁 have different primary tones. This is an offline source review, not an import.
Every candidate now has an explicit source-by-source reading/English comparison,
the actual review finding and existing source-mentioned app records. The latter
come through the shared hydration/reading adapters, so 參 shows its current
cān/sān/cēn/shēn split rather than only the original combined tuple. The English
and readings of those context records never become the missing form's own data.

Audit portability: the earlier five cross-checkout checksum mismatches were caused
by CRLF/LF differences in repository JSON/TypeScript. Their fingerprints now
canonicalize CRLF to LF only; upstream source tables keep exact-byte SHA-256
bindings. Both cases have regression coverage and a standing `AGENTS.md` rule.

The later [official-source follow-up](regional-character-official-review.md)
adds exact Taiwan MOE/CNS evidence and a qualified Hong Kong committee source for
13 candidates. All six earlier description gaps now have direct official Chinese
definitions or exact variant descriptions. These are concrete lexical proposals;
translated English is labelled editorial and no character import is performed by
the audit. 叄 has an exact MOE sān/formal-three entry; its Unihan overview stays
preserved. 捝/涚/蒀 use explicit variant descriptions rather than borrowed full
lexicons. 蒕 retains compound scope. Taiwan 梲 zhuó/tuō and Hong Kong 棁
zhuō/tuō/ruì remain separate source statements; do not silently merge their tones
or sense partitions. Unresolved 蔘 sǎn, 輼 yūn and 鋭 duì/yuè mappings remain held.
