"""Generate the final frontend handover from current naming data and bindings.

This report does not imply deployment or test execution. Verification results
live in the separately maintained verification record. No app data is written.
"""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'stroke-names-frontend-handover'


def load(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


def build():
    imported = load('reports/stroke-name-import.json')
    batches = load('reports/stroke-name-review-batches.json')
    runtime = load('public/data/stroke-names/supplements.json')
    files = ['public/data/stroke-names/supplements.json', 'src/lib/stroke-names.ts',
             'src/lib/stroke-name-supplements.ts', 'src/lib/stroke-name-fallback.ts',
             'src/components/tutor/writing-practice.tsx', 'src/lib/license-information.ts',
             'public/data/radical-strokes.json', 'src/lib/character-enrichment.ts',
             'src/data/component-stroke-outlines.json', 'public/data/stroke-names/component-supplements.json']
    bindings = []
    for path in files:
        raw = (ROOT / path).read_bytes()
        code = Path(path).suffix in ['.ts', '.tsx']
        native_metadata = path in ['public/data/radical-strokes.json', 'src/data/component-stroke-outlines.json']
        canonical = raw.replace(b'\r\n', b'\n') if code or native_metadata else raw
        bindings.append({'path': path, 'sha256': hashlib.sha256(canonical).hexdigest(), 'bytes': len(canonical),
                         'hashBasis': 'UTF-8 source with LF line endings' if code else 'UTF-8 generated JSON with LF line endings' if native_metadata else 'raw bytes'})
    native = load('public/data/radical-strokes.json')
    component_audit = load('reports/component-stroke-name-audit.json')
    native_reviews = []
    for entry in load('importer/data/stroke-names/radical-form-review/review.json')['entries']:
        family = next(family for family in native['families'] if family['id'] == entry['family'])
        form = next(form for form in family['forms'] if form['key'] == entry['formKey'])
        assert form['character'] == entry['glyph'] and form['record']['sourceStatus'] == 'source-reviewed'
        native_reviews.append({'family': entry['family'], 'formKey': entry['formKey'], 'glyph': entry['glyph'],
                               'names': [stroke['name'] for stroke in form['record']['strokes']],
                               'geometrySha256': entry['geometry']['sha256'],
                               'kind': 'correction' if entry['codes'] != entry['previousCodes'] else 'source-validation'})
    examples = []
    for glyph, number in [('丟', 5), ('伕', 5), ('亂', 12), ('澀', 13), ('牴', 4), ('聯', 13), ('慼', 9), ('鱻', 2)]:
        record = runtime['records'][glyph]
        examples.append({'glyph': glyph, 'strokeNumber': number, 'stroke': record['strokes'][number - 1],
                         'provisional': record['provisional'], 'geometrySha256': record['geometrySha256']})
    assert not any(stroke.get('resolution') == 'more-complex-name' for record in runtime['records'].values() for stroke in record['strokes'])
    return {'format': 'stroke-names-frontend-handover', 'schemaVersion': 1, 'date': '2026-12-20',
            'branch': 'main', 'frontendWiring': 'implemented', 'deploymentVerified': False,
            'priority': ['Original recorded names and exact native family records',
                         'Bound complementary names only after an original lookup misses',
                         'Explicitly estimated alternatives or a basic estimate for every drawn path'],
            'lengthPolicy': '2>1 only orders estimated fallback alternatives; length never validates a source or resolves a name.',
            'runtimeUrl': '/data/stroke-names/supplements.json', 'bindings': bindings,
            'nativeRadicalReview': {'audit': 'reports/radical-stroke-name-review.md',
                                    'variantAudit': 'reports/radical-variant-audit.md',
                                    'corrections': [row for row in native_reviews if row['kind'] == 'correction'],
                                    'validations': [row for row in native_reviews if row['kind'] == 'source-validation'],
                                    'parentNamesChanged': False, 'ownerApprovalsCreated': 0},
            'componentStrokeReview': {'audit': 'reports/component-stroke-name-audit.md',
                                     'runtimeUrl': '/data/stroke-names/component-supplements.json',
                                     'outlineManifest': 'src/data/component-stroke-outlines.json',
                                     'summary': component_audit['summary'],
                                     'provisionalSourceVersions': [row['glyph'] for row in component_audit['records'] if row['decision'] == 'import-exact-source' and row['names']],
                                     'basicFallbackOnly': [row['glyph'] for row in component_audit['records'] if row['geometry'] and not row['names']]},
            'coverage': imported['summary']['nameCoverage'], 'import': {key: imported['summary'][key]
                for key in ['importedGlyphs', 'importedRecordIds', 'filledFamilySelections', 'byTier', 'heldGlyphs']},
            'disagreements': batches['summary'],
            'remainingGroups': [{'names': group['names'], 'positions': group['occurrences'], 'glyphs': group['glyphCount']}
                                for group in batches['groups'] if group['scope'] == 'whole-character'],
            'examples': examples, 'verificationReport': 'reports/stroke-name-verification.md'}


def markdown(data):
    coverage, imported = data['coverage'], data['import']
    examples = '\n'.join(f"| {row['glyph']} | {row['strokeNumber']} | {row['stroke']['name']} | "
                         f"{'est.' if row['stroke'].get('estimated') else 'ver.' if row['provisional'] else 'recorded source'} |"
                         for row in data['examples'])
    return f'''# Frontend handover: stroke names

Date: {data['date']}. Delivery branch: `main`.

The shared frontend wiring is implemented. Use the existing adapters and writing
component; no separate stroke renderer, compatibility layer or new app workflow
is needed. The delivery commit is identified in the final handover message.
Pushing the repository does not establish that the live deployment has updated.

## Required behavior

1. **Original recorded sources always take priority.** Keep existing cnchar-order
   lookups and native radical-family names/accepted alternatives. Additional
   references never overwrite those records.
2. Use complementary names only when the original exact lookup misses. Preserve
   the exact character/form, stroke position, count, geometry checksum and source.
3. Keep at least a basic name and reading for every available drawn path, including
   radical forms, conflicts and failed/slow optional requests. Missing outlines
   remain unavailable; names never create a path.
4. **2>1 is fallback ordering only.** An unresolved mixed-length conflict keeps all
   source alternatives, longer labels first, and is explicitly estimated. Name
   length never validates a name, removes a shorter candidate or counts as a
   resolved case. A multi-part name still describes one continuous pen stroke.
5. Show slash alternatives as supplied, with matching slash-separated pinyin.
   Provisional, ambiguous and estimated are separate states; preserve all three.

## Integration points

The current native radical table includes source-reviewed exact-form corrections:
丬 (`90-1`) is 点 · 提 · 竖; 馬 (`187-kangxi`) starts 横 · 竖; 冖
(`14-0`) is 点 · 横钩; ⻗ (`173-1`) is 横 · 点 · 横钩 · 竖 · 点 · 点 · 点 · 点.
Exact-form references also validate the unchanged sequences for 歺 (`78-1`),
牜 (`93-2`) and 訁 (`149-2`), replacing their derived status with source-reviewed
status. The existing owner-reviewed 辶 remains 点 · 横折折撇 · 捺.
Shared lookups already consume these records. Parent-character names, geometry
and supplementary character-name data are unchanged. See the
[radical review](radical-stroke-name-review.md) and complete
[68-variant audit](radical-variant-audit.md) for held contextual cases and gaps.

The subsequent [component audit](component-stroke-name-audit.md) completes every
remaining component-only catalogue record: 22 reviewed, 11 exact recorded outlines
added and nine complete provisional name versions. Five name versions use
explicitly Japanese sources and keep that attribution; four use exact Unicode
equivalence to recorded radical-symbol names. 𠘨 and 𫜹 have basic estimated names
for their own recorded paths. Three count conflicts and six missing exact outlines
stay explicit. The original catalogue counts agree with Unicode 17; different CNS
counts do not override them. No original name record or parent mapping is replaced.

The existing lazy adapter requests `/data/stroke-names/component-supplements.json`
only for indexed component misses after the original source and supplement.
Continue using `loadStrokeGeometry` and `strokeNames`; the small component manifest
selects exact source outlines, with regional guards and raw SHA/count bindings.
Where a sidecar stroke retains `alternatives`, `supplementalStrokeNames` forwards
`StrokeName.alternatives` while `name`/`pinyin` carry the single priority name
(or slash-separated names when `ambiguous: true` remains unresolved).
All 13 available component-only outlines keep the basic fallback, including while
the additional name file is slow, missing or rejected. The finder indexes the same
11 exact outlines. These additions are separate from the historical base-coverage
counts below; nine additional source versions do not certify nine glyphs correct.

| File/API | Frontend responsibility |
| --- | --- |
| [stroke-names.ts](../src/lib/stroke-names.ts), `strokeNames(character, form?)` | Original lookup first, then a lazily loaded supplement. Pass the selected exact radical form when applicable. |
| [radical-strokes.ts](../src/lib/radical-strokes.ts), `practiceStrokeNames` | Preserve native accepted alternatives and the existing derived-radical presentation. `strokeNames` alone intentionally returns no sequence for some native statuses; reuse the handling already in WritingPractice. |
| [stroke-name-supplements.ts](../src/lib/stroke-name-supplements.ts) | Validates the optional JSON, exact identity/form key and actual geometry SHA-256/count. Rejected/unavailable data returns no sequence and permits retry. |
| [stroke-name-fallback.ts](../src/lib/stroke-name-fallback.ts), `strokeLabelsForGeometry(data, names)` | Rejects an entire mismatched name sequence and supplies names for every drawn path. Preserves estimated source alternatives instead of promoting them to recorded names. |
| [writing-practice.tsx](../src/components/tutor/writing-practice.tsx) | Already renders basic labels immediately, loads optional names separately, ignores stale results after replacement and updates labels without rebuilding playback. |
| [license-information.ts](../src/lib/license-information.ts) | Shared source credits in Preferences. Preserve individual source URLs in the naming data. |

Hanzi Writer supplies the actual paths and writing order, **not stroke names**.
Conservative trajectory checks can reject clear naming/order contradictions;
they do not independently certify curved/compound terminology. Do not copy
standalone component names into parent strokes merely because an IDS contains
that component. Alternative decompositions need their own validated bindings.

## Runtime data and display states

Load **`{data['runtimeUrl']}`** lazily through the adapter. Keep the
{data['bindings'][0]['bytes']:,}-byte naming sidecar out of page bundles.
Importer inputs, website snapshots and audit HTML/CSV are offline material, not
browser data dependencies. No new package dependency is required.

Large original reference downloads and website HTML remain in the local ignored
`raw/` directories. Their URLs/checksums, small pinned source tables, completed
audits and runtime data are included in Git. A fresh frontend checkout has all
runtime assets; regenerating the offline source audits requires the preserved
raw collection described in the input guides.

Each exact-glyph record carries `sourceId`, `sourceRecord`, `sourceCandidates`
when provisional, `geometrySha256`, `strokeCount`, allowed `familyFormKeys`,
`provisional`, `independentlyReviewed: false`, and an ordered `strokes` array.
The raw original source names remain intact beside their display versions.

| Label state | Required presentation |
| --- | --- |
| Original/recorded name | Show its supplied name and pinyin; existing records keep their behavior. |
| `provisional: true`, not estimated | Show `ver.` with source provenance; this is a source version, not independent certification. |
| `ambiguous: true` or slash-separated names | Retain every displayed alternative and the ambiguity marker. Never collapse to the first label as a resolved answer. |
| `estimated: true`, `fallbackReason: source-name-conflict` | Show `est.`; the label is an unresolved source-alternative fallback. Longer names may be first, with shorter alternatives retained. |
| Basic geometry fallback | Show `est.` and a basic name/pinyin even when a median is absent. Never present it as recorded. |

The current sidecar uses `fallback-source-alternatives`,
`equal-complexity-alternatives`, `geometry-supported-name` and
`website-supported-name` resolution tags. The retired `more-complex-name` tag
does not occur in live data. The frontend should render the supplied state rather
than recalculate a length ranking. `websiteEvidence`, where present, retains two
exact page URLs, names and page hashes; these choices remain provisional and do
not outrank an original recorded name.

## Current coverage

| Measurement | Count |
| --- | ---: |
| Original audit scope, distinct exact glyphs including family-only forms | {coverage['baselineGlyphs']:,} |
| Existing or supplementary named sequences | {coverage['withExistingOrSupplementalSequences']:,} |
| One displayed choice at every stroke | {coverage['singleDisplayedChoiceAtEveryStroke']:,} |
| At least one slash alternative | {coverage['withSlashAlternatives']:,} |
| Explicit mixed-length estimated fallback positions | {coverage['estimatedConflictFallbackPositions']:,} |
| Supplementary glyph sequences | {imported['importedGlyphs']:,} |
| Raw record IDs covered by the supplement | {imported['importedRecordIds']:,} |
| Previously unrecorded exact family selections filled | {imported['filledFamilySelections']} |

These are naming-availability/display counts, **not independently verified
correctness counts**. The supplemental tiers are 923 recorded complements,
892 conflicting-source versions and 535 component-derived versions. Recorded
source alternatives can still be ambiguous; provisional records can contain both
source-supported names and explicitly estimated fallback positions.

The two completed website-selection rounds contribute 731 provisional selections
at previously missing-name positions. Those selections and original source
records were preserved when length-only choices were moved to estimated
fallbacks. The separate longer-name collection is pending review and is not an
automatic instruction to rename strokes.

## Acceptance examples

| Glyph | Stroke number | Current supplemental display | Marker |
| --- | ---: | --- | --- |
{examples}

Also verify that **魚 stroke 2 retains its original 横撇**. It must not be replaced
by a supplementary/reference 横钩. **鱻 remains a provisional 33-stroke source
version**: its positions 2, 13 and 24 still need occurrence review against the
recorded 魚 donors. Decomposition membership has not established that transfer;
this delivery does not claim that original example independently corrected.

Frontend acceptance checks:

- Delay or reject the optional naming request: paths, basic names and playback
  still load. A later name result changes labels without replacing the writer.
- Reject a bad character/form key, checksum or count: every drawn stroke keeps a
  basic fallback and no labels shift onto different paths.
- Switch characters during a request: the old result cannot label the new glyph.
- Inspect mixed-length conflicts: `est.`, slash alternatives and source provenance
  survive through the loader and display; the shorter label remains visible.
- Keep native family alternatives and the existing derived-radical exception;
  do not replace them with a donor or complementary sequence.
- Preserve Play/Pause/Resume, Step position, component selection and Recall hiding.
  This delivery changes naming, not paths, component bindings or animation runs.

## Reports and open review

- [Current import audit](stroke-name-import.md) and [runtime contract](../public/data/stroke-names/README.md).
- [Current disagreement batches](stroke-name-review-batches.md) and [offline viewer](stroke-name-review-batches.html).
- [Initial website selection](stroke-name-web-review.md) and [smaller-group selection](stroke-name-smaller-groups-web-review.md).
- [Longer-name collection](stroke-name-longer-priority-review.md), [spreadsheet](stroke-name-longer-priority-review.csv)
  and [visual list](stroke-name-longer-priority-review.html): 1,151 positions across 658 glyphs.
  That list preserves its earlier choices for inspection; it is not app data or
  a compatibility feature. Name length is now fallback-only.
- [Executed verification and limitations](stroke-name-verification.md).
- [Machine-readable handover]({PREFIX}.json): exact asset/code bindings, current
  counts and example labels. It does not assert live deployment.
  Protected naming-sidecar hashes use original bytes. Code and generated native
  radical metadata use LF line endings so a normal Git checkout preserves their
  bindings across operating systems. Raw geometry checksums remain byte-exact.

## Regeneration and checks

```text
python scripts/import-stroke-name-supplements.py --write
python scripts/build-stroke-name-review-batches.py --write
python scripts/build-stroke-name-frontend-handover.py --write
```

Use the corresponding `--check` flags to check current outputs. Source-selection
reviews have their own generators documented in [scripts/README.md](../scripts/README.md).
Keep the frozen pre-import baseline, raw source bytes/checksums and exact IDs;
do not regenerate the old live-adapter baseline over the evidence. Refer to the
verification report for checks actually executed and any release limitations.

Frozen naming/identity JSON validation accepts LF or CRLF checkouts while
rejecting changed naming inputs. Unrelated shared catalogue metadata, script
variant reviews and meaning normalizations can evolve without repinning naming
evidence; their historical hashes remain in the baseline. The baseline is
unchanged; original source
and geometry checksums still require exact bytes. Normal generator checks rebuild
from the committed attributed name extracts and their manifest/report bindings,
without website HTML. Add `--verify-raw` to the import/review commands to also
require and reparse the original local website/reference snapshots. This explicit
source audit fails on missing or changed originals; normal output checks do not
claim to revalidate those bytes.

Run every current stroke-name generator check and Python/Node regression suite:

```text
python scripts/check-stroke-name-delivery.py
```

This also checks the current native radical generator and its exact-form source
reviews. Native naming corrections retain the historical family/form/glyph/count
identities and original-source priority without repinning the old baseline.
Normal app dependencies must be installed for that TypeScript importer.

Add `--app` for the complete app test suite, TypeScript and the production build.
Add `--verify-raw` for the archived-source audit. All selected checks run even
after a failure, and any failure gives a nonzero exit code. See the verification
report for the actual clean-checkout results and remaining failures.
'''


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = build()
    files = {ROOT / f'reports/{PREFIX}.json': (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode(),
             ROOT / f'reports/{PREFIX}.md': markdown(data).encode()}
    for path, raw in files.items():
        if args.write:
            path.write_bytes(raw)
        else:
            assert path.read_bytes() == raw, f'Stale frontend handover: {path}'
    print('Frontend handover written.' if args.write else 'Frontend handover is current.')
