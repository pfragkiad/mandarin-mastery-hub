# Complementary stroke names and source versions

See the completed [frontend handover](../../../reports/stroke-names-frontend-handover.md)
for the implemented adapters, display states, acceptance examples and delivery checks.

This is a lazy naming sidecar. It complements existing stroke-name sources and
never supplies or replaces handwriting paths, stroke order, catalogue identities,
readings, meanings or source decomposition trees.

| File | Purpose and consumer |
| --- | --- |
| `supplements.json` | Schema 1 exact-glyph records, original source names/alternatives, source tiers, name readings, outline SHA-256/count bindings and allowed family form keys. Fetched only after existing names miss by `src/lib/stroke-name-supplements.ts`, through `stroke-names.ts`. |
| `cnchar-LICENSE.txt` | Original MIT notice from cnchar-trad 3.2.6. |
| `hanzilib-COPYING.txt` | Original LGPL notice from hanzilib 0.0.12. The accompanying [GPL text](../character-enrichment/notices/GPL_V3.txt) is already preserved locally. |
| `.gitattributes` | Preserves exact generated and notice bytes across platforms. |

Generate/check offline from the repository root with
`python scripts/import-stroke-name-supplements.py --write` / `--check` (Python
standard library plus Node). Inputs and checksums are documented in the
[offline source guide](../../../importer/data/stroke-names/README.md).
The Python package source is preserved in the local reference collection and
available as the pinned [hanzilib 0.0.12 distribution](https://pypi.org/project/hanzilib/0.0.12/).
No additional runtime npm/Python package is installed by this import.
Frozen naming/identity JSON input checks allow Git's LF/CRLF conversion only;
changed supplementary naming inputs still fail. The current native radical table
may receive its own source reviews while exact historical family/form/glyph/count
identities stay guarded; its generator is checked separately. Shared catalogue presentation/decomposition
metadata, script-variant reviews and meaning normalizations are historical audit
context rather than live naming inputs, so unrelated edits do not block import.
Historical baseline, source and geometry hashes
remain untouched. Normal import regeneration uses the committed attributed name
extracts and checks their manifest/report bindings, exact geometry and pinned
library sources. `--verify-raw` additionally requires and reparses the original
local website/reference snapshots; it fails if any required bytes are missing
or changed. No website archive is needed for a normal checkout's checks.

Run `python scripts/check-stroke-name-delivery.py` for all six current Python
generator checks, the native radical generator, four Python suites and both Node
viewer suites plus native-review rejection tests. Normal app dependencies must be installed. Add `--app` to run the
entire app suite, TypeScript and the production build, or `--verify-raw` to audit
the archived sources as well. The command runs every selected check and returns
failure if any check fails.

## Runtime contract

Existing exact names retain priority. The supplement is considered only for a
missing exact character/form; recorded, ambiguous, derived and count-conflicting
family records are not overwritten. A family selection additionally requires its
own listed form key. Each supplement requires its exact character, raw outline
checksum and complete stroke count. A stale/invalid/unavailable sidecar returns
no sequence and may be retried; it never blocks the basic display fallback.

Records distinguish 923 exact-recorded complements from 892 conflicting-source
versions and 535 component-derived versions. Provisional versions remain marked
`ver.`; `independentlyReviewed` stays false. Original source spelling, source
glyph index/locale when supplied, source candidates and alternatives are retained.
Stroke-label typography and the known 点2 tag are adapted for display only.

Original recorded sources always keep priority. Conservative median checks can
arbitrate clear basic directions, but name length never validates or resolves a
name. In unresolved mixed-length supplemental conflicts, every alternative stays
visible, with longer labels ordered first only as an estimated fallback (`est.`).
These strokes record `resolution: fallback-source-alternatives`, `estimated: true`
and `fallbackReason: source-name-conflict`. The browser retains these markers;
they must never be promoted to source validation or included as resolved names.
A multi-part name still describes one continuous stroke.

The [website review](../../../reports/stroke-name-web-review.md) can additionally
select a single name at a frozen disputed position when both exact-glyph detailed
dictionary sequences agree and pass complete count/order compatibility checks.
`website-supported-name` strokes retain `websiteEvidence` with each URL, source,
original name and page SHA-256, plus the original library alternatives. They stay
provisional; website agreement does not claim independent upstream sources.
Official stroke-name charts define types; animations alone never supply names.

The [smaller-group continuation](../../../reports/stroke-name-smaller-groups-web-review.md)
checks 408 additional positions. It selects 333 names using two explicit detailed
source entries and conservative compatibility checks against the actual Hanzi
Writer medians. Sixty-two positions remain unresolved because their website
sequences contradict a clear basic trajectory in the drawn order; thirteen retain
published alternatives. A compatible endpoint check is not independent shape
certification, and compound/dot conventions remain unassessed. The original source
alternatives and both review-ledger hashes are preserved in the runtime handoff.

`stroke-name-fallback.ts` guarantees a name and reading for each actual drawn
path. It rejects count-mismatched whole sequences, retains valid source versions,
and otherwise labels basic median-based names `est.`, including for radical
forms. It never creates missing outlines or turns an estimate into recorded data.
Optional source loading also cannot delay the drawn paths or basic labels; a
later result updates names without rebuilding playback. See the
[verification record](../../../reports/stroke-name-verification.md).

See the [import report](../../../reports/stroke-name-import.md),
[exact import decisions](../../../reports/stroke-name-import.json) and
[review batches](../../../reports/stroke-name-review-batches.md).
The [self-contained visual viewer](../../../reports/stroke-name-review-batches.html)
highlights exact paths and supports glyph/component filtering. Batch decisions
must be scoped to reviewed membership and checksums, with exceptions; repeated
name pairs do not imply universal equivalence.
