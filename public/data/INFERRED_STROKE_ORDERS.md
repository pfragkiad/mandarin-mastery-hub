# Frontend handover: enable Draw / Trace / Recall for inferred glyphs

**The required outcome is a working writing square with Trace, Recall,
Play/Pause/Resume, Step where supported, and Reset. An ordered text list or an
evidence report alone does not complete this task.** Keep the inference warning
and supporting examples as context around the existing writer.

The handoff now includes **53 drawable inferred glyphs**, with actual extracted
stroke paths and medians. These are geometry-backed practice forms. All
classifications, source differences and record identities remain explicit.

## Data to consume

1. Fetch `/data/inferred-stroke-orders.json` lazily. Its envelope is now
   **schemaVersion 2**, format `mandarin-inferred-stroke-orders`.
2. Select `records[exactRecordId]`, such as `Characters:𠂆`. `glyphs` is an
   exact-glyph index, never an identity alias between Characters, Components
   or radical family/form selections.
3. Validate all included parent evidence, then fetch the record's
   `geometry.file` under `/data/inferred-stroke-outlines/`.
4. Verify the geometry file's **raw-byte SHA-256**, `recordId`, `character`,
   `derived: true`, path/median counts and source occurrence against the index.
5. Supply its actual `strokes` and `medians` to the **existing Hanzi Writer**
   through `charDataLoader`. Its JSON already uses the normal writer coordinates.

`practice.drawAllowed`, `.traceAllowed`, `.recallAllowed` and `.scoringAllowed`
are **true** for every exported record. The root policy also explicitly allows
Trace/Recall with validated parent-extracted geometry. Scores and acceptance
refer to that derived practice form. `standaloneGeometry: false` means these
are not recorded standalone standards; it **does not disable drawing**.

Preserve source priority: use an exact recorded standalone outline when one
exists. On a confirmed missing-outline 404, use this validated derived fallback.
Do not treat network failures as permission to substitute data. Do not write
these assets into original Hanzi Writer, supplementary or catalogue files.

## Required frontend changes from the current read-only implementation

- **`src/lib/inferred-stroke-orders.ts`**: accept schema version 2 and its true
  practice/scoring flags. The old `z.literal(false)` on `scoringAllowed` must
  be removed/replaced; it rejects the corrected handoff. Add a validated lazy
  loader for `record.geometry.file`, returning the path/median data to practice.
- **`characters-page.tsx`**: mount `StrokesPage` for a validated inferred order
  as well as a recorded outline. The existing `hasOutline && <StrokesPage ...>`
  gate is the reason inferred glyphs currently show no writing square. Enable
  the Draw tab's practice-mode action for inferred glyphs too, and pass their
  exact order identity into the writer. Replace the report-only body with the
  actual writer; retain evidence in a compact note or disclosure.
- **`writing-practice.tsx`**: add the validated inferred geometry fallback to
  the missing-outline load path. Reuse its existing native quiz, mode changes,
  animation, Pause/Resume and Reset. Do not implement another writing tool or
  guess quiz acceptance. Use the extracted geometry's stroke count and order.
- **`card-view.tsx`**: retain the shared warning triangle beside Draw, but
  remove the obsolete text saying Trace and Recall are unavailable. Explain
  that practice uses strokes extracted from parent occurrences.
- **Recall**: apply the existing hidden-outline and hint gates to inferred
  glyphs too. Hide stroke lists, parent examples, source paths and evidence
  details until Reveal/completion; the warning itself may remain visible.
  The current `practising && hasOutline && mode === 'recall'` heading gate must
  use validated draw capability too, or the inferred glyph leaks in Recall.

No outline should be synthesized from `sequence.start`, `sequence.end` or a
direction name. Those are summaries. Use the supplied real paths and medians.

## What the extracted geometry contains

Each asset has `format: "mandarin-parent-extracted-strokes"`, `schemaVersion: 1`,
`character`, exact `recordId`, `derived: true`, `source`, `transform`, `strokes`
and `medians`. Source metadata retains the parent, direct-G expression and
qualifiers, occurrence path, original selected indices, parent count and raw
geometry/tree checksums. Every source command, curve control point, median
vertex and stroke order is preserved under one common positive uniform scale
and translation. No missing stroke is invented or borrowed from another glyph.

`sequence` retains source names, nullable unresolved names, direction summaries
and alignment concerns. `parentOccurrences`, `excludedOrConflictingParents`,
`inferenceNote` and the audit preserve all exceptions. A null name must not
prevent drawing an existing path; any existing estimated-name fallback keeps
its usual explicit label.

Six records have `countDifference: true`: their compound-derived practice count
differs from `recordedStrokeCount`. Show the difference in the warning/details;
practice uses `strokeCount` from the derived asset. Never silently change the
catalogue count or claim that the alternate practice form is an official
standalone standard. The inference note already spells out both counts.

## 𠂆 acceptance case

- Open exact **`Characters:𠂆`** and select **Draw**.
- A real writing square and **Trace / Recall** mode controls must appear.
- Load `/data/inferred-stroke-outlines/characters-20086.json`: two paths and
  two medians extracted from **反**, indices `[0,1]`, in order **撇 → 撇**.
- Play/Step visibly draw those two strokes. Trace accepts them through the
  native quiz. Recall starts without outlines or automatic hints and accepts
  the same paths in order; Reset starts a fresh round.
- Retain the derived warning and supporting **反、斤、盾、质**. Keep
  **㐆、虒** name variants and **戶**'s ambiguous boundary in evidence details.
- Keep **厂** a different exact glyph. No 厂 outline or mapping is relabelled
  as 𠂆; these are independently inspected parent stroke selections.

## Freshness and checks

Before use, all included parent tree/geometry/count bindings and exact direct-G
expression/qualifier/occurrence tuples must match current data. Validate the
derived asset's raw-byte checksum too. A changed parent invalidates the record;
do not silently discard changed parents or chain derived assets as evidence.
Existing recorded geometry always keeps priority.

Generate/check from the repository root:

```sh
python scripts/audit-babelstone-stroke-candidates.py --write
python scripts/audit-babelstone-stroke-candidates.py --check
python scripts/audit-babelstone-stroke-candidates.test.py
node scripts/inferred-stroke-practice.test.mjs
```

The native test loads all 53 extracted files into Hanzi Writer's SVG renderer
and completes its real quiz using the transformed recorded medians in Trace
and Recall: **106 rounds**. Forced acceptance and automatic hints are disabled.
The frontend must additionally verify that the real card mounts that writer
and its mode controls instead of the read-only report.

Repository-text fingerprints use UTF-8 with CRLF converted to LF only. Original
parent files and pinned archives retain their exact bytes. The new extracted
JSON assets also have exact-byte checksums, with Git newline conversion disabled
in their own directory. See the [geometry guide](inferred-stroke-outlines/README.md)
and [complete audit](../../reports/babelstone-stroke-candidates/README.md).
