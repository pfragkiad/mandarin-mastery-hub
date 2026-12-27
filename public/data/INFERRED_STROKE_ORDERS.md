# Inferred geometry: working Draw, Trace and Recall

The runtime handoff now supplies **123 drawable inferred glyphs**: **122
Characters and one Components record**. The shared frontend loads these forms
into its existing Hanzi Writer, enabling Draw, Trace, Recall, playback, Step and
Reset with inference context. An evidence list alone does not satisfy this contract.

The original 53 parent-extracted forms are joined by **70 additional Characters**:
**69 source-attested repeated forms and 冇**, extracted by removing 有’s two inner
horizontals. All added forms have real paths and medians, not direction summaries.

## Runtime lookup and priority

1. Load `/data/inferred-stroke-orders.json` lazily. Its envelope is schema version
   2, format `mandarin-inferred-stroke-orders`.
2. Select `records[exactRecordId]`. The `glyphs` index never aliases Characters,
   Components, Radicals, or family/form selections.
3. Validate that record's evidence through `src/lib/inferred-stroke-orders.ts`.
4. Fetch `geometry.file` under `/data/inferred-stroke-outlines/`. Validate its
   raw-byte SHA-256, exact identity, source proof, path count and median count.
5. Supply those paths and medians to the existing native writer. Practice and
   scoring use this particular inferred form.

Exact recorded standalone geometry has priority. Only a confirmed missing
outline activates this fallback; a network failure does not. No original
outline, catalogue record, source IDS, enrichment mapping or etymology note is
modified. Derived forms never supply geometry for another derivation.

All exported records explicitly set `drawAllowed`, `traceAllowed`, `recallAllowed`
and `scoringAllowed` to true. `standaloneGeometry: false` means these forms are
not recorded standalone standards; it **does not disable practice**.

## Two independent evidence routes

**Parent-occurrence extraction (53 glyphs).** Every included parent, including
exceptions, must retain its current tree, raw geometry, count and exact direct-G
expression/qualifier/occurrence tuple. The target must still occur at that path.
Assets have format `mandarin-parent-extracted-strokes`, schema version 1. Their
single uniform positive scale and translation preserve the selected original
curves, control points, medians and stroke order. The [BabelStone audit](../../reports/babelstone-stroke-candidates/README.md)
retains the independent boundary reviews and unresolved occurrences.

**Source-described construction (70 Characters).** `sourceDerivation` binds an
exact Characters headword to an individual Wiktionary entry, exact text SHA-256,
original source locator, page/history links and attribution. The existing
`glyph-notes.ts` loader validates the indexed shard bytes and exact association;
the inference adapter checks that the construction proof still matches.

These records use `parentOccurrences[].directG: false` with explicit
`evidenceKind: "source-described-construction"`. They do **not** claim that the
target is a direct-G leaf of the source glyph. Each occurrence and each
`sourceParts` entry remains separate, including repeated uses of one original.
Every source part must still have its exact recorded original geometry, count,
and tree binding where a tree exists.

Construction assets have format `mandarin-source-composed-strokes`, schema
version 1, with `sourceDerivation`, `parts`, `strokes` and `medians`. Each part
records its original file/SHA-256, selected indices and positive x/y scale and
translation. Recorded curves and median vertices survive intact. Layout slots
compress the source square; no missing curve or stroke is drawn from prose.

For repetitions, the source explicitly identifies the repeated graphical parts;
AI review records the exact code point's font layout. Parts follow the owner's
**top-to-bottom, then left-to-right** order, with each part's original stroke
order retained. This is an inferred practice convention, not a claim that the
source documents a standardized stroke order. Contextual forms stay separate:
𠆧 uses original 亻 and 人 geometry, with the exact family-9/form-9-1 context
retained; no standalone 人 outline is relabelled as 亻.

See the [construction audit and paired geometry viewer](../../reports/source-derived-strokes/README.md).

## Notes, alternatives and Recall

The shared warning and evidence disclosure distinguish parent extraction from
source-described reconstruction. Source text stays attributed. Null source
stroke names do not prevent using actual paths; estimated name fallbacks retain
their existing labels. Geometry never comes from `sequence.start`, `sequence.end`
or a stroke name.

**Eight** forms have a practice count differing from the unchanged catalogue:
six earlier parent extractions plus **䖃 (24 versus 27)** and **𤆁 (36 versus 35)**.
The latter reuse the actual recorded 若/泉 forms. Show both counts as an inferred
form warning; never silently refresh catalogue counts. **燚 and 犇** also retain
their existing cnchar-order alternatives, whose contextual names differ from
the repeated standalone source strokes.

Recall uses the existing native quiz with outlines, automatic hints and stroke
answers hidden. Source examples and evidence panels stay under the same Reveal/
completion lock. Animation, Pause/Resume and Reset retain their native behavior.

## Acceptance examples

- **𠂆**: two strokes extracted from 反 `[0,1]`, 撇 → 撇. 厂 remains a separate
  exact glyph and source mapping; 戶 remains an ambiguous occurrence.
- **冇**: keep 有 `[0,1,2,3]`, remove inner horizontals `[4,5]`; four strokes,
  横 → 撇 → 竖 → 横折钩. This has a source-removal proof, not a direct-G proof.
- **囍**: two original 喜 forms, left then right; **24** practice strokes.
- **驫**: three original 馬 forms, top then lower left then lower right;
  **30** practice strokes.

## Reproduce and validate

```sh
python scripts/audit-babelstone-stroke-candidates.py --write
python scripts/audit-babelstone-stroke-candidates.py --check
python scripts/audit-babelstone-stroke-candidates.test.py
python scripts/source-derived-strokes.test.py
npx vitest run src/lib/inferred-stroke-orders.test.ts src/components/tutor/writing-practice.test.tsx
node scripts/inferred-stroke-practice.test.mjs
```

The native test constructs all **123** assets and completes **246** real Trace/
Recall rounds using the transformed original medians. Forced acceptance and
automatic hints are disabled. This checks native engine compatibility; the
source/construction checks independently validate the evidence and geometry.

Repository-text fingerprints use UTF-8 with CRLF converted to LF only, tested
under both checkout styles. Original geometry, pinned source archives, indexed
source shards and fonts retain exact byte checksums. Generated outline assets
also bind exact bytes; their directory disables Git newline conversion. See
the [asset guide](inferred-stroke-outlines/README.md).
