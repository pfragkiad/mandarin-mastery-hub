# Stroke-name source research

The [character-expansion stroke review](character-review/README.md) adds 64
count-matched Mainland (`svgsZhHans`) AnimCJK outlines for Characters missing
from Hanzi Writer Data (including `齉`, `茝`, `齁`, `拤`, and `熥`), plus
complementary provisional `cnchar-trad` / `hanzilib` name sequences for the 9
characters covered by those tables (11 others use runtime `cnchar-order`, and 44
use basic estimated fallback names).

The subsequent [component-only audit](../../../reports/component-stroke-name-audit.md)
covers all 22 records outside the Characters library and radical inventory. Its
[source inputs](component-review/README.md) add eleven exact outlines and nine
provisional name versions without changing the historical supplement or native
recordings. Original Unicode counts retain priority where CNS/source outlines
disagree. All available drawn paths keep the shared basic fallback.

The [complete radical-variant audit](../../../reports/radical-variant-audit.md)
and [exact review inputs](radical-form-review/README.md) cover all 68 variants,
including source-based corrections/validations, retained contextual differences,
missing outlines and the basic naming fallback. Ordinary component-only records
are now covered by the separate component audit above.

Runtime integration is now documented in the
[complementary import report](../../../reports/stroke-name-import.md) and
[runtime contract](../../../public/data/stroke-names/README.md). The earlier
baseline/material reports are frozen pre-import evidence: preserve those inputs
rather than overwriting them by rerunning the old live-adapter audit. Use
`python scripts/import-stroke-name-supplements.py --check` for the integrated data
and `python scripts/build-stroke-name-review-batches.py --check` for review outputs.
The importer accepts LF or CRLF checkouts of frozen naming/identity JSON inputs;
their other content remains checksum-bound. Native radical name reviews may
evolve separately while exact historical family/form/glyph/count identities
remain guarded; the current native generator is also checked. Unrelated shared catalogue metadata,
script-variant reviews and meaning normalizations can evolve independently of
the naming evidence. Their historical hashes remain in the snapshot. Do not refresh the historical baseline
to fix a checkout line-ending difference. Original source and geometry checksums
still use exact bytes. Normal import checks rebuild from the committed attributed
name extracts, exact geometry and pinned library sources, without website HTML.
Add `--verify-raw` to also require and reparse the original local snapshots
described in [web-review/](web-review/README.md); missing or changed snapshots fail.
Run all current stroke checks with `python scripts/check-stroke-name-delivery.py`;
add `--app` for the whole app test suite, TypeScript and the production build.
The [visual batch viewer](../../../reports/stroke-name-review-batches.html)
separates remaining whole-character disagreements from mapped-donor comparisons.

The completed [missing-name audit](../../../reports/missing-stroke-names.md)
covers every exact Characters/Components/Radicals tuple and family-qualified
selection. Its [JSON](../../../reports/missing-stroke-names.json) and
[CSV](../../../reports/missing-stroke-names.csv) retain per-record candidates,
conflicts, geometry/count gates and occurrence evidence.
The [expanded material collection](materials/README.md) contains 44 downloaded
resources (about 251 MiB locally), including official Mainland/Taiwan/Hong Kong
references, CNS property/mapping data and labeled KanjiVG strokes. Large original
archives stay local and Git-ignored; their acquisition plan/manifests are retained.

Offline reference inputs for the owner-requested stroke-name library comparison.
These are not application data and do not change names, outlines, decomposition
bindings, or approvals in the running app.

| File | Purpose and consumer |
| --- | --- |
| `cnchar-3.2.6.tgz` | Original npm base-library archive, including its MIT licence. |
| `cnchar-order-3.2.6.tgz` | Original npm recorded stroke-name/order plugin archive, including its MIT licence. |
| `cnchar-trad-3.2.6.tgz` | Original npm Traditional extension archive, including its MIT licence; supplies exact Traditional entries, not simplified-form substitution. |
| `hanzilib-strokeorder.csv` | Original explicit sequences, glyph indices and flags from hanzilib 0.0.12. |
| `hanzilib-strokes.csv` | Original abbreviation/name/symbol definitions. Names retain their source spelling. |
| `hanzilib-characterdecomposition.csv` | Original extended IDS with source-specific glyph indices, including contextual `木[1]`. Used only by the library's own derivation in this audit. |
| `hanzilib-localecharacterglyph.csv` | Original locale-to-glyph selections; the audit uses C locale. |
| `hanzilib-COPYING` | Original package LGPL licence notice. CSVs also retain their individual notices. |
| `manifest.json` | Acquisition URLs, exact versions, archive members and SHA-256 checksums. The hanzilib wheel checksum pins the distribution from which the unchanged CSV bytes were extracted. |
| `.gitattributes` | Preserves checksum-bound original CSV/text/archive bytes across Git checkouts. |
| [materials/](materials/README.md) | Expanded original reference collection, acquisition plan, source manifest and local raw files; consumed by the missing-name audit only. |
| [web-review/](web-review/README.md) | Frozen 531-position review scope, individual dictionary page metadata/checksums and local reference snapshots. Consumed by the website-review generator and complementary importer. |
| [radical-form-review/](radical-form-review/README.md) | Scoped exact-form corrections for 丬, 馬 and 冖, reference facts and raw standalone geometry bindings. Consumed by the native radical generator; contextual naming differences remain separate. |

Generator/consumer: [audit-stroke-name-sources.py](../../../scripts/audit-stroke-name-sources.py).
Download again with `python scripts/audit-stroke-name-sources.py --download`.
Offline regeneration requires Node and an isolated Python environment containing
`hanzilib==0.0.12` and SQLAlchemy. Run the script with `--write` or `--check`.
The audit builds only a temporary SQLite database for stroke lookup; it does not
install packages into the application or download/build the full Unihan database.

The [source comparison](../../../reports/stroke-name-sources.md) explains the
findings. The [generated audit](../../../reports/stroke-name-source-audit.json)
compares source coverage against the self-hosted Hanzi Writer files. A matching
count does not establish stroke-order, geometry or conventional-name agreement.
Library-composed results remain derived even when every component is recorded.

The historical radical-family handoff uses cjklib alongside cnchar; this research
preserves a separate hanzilib release rather than replacing those frozen inputs.
The original packages share a lineage but must not be presented as independent
corroborating sources.

Expanded-audit commands, from the repository root:

```text
python scripts/acquire-stroke-name-materials.py --download
node scripts/audit-missing-stroke-names.mjs --write
python scripts/audit-stroke-name-materials.py --write
```

Use the corresponding `--check` flags for offline verification. The final script
also requires `pypdf[crypto]==7.4.0` in the isolated research Python environment
to count the PDF pages. It verifies all downloaded bytes and each original file
inside the Taiwan manual snapshots. These dependencies are not added to the app.
