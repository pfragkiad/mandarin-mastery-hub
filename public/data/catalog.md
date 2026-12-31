# Glyph catalogue data layout

This document describes the section-file migration for other engines, importers, and maintainers. Paths below are relative to the repository root. The application still exposes one logical catalogue through `src/lib/catalog-store.ts`; the JSON storage is split by glyph section.

## Directory usage guides

| Location | Responsibility | Local guide |
| --- | --- | --- |
| `public/data/` | Standalone runtime JSON and shared public source records | [README](README.md) |
| `src/data/` | JSON imported through TypeScript, either immediately or in lazy chunks | [README](../../src/data/README.md) |
| `importer/data/` | Source files used only by offline importers | [README](../../importer/data/README.md) |
| `reports/` | Standalone offline analysis and review documents | [README](../../reports/README.md) |
| `scripts/` | Import and build code that reads sources and writes runtime outputs | [README](../../scripts/README.md) |

Each active data subdirectory also has its own usage README. This directory split controls packaging and loading, not privacy: data fetched by or bundled into the public app can be downloaded by its users.

Character example sentences remain separate from catalogue identities, readings and
meanings. The [sentence annotation contract](TATOEBA_SENTENCES.md) describes the lazy
Tatoeba sidecar, latest review provenance and per-sentence source/warning hints.

## Runtime demand

`src/lib/catalog-demand.ts` declares initial route needs. Vocabulary's first grid
loads complete card metadata immediately through `loadCatalogMetadata()`;
`usage-order.json` waits for a ranked screen, detail card, quick card, global
Search or rare-Han speech. Preferences, the Lessons index, the unselected Sound
chart and Pinyin drills do not request the catalogue on entry. `loadCatalog()`
retains the full metadata-plus-usage contract for existing consumers. Both loads
share in-flight requests and retry independently after failures. Ranked libraries
and games retain loading feedback until complete source tables are ready.

This changes request timing only. Metadata, exact record IDs, tuples, corpus
ranks, denominators, ordering and public data URLs remain unchanged. Browser TTS
for extension Hanzi waits for written ranks on its first click before selecting
the existing exact-reading familiar homophones; failure/cancellation never starts
an unsupported or stale utterance. This is separate from any future compact
Vocabulary index/record-pool work.

## Migration from the monolithic catalogue

Previously, `public/data/catalog.json` contained `characters`, `radicals`, `components`, and `strokes` arrays together with shared data. Strokes were extracted first. The remaining three row arrays now also live in separate files. `catalog.json` has schema `version: 2` and contains no glyph section arrays.

This is a storage change. All recorded rows, row ordering, exact glyphs, readings, meanings, notes, script metadata, trees, audio attachments, and provenance were preserved. The source description remains the recorded import description. No records were reclassified or deduplicated during the split.

Deploy the shared file and all section files together with the updated loader. Consumers that formerly read `catalog.characters`, `catalog.radicals`, or `catalog.components` directly from the JSON file must join the corresponding files. There is no fallback to embedded section arrays.

## Files and ownership

| File | Top-level content | Purpose |
| --- | --- | --- |
| `public/data/characters.json` | `{ "characters": [...] }` | 12,647 raw rows: original 9,575 plus 571 app/corpus, 20 Pinyin, 2,311 Wiktionary-related, 23 regional and 147 [meaning-reference word character additions](../../importer/data/vocabulary-references/characters/README.md). Presentation excludes the same 39 pure components, leaving 12,608 Characters entries. |
| `public/data/components.json` | `{ "components": [...] }` | 1,843 raw component rows at migration time. |
| `public/data/radicals.json` | `{ "radicals": [...] }` | Exactly 214 Kangxi heading rows; variants remain in their family sidecars. |
| `public/data/strokes.json` | `{ "strokes": [...] }` | 38 stroke-type rows, including recorded symbols, readings, descriptions, and source notes. These are not handwriting paths. |
| `public/data/catalog.json` | Shared fields described below | Import metadata, decompositions, pronunciation bindings, and reviewed annotations shared across sections. |
| `public/data/character-meaning-normalizations.json` | `{ schemaVersion, reviewSha256, pairs }` | Separate editorial English gloss decisions for reviewed script pairs. Base catalogue imports must preserve this sidecar. |
| `public/data/translation-sense-leads.json` | `{ schemaVersion, reviewSha256, entries }` | Compact authored sense text plus exact source English for card leads/counts. Loaded with the catalogue; the complete `translation-senses.json` remains lazy. Generate/check with `scripts/import-translation-senses.py`. |

The shared `catalog.json` fields are:

- `version`: on-disk schema version, now `2`.
- `source`: recorded description of the imported reference sources.
- `trees`: exact-glyph Make Me a Hanzi decomposition trees. Their structure, positions, and source identity must remain unchanged.
- `readingAudio`: exact glyph → exact reading → recording ID or null.
- `audio`: recording ID → attachment, including CDN URL and source/license metadata. Media binaries remain outside the repository.
- `componentRadicals`: exact component glyph → dictionary radical, sourced from Unihan kRSUnicode.
- `characterAdditions`: separately source-bound metadata for the [571-record expansion](../../importer/data/character-expansion/README.md), Pinyin coverage and [Wiktionary-related batch](../../importer/data/wiktionary-character-expansion/README.md). Each binds the complete original tuple, per-reading glosses where supplied, attributed sources, script evidence and exact Unihan dictionary-radical assignments. An optional source-selected `primaryReading` identifies pronunciation order independently of an unpartitioned multi-reading gloss; its original tuple must still match. Empty `readings` never creates a sense split. Hydration and shared lookup indexes stay versioned and exact-row guarded. This is source coverage, not editorial-sense approval; no eager page import or startup request is added.
- `readingRevisions`: owner-reviewed reading changes with their sources and approval metadata. An entry with a complete `recordedRow` additionally applies its preferred `reading` to Characters at hydration only while the exact original tuple still matches; legacy entries without that binding remain documentary. Optional `recordedSections` binds additional exact `radicals`/`components` tuples reviewed explicitly for the same correction; other sections never inherit it automatically. Optional `readingAudio` may add only an attachment already bound to the same exact reading elsewhere. The original on-disk row and audio remain untouched.
- `readingMeanings`: per-reading meanings from owner-requested source review, guarded against the current recorded combined meaning and reading list. Records retain attribution, source URL, optional `sourceLinks` (label/URL pairs), and optional regional/historical `note`. Shared-meaning alternate pronunciations keep identical glosses so the existing renderer groups them with independent speakers. The source popup retains the original Unihan definition alongside the additional sources.
- `meaningPointers`: owner-reviewed links from a recorded sense to the related character that owns it.
- `definitionSupplements`: independent source-bound English definitions, unattested-meaning notes, and practical English leads before recorded usage-only meanings (`schemaVersion`, `reviewSha256`, optional `wiktionaryReviewSha256` / `practicalReviewSha256` / `practicalFollowupReviewSha256`, `records`). Each record retains its complete original tuple, English adaptation or unattested note (`unattested: true`), optional per-reading `readings` map, source URL, attribution and scope note. Practical leads additionally bind `recordedReadings` and set `practicalUsageLead: true`; hydration applies them only after the original source/review reading maps match in full. Other readings and exact usage wording remain intact. The shared `definitionSupplement`/meaning adapters validate exact tuples and readings without rewriting rows, importing word pronunciations or borrowing contextual component data. Generate/check with `scripts/import-missing-character-definitions.py`; see the [source review](../../importer/data/character-meanings/README.md), [practical-gloss contract](../../importer/data/character-meanings/practical-glosses/README.md) and [Wiktionary placeholder definitions](../../importer/data/wiktionary-character-expansion/definitions/README.md).

Section membership belongs to the section file. Shared fields must not be copied into each section file. Keep independent sidecars such as `radical-identities.json`, `radical-strokes.json`, `usage-order.json`, `character-variants-v1.4.0.json`, and per-glyph enrichment files in their existing roles. In particular, `radicals.json` contains library headings; `radical-strokes.json` contains family-qualified exact forms, variants, stroke sequences, and provenance.

`usage-order.json` also holds three independent character frequency sources under
`characterFrequencySources`: `written`, `subtlex` and `chipola`. Preserve these on
base imports; frequency additions do not change section rows or record IDs. See
the [frequency field contract](README.md#three-character-frequency-sources) for
rank/individual/cumulative percentages, source denominators and missing values.

## Row format and identities

Each section uses the same `CatalogRow` tuple:

```ts
[glyph: string, reading: string, meaning: string, note: string, script?: CharacterScript]
```

Preserve tuple positions, optional fields, exact Unicode strings, and source ordering. A missing reading stays missing; component names and family readings are not lexical pronunciations. Use recorded script metadata rather than character shape or normalization.

The library still creates record IDs as `${kind}:${glyph}`, where `kind` is `Characters`, `Components`, `Radicals`, or `Strokes`. Do not merge same-glyph records across kinds. A saved radical variant additionally retains its heading and exact family form key. File separation must never change bookmarks, URL selections, record links, or variant identities.

The [component metadata patch guide](../../importer/data/components/README.md)
records five Unicode-backed family identities and the separate descriptive label
for 龶. These are presentation metadata; source rows, lexical readings, dictionary
radicals, IDS and geometry stay intact. No new family form keys are generated.
The same guide documents a separate four-record meaning-first form-reference
subset under `src/data/`: three exact same-reading old variants reuse their linked
record's meaning, while 龹 exposes related 卷 context with independent pronunciation.
The browser validates both source and target tuples before showing those annotations.
The separate `src/data/component-presentation-review.json` export supplies the
owner-requested 龶 name, ⺊/𠘨 family senses and qualified-only ⺀ ice policy.
Generate/check with `node scripts/import-component-presentation.mjs --write` /
`--check`; shared adapters validate exact component/parent tuples and family
membership before applying these presentation decisions.

For lesson authoring and external consumers, [catalog_ids.json](catalog_ids.json)
exports the exact selectable Characters records as `{ "characters": { "次": "Characters:次" } }`.
Generate it with `node scripts/export-catalog-ids.mjs`, or verify it with the same
command followed by `--check`. The exporter joins the shared metadata and section
files and uses `libraryEntries('Characters')` so component-only forms are excluded
while ordinary characters that also have radical identities remain Characters.
Keys are exact recorded glyphs, without normalization or simplified/traditional
substitution; values are the adapter's record IDs. The app does not automatically
fetch this authoring export. Regenerate it after character membership or identity
rules change; the catalogue source files remain authoritative.

## Browser loading and the shared interface

`loadCatalog()` in `src/lib/catalog-store.ts` fetches the shared file, all four row files, the existing required sidecars and compact `translation-sense-leads.json` concurrently. Loading remains lazy at the catalogue level: the JSON files are fetched at runtime and are never imported into page bundles. The complete reviewed `translation-senses.json` still loads only when All readings opens. This migration does not introduce independent per-tab loading, because cross-section search, lookups, and practice need a coherent catalogue.

`CatalogFile` describes the shared JSON payload. `CharacterFile`, `RadicalFile`, `ComponentFile`, and `StrokeFile` describe the section payloads. `CatalogData` is the in-memory join of `CatalogFile` with the character, radical, and component rows. Hydration receives strokes as the existing separate fourth argument:

```ts
hydrateCatalog(
  { ...metadata, characters: characters.characters, radicals: radicals.radicals, components: components.components,
    meaningNormalizations: meaningNormalizations.pairs, // separately fetched editorial sidecar
    translationSenseLeads: senseLeads }, // compact authored card leads; full sense review stays lazy
  radicalIdentities,
  radicalStrokes,
  strokeCatalog,
);
```

Production consumers should await `loadCatalog()` and use `catalog`, `libraryEntries()`, or existing presentation adapters. Do not fetch section files independently in UI components. The loader shares concurrent requests, waits for every required request before publishing the catalogue, and allows retry after a failed request. Hydration mutates the existing row arrays in place and then increments `catalog.version` so caches and workspace consumers recompute. That runtime counter is distinct from the on-disk schema `version`.

For another engine, the equivalent Python join is:

```python
import json
from pathlib import Path

root = Path('public/data')
catalog = json.loads((root / 'catalog.json').read_text(encoding='utf8'))
for section in ('characters', 'radicals', 'components', 'strokes'):
    catalog[section] = json.loads(
        (root / f'{section}.json').read_text(encoding='utf8')
    )[section]
```

This joined object is an in-memory view. When writing a correction, update the owning file instead of writing the joined object back into `catalog.json`.

## Importers and maintenance

Reviewed script-pair English definitions come from the independent
[meaning-normalization review](../../importer/data/character-meanings/README.md).
The loader fetches its generated sidecar with the catalogue; shared meaning adapters
apply its glosses only while both Characters tuples, all affected lexical sibling rows,
readings and ordinary script associations still match. Source popups retain original
definitions. Explicit equivalent pairs share the simplified form's existing vocabulary
lead for the same reading; arbitrary script forms never borrow vocabulary or pronunciation.
The sidecar covers 74 pairs, including 12 identical lexical glosses whose recorded
hexagram annotation is retained on both forms. Extra lexical senses and contextual
correspondences remain separate; see the full
[association audit](../../reports/character-meaning-normalizations.json).

After any base catalogue or variant reimport, run
`python scripts/import-character-meaning-normalizations.py --check`.
Unchanged imports retain the corrections automatically because neither the review nor
the runtime sidecar lives in `catalog.json` or a section file. Changed source tuples
disable affected decisions until explicitly reviewed; `--write` regenerates only the
sidecar and report, never the imported rows.

The complete [reading audit](../../reports/character-reading-meanings-audit.md)
is maintained from [preserved sources and explicit editorial mappings](../../importer/data/character-readings/README.md).
`python scripts/import-reading-meanings.py --write` updates only `readingMeanings`
and explicitly reviewed `readingRevisions`
and the offline audit reports; `--check` verifies reproducibility and exact source/row
bindings. The 2026-11-25 audit covers all 75 multi-reading Characters tuples:
75 have sourced mappings, including regional/shared meanings. Specialist
geographical-name and lexicographic sources resolve 崾 without changing its
recorded readings; its landform/name meanings remain qualified by source and region.
The 2026-12-13 supplement adds the owner-requested missing `gèn` for 艮,
bringing coverage to 76 records. Its exact Characters, Radicals and Components
tuples show separate `gěn` lexical and `gèn` trigram/hexagram senses, each with
its own existing syllable recording. Original imported rows remain intact.
The explicit 伲 reconciliation uses dictionary `nì / nǐ` at runtime,
retaining original Unihan `ní / nǐ` on disk and disclosing the source disagreement.
剖 similarly restores dictionary `pǒu` while preserving imported `pǒ`, groups
its shared meanings with `pōu`, and uses the existing exact `pǒu` recording.
Existing historical/etymology cards, source text, glyph IDs, recordings and geometry stay intact.

The separate [broader reading-coverage audit](../../reports/character-reading-coverage.md)
compares every existing character and radical heading with the pinned dictionary,
including readings absent from the source tuples. It documents the current
`readingMeanings` / `readingRevisions` augmentation fields, checks shared display
formatting, and records the existing historical-section coverage independently.
Its candidate list is offline review material; generating it does not add runtime
meanings/readings or replace the existing historical sections.

Applied entries from the active catalogue-wide pronunciation expansion use these
same runtime fields. The [unified additions audit](../../reports/catalogue-pronunciation-additions.json)
contains only applied additional-information records, with separate evidence and
direct dictionary references for every tone-marked reading. Supplementary regional
and historical readings remain qualified in their own glosses/notes. The authored
review binds any metadata replacement to the complete `supersedesReadingRevision`;
its previous source attribution remains in the review history. This does not
regenerate or replace the independent historical sections.

Contextual annotations can read `recordedCatalogRow()` to obtain the exact source
tuple behind a validated pronunciation overlay. Both the original and display
snapshots must remain unchanged; either edit fails closed. This keeps reviewed
component links and unrecorded variants' family readings independent of added
lexical pronunciations. The normalized script-pair sidecar remains preserved when
an explicitly bound per-reading review supersedes its combined display.

An explicitly bound sibling tuple may originally list fewer readings of the same
glyph and identical lexical definition (Components:了 and Components:发). Its own
complete original tuple is validated independently; its original readings must
be a subset of the recorded Characters readings. This does not authorize applying
lexical readings to contextual component names or other glyphs. The additions
audit records missing readings per exact record ID as well as per glyph.

| Importer | Catalogue files it reads or updates |
| --- | --- |
| `scripts/import-radical-strokes.ts` | Reads heading rows from `radicals.json` and stroke symbols from `strokes.json`, alongside the supplied versioned radical-family source; owner-reviewed Unicode EquivalentUnifiedIdeograph links (⺴ → 冗) take the linked ideograph's exact cnchar-order strokes instead of the source sequence, with that provenance. Writes `radical-strokes.json`. |
| `scripts/import-radical-identities.py` | Reads `radicals.json`, `characters.json`, and shared `catalog.json` fields alongside its pinned sources and radical-stroke sidecar. Writes `radical-identities.json`. |
| `scripts/import-component-radicals.py` | Reads `components.json` and `radicals.json`; updates only `componentRadicals` in shared `catalog.json`. |
| `scripts/import-character-variants.py` | Reads `characters.json`. This remains the legacy Unihan exporter; its `character-variants.json` output does not replace the active owner-curated `character-variants-v1.4.0.json`. |
| `scripts/import-character-enrichment.py` | Continues reading decomposition trees from shared `catalog.json`; does not require row files. |

Importer-only inputs belong under `importer/data/` (see [importer/README.md](../../importer/README.md)). The radical-identity importer reads `importer/data/radical-identities/review.json` and its pinned Unicode text inputs from that same directory; their bytes and checksums are preserved. Standalone offline audit, notes, and report JSON files belong in `reports/` (see [reports/README.md](../../reports/README.md)). Keep shared runtime sources at their existing URLs: variant details fetch `public/data/radical_variant_etymology_audit.json`, and the radical-family source is linked for source records and license notices. Generated runtime datasets and their embedded notes remain in their existing data locations.

Tests that need a fresh logical catalogue use `readCatalog()` from `src/test/catalog-fixture.ts`. This Node-only helper must never be imported into application code. Browser-loading tests cover the section join, retained array identities, shared concurrent requests, and retry without publishing incomplete rows. Existing library, pronunciation, radical, and practice tests cover the preserved record behavior.

Run `npm test` and `npx tsc --noEmit` to validate changes. On Windows PowerShell use `npm.cmd` / `npx.cmd` when execution policy blocks the `.ps1` wrappers. If Node's experimental web storage shadows jsdom's storage, set `$env:NODE_OPTIONS = '--no-experimental-webstorage'` for the test process.

When adding rows, also check the repository's font-subset coverage tests and the data provenance rules in `AGENTS.md`. Keep documented counts current if the underlying records change; counts above describe the migration, not a new classification rule.

## Frozen app/corpus character expansion

`python scripts/import-missing-app-characters.py --write` / `--check` imports the
owner-selected 571 exact gaps without changing existing tuples or source ranks.
525 have recorded source English and 46 have exact-tuple dictionary supplements;
all 571 now display English. 98 have no established
script classification and retain an absent optional script field. 46 records have
additional exact-headword readings, and 秌 retains both recorded dictionary radicals.
The original 214 Kangxi catalogue and exact radical-form identities are unchanged.
These are ordinary Characters records, not newly inferred radical variants.

All 571 lacked exact Make Me a Hanzi/Hanzi Writer Data records in the pinned
sources. Their Finder missing list is refreshed; no outlines, decomposition trees
or stroke names are inferred. Existing direct-G parent indexes already retain
the exact tokens and now resolve them through the shared character lookup.
Regenerate etymology and source-variant routing so formerly source-only headwords
such as 爲 have their own exact `Characters:` target. Source etymology texts,
English draft status and per-occurrence graphical evidence stay unchanged.

## Pinyin character coverage expansion

The subsequent [coverage batch](../../importer/data/pinyin-character-coverage/README.md)
adds 20 exact-source characters, including 齉 nàng, without changing the frozen
571 selection. Characters now has 10,166 raw rows and 10,127 selectable records.
`characterAdditions.batches.pinyin-character-coverage` records the separate source
and selection hashes; the existing tuple-bound adapter and shared in-memory
indexes serve the new records. The earlier importer preserves later bound rows.

哈 hà and 嚷 rāng use the established reading-review/revision pipeline with their
explicit compound restrictions, preserving original tuples and previous senses.
Exact Sound chart syllable CDN pointers retain speaker, license and source;
neutral word pronunciations never create character readings. Sound detail lists
already include validated secondary readings unless the learner disables
Secondary entries. The coverage audit counts them regardless of that preference.

Rare font points use the existing Kai/Serif/Sans families and exact demand-loaded
ranges, including a tiny original-WenKai web subset under `public/fonts/`.
No character geometry, decomposition or historical identity is inferred.

## Explicit pronunciation-note continuation

The [13-case post-expansion review](../../importer/data/character-readings/post-expansion-selection.json)
uses the existing exact-tuple `readingRevisions` and `readingMeanings` overlays.
A valid reviewed revision takes priority over `characterAdditions`' initial
reading list; source rows and addition evidence remain unchanged. Eight exact
Taiwan notices lead their recorded Traditional forms; Taiwan readings on shared
forms stay secondary. Unqualified alternatives never receive a regional priority
by inference. Existing primary/sense/audio adapters and Sound detail matching
use the resulting order, with no new lazy-data request or page-bundled source.
