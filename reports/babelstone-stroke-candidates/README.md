# BabelStone compound-occurrence stroke candidates

Start with the [audit report](audit.md), including the **𠂆 in 反** test case.
The orders were identified by AI inspection of recorded compound geometry.
Each inferred case carries `inferred: true` and its own `inferenceNote`, naming
supporting parents and retaining exceptions. Conflicting/ambiguous cases have
`inferred: false` and no inferred-order note. These findings keep their derived
status and source attribution; they do not become owner approvals or recorded
standalone outlines. The separate [runtime JSON](../../public/data/inferred-stroke-orders.json)
and [frontend contract](../../public/data/INFERRED_STROKE_ORDERS.md) make the data
available for the frontend agent. The [parent-extracted assets](../../public/data/inferred-stroke-outlines/README.md)
now supply actual paths and medians for native Draw, Trace and Recall, with
warnings and native scoring scoped to the derived practice form. The handover
requires a working writer rather than a report-only view. Original catalogue
records, source trees, geometry and mappings remain unchanged.

| File | Purpose and consumer |
| --- | --- |
| [audit.md](audit.md) | Human-readable results, methodology, limitations and the seven-parent 𠂆 example. |
| [audit.json](audit.json) | Complete generated audit: exact catalogue identities, all indexed eligibility decisions, direct-G occurrence paths, original mapping labels, source bindings, secondary context, per-stroke pairwise comparisons and exclusions. |
| [candidates.json](candidates.json) | Generated subset with a non-null candidate sequence. All entries remain `derived-candidate-*`; the evidence and exceptions travel with each record. Offline only. |
| [occurrence-review.json](occurrence-review.json) | AI visual-inspection findings for each exact parent/expression/qualifier/path tuple, including raw geometry/tree checksums, stroke selection, other-stroke accounting and held boundaries. Input to the generator, not owner approval or a runtime binding. |
| [geometry.html](geometry.html) | Generated offline viewer of the **original complete compound** paths and medians, with zero-based stroke numbers. Blue highlights reviewed selections; it never constructs standalone target geometry. |
| [Runtime handoff](../../public/data/INFERRED_STROKE_ORDERS.md) | Generated `/data/inferred-stroke-orders.json`: compact exact-ID records for lazy frontend loading, with inference notes and all parent bindings. |
| [Drawable geometry](../../public/data/inferred-stroke-outlines/README.md) | 53 lazy JSON assets with actual selected parent paths/medians, uniformly fitted to writer space, for native Trace/Recall and animation. |

Generator and checks, from the repository root:

```sh
python scripts/audit-babelstone-stroke-candidates.py --write
python scripts/audit-babelstone-stroke-candidates.py --check
python scripts/audit-babelstone-stroke-candidates.test.py
```

`--inspect` additionally writes temporary `inspection.json` and regenerates the
geometry viewer to support a fresh inspection. Suggestions are provisional
residuals, never accepted mappings. The committed review records were inspected
against rendered original compound paths and ordered medians; the source
Hanzi labels were retained even where they differ from BabelStone. In particular,
**厂 is not 𠂆**. A matching index span does not establish glyph identity.
Changed source expressions, qualifiers, tree bindings, raw geometry, counts or
invalid other-stroke partitions invalidate an existing inspection and fail
generation. Reinspect changed occurrences explicitly; never refresh hashes just
to pass a check. `--check` recomputes the full inventory and comparison results.

Eligibility uses exact raw Characters/Components records and exact radical
family/form selections; it preserves record kinds independently. One glyph
occurring as both parent kinds still supplies **one distinct-parent vote**.
Standalone availability is scoped to the repository's Hanzi Writer Data 2.0.1,
exact registered AnimCJK supplementary outlines, the pinned cnchar-order 3.2.6
dictionary and each exact radical family/form record. Unregistered source-only
tokens do not acquire catalogue identities. This is not a claim that no other
standalone source exists anywhere. No network or recursive derivations are used.

Recorded names are retained verbatim, including `竖撇` versus `撇`, `点2`, combined
labels and provisional complementary-source names. Count agreement alone does
not establish that a name table follows a geometry file's interleaving. An
obvious basic-name/direction contradiction retains `recordedName` but leaves
the candidate `name` null; no replacement name is invented. Complex labels
remain unverified. Missing names alone do not create a conflict and cannot
establish unanimous typed agreement. All comparison tolerances are documented
in the audit; they are heuristics, not exact-shape or historical certification.

Portable fingerprints of repository-owned UTF-8 text replace **CRLF with LF
only**; they preserve exact Unicode, meaningful whitespace and ordering.
`enrichmentInventory` binds the ordered, canonically hashed set of envelopes,
while `inputs` separately binds each primary evidence file. Original npm archives
and recorded geometry use **exact original bytes and SHA-256**, with no newline
conversion. Tests exercise LF/CRLF portability, byte-bound geometry failures,
stale inspections, source identity separation and independent parent counting.

The viewer retains original compound geometry under its existing attribution:
[Hanzi Writer Data / Make Me a Hanzi, Arphic Public License](../../public/data/hanzi-writer-data/README.md)
and [AnimCJK supplementary outline notices](../../public/data/supplementary-outlines/README.md).
Name-source attribution remains in the [stroke-name source guide](../../importer/data/stroke-names/README.md).

The frontend agent will implement the UI separately, displaying **“Derived from
character occurrences (unverified)”** with the parent examples.
