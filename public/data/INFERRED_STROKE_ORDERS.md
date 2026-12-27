# Inferred stroke-order data handoff

Fetch **`/data/inferred-stroke-orders.json`** lazily for glyph details. This is
the frontend handoff for **53 inferred glyph orders**, generated from the
[compound-occurrence audit](../../reports/babelstone-stroke-candidates/README.md).
The frontend uses `src/lib/inferred-stroke-orders.ts` for exact-ID lookup and
parent validation, and `src/components/tutor/inferred-stroke-order.tsx` for the
read-only Draw view when no standalone outline is available.

It is a separate metadata sidecar. Existing catalogue records, recorded stroke
outlines, source trees, radical sequences and occurrence mappings are unchanged.
It contains no standalone stroke paths and does not change outline availability.

## Lookup and fields

The root envelope has `format: "mandarin-inferred-stroke-orders"`,
`schemaVersion: 1`, `inferredGlyphCount`, `recordCount`, `sources`, `auditBinding`,
`consumerPolicy`, `glyphs` and `records`.

- `records` is keyed by **exact record ID**, such as `Characters:𠂆` or
  `Components:𦥑`. Preserve Characters/Components identities independently.
- `glyphs` maps an exact glyph to its available record IDs. It is an index,
  not an alias or permission to apply one kind's record to another kind.
- A family-qualified record, if eligible, keeps its exact `family` and
  `formKey`. Never borrow another family's same-looking form.
- Each record has `inferred: true`, its `derived-candidate-*` status,
  `strokeCount`, `sequence`, `displayLabel`, `inferenceNote`,
  `referenceOccurrence`, `parentOccurrences`, `excludedOrConflictingParents`,
  `compoundPositions`, `compoundPositionBias` and `limitations`.
- `sequence` is already in writing order. Each item retains `name`,
  `recordedName`, `nameAlignment`, `direction`, `start` and `end`. A null `name`
  means no suitable recorded name is available at that position; do not invent
  a name or speech. `recordedName` retains a source label even when its direction
  contradicts the selected median. Ambiguous source labels remain intact.
- `direction` is a readable summary of the original parent median. `start` and
  `end` are occurrence-normalized coordinates, with writer y increasing upward.
  They are not endpoints from which to synthesize a missing stroke path.
- `parentOccurrences` retains every direct-G evidence occurrence separately,
  including exact parent IDs, family keys, expression, qualifiers, occurrence
  path, parent tree/geometry SHA-256, parent stroke count, selected zero-based
  `strokeIndices`, boundary status, recorded names and exceptions.

Only targets with an inferred sequence are exported. Conflicting and ambiguous
targets without a sequence remain in the offline audit; absence from this file
does not mean a zero-stroke order.

## Example: 𠂆

Look up `records["Characters:𠂆"]`, whose sequence is **撇 → 撇** and whose status
is `derived-candidate-with-exceptions`. Its parent evidence includes:

- **反**: direct-G `⿸𠂆又`, qualifiers `GHPV`, occurrence path `[0]`,
  selected parent stroke indices `[0,1]`.
- **斤、盾、质** support the same ordered names and geometry comparison.
- **㐆、虒** retain recorded **撇 → 竖撇** name variants.
- **戶** remains an ambiguous occurrence; its recorded 尸 mapping does not
  supply a clean 𠂆 boundary.

The original Hanzi mapping still names **厂** in 反. It is a different exact
glyph and was never renamed or used as an identity alias for **𠂆**.

## Required consumer behavior

Display **“Derived from character occurrences”**, with the shared warning
triangle beside the **Draw** tab label and its explanatory hint, with parent
examples and the per-record inference note. Preserve the differences between a
single-parent inference, multi-parent agreement and retained exceptions.
This owner-approved presentation omits “(unverified)” only in displayed text;
the generated dataset and original audit wording remain unchanged. It does not
promote inferred evidence to verified or enable Trace/Recall.

Before showing an order, validate its included parent evidence against current
data. Use the existing exact `loadStrokeGeometry(parent)` and tree checksum
adapter: raw geometry SHA-256, tree SHA-256 and parent stroke count must match.
The current enrichment must still contain the exact `directG: true` expression,
qualifiers and target token at the recorded occurrence path. Check these source
tuples independently of the Hanzi mapping labels. No shape/Unicode normalization
or lexical-identity substitution is allowed.

A changed parent binding invalidates the derived record; do not silently drop
the changed occurrence, refresh its checksum or recompute a consensus in the
browser. Regenerate and reinspect the affected audit evidence first. Existing
recorded standalone data retains priority if supplied later.

The dataset does not authorize standalone outline substitution, Trace/Recall
acceptance or scoring from a compound-derived sequence. Original parent geometry
may illustrate the evidence in its recorded compound context; never generate
missing paths from these direction summaries.

## Generate and check

From the repository root:

```sh
python scripts/audit-babelstone-stroke-candidates.py --write
python scripts/audit-babelstone-stroke-candidates.py --check
python scripts/audit-babelstone-stroke-candidates.test.py
```

The generator writes both the offline reports and this runtime JSON. `--check`
recomputes eligibility, all parent bindings, classifications and the handoff.
`auditBinding` ties the runtime export to its complete report. Repository text
fingerprints use UTF-8 with **CRLF converted to LF only**; original geometry and
pinned upstream archives retain exact byte SHA-256 checksums. No glyph,
whitespace or ordering normalization is performed.
