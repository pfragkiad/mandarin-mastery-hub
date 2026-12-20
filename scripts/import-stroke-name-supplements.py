"""Import complementary recorded names and explicitly provisional source versions.

Consumes the frozen pre-import audit, verifies explicit source rows, and retains
audited derivations/alternatives as provisional. Exact geometry checksums bind
positions; a conservative full-median arbiter handles clear basic directions.
Run offline with --write / --check. Requires Python's standard library and Node.
"""
import argparse
from collections import Counter
import importlib.util
import io
import json
import re
from itertools import combinations
from pathlib import Path
import tarfile
import tempfile
import math

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'reports/missing-stroke-names.json'
BASELINE = ROOT / 'reports/missing-stroke-names-baseline.json'
DIRECTORY = ROOT / 'public/data/stroke-names'
spec = importlib.util.spec_from_file_location('stroke_sources', ROOT / 'scripts/audit-stroke-name-sources.py')
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def verify_baseline_inputs(baseline, root=ROOT):
    """Check naming/identity inputs despite Git's LF/CRLF checkout conversion.

    The historical baseline keeps its original hashes. Supplement inputs permit
    only line-ending conversion. Native names can receive separate source reviews
    while exact family identities stay fixed. Archives, reference pages and
    geometry still use their separate raw-byte checksum checks.
    """
    # These historical audit inputs affect presentation/decomposition, not this
    # import's names, exact section IDs, native family names or geometry bindings.
    # Their original hashes remain in the frozen baseline; unrelated live edits
    # must not require rewriting that evidence.
    display_inputs = {'public/data/catalog.json', 'public/data/character-variants-v1.4.0.json',
                      'public/data/character-meaning-normalizations.json'}
    for row in baseline['inputs']:
        if row['path'] == 'public/data/radical-strokes.json':
            # Native recorded names can receive their own sourced corrections.
            # The supplement must preserve the frozen exact family identities,
            # not freeze an older native naming version over those corrections.
            current = load(root / row['path'])
            families = {family['id']: family for family in current['families']}
            expected_families = {selection['family'] for selection in baseline['familySelections']}
            assert len(current['families']) == len(families) and set(families) == expected_families, 'Native radical family identities changed'
            for selection in baseline['familySelections']:
                family = families.get(selection['family'])
                form = next((form for form in family['forms'] if form['key'] == selection['formKey']), None) if family else None
                assert (family and family['kangxiHeading'] == selection['heading'] and form
                        and form['character'] == selection['glyph'] and form['strokeCount'] == selection['strokeCount']), (
                    f"Native radical identity/count changed: {selection['auditKey']}")
            continue
        if not row['path'].endswith('.json') or row['path'] in display_inputs:
            continue
        raw = (root / row['path']).read_bytes()
        lf = raw.replace(b'\r\n', b'\n')
        hashes = {source.sha(data) for data in (raw, lf, lf.replace(b'\n', b'\r\n'))}
        assert row['sha256'] in hashes, f"{row['path']}: frozen baseline content changed (beyond LF/CRLF)"


def spelling(name):
    # Stroke-name typography only; target glyphs and raw source names stay exact.
    return name.translate(str.maketrans({'橫': '横', '豎': '竖', '鉤': '钩', '彎': '弯', '點': '点'})).replace('点2', '点')


def options(name):
    return list(dict.fromkeys(spelling(value.strip()) for value in re.split(r'\|| / ', name)))


def historical_longer_name_choice(names):
    """Retired policy, retained only to reproduce the frozen review inventory.
    Tied longest names remain slash alternatives in stable source order.
    The result is a provisional version, never an additional recorded source.
    """
    choices = list(dict.fromkeys(option for name in names for option in options(name)))
    longest = [name for name in choices if len(name) == max(map(len, choices))]
    return {'name': longest[0], 'displayNames': longest, 'alternatives': choices,
            'resolution': 'more-complex-name' if len(longest) == 1 and len({len(n) for n in choices}) > 1 else 'equal-complexity-alternatives',
            'ambiguous': len(longest) > 1}


def choose_disputed_name(names):
    """Length can order fallback alternatives but never resolve a disagreement.

    Original recorded sources keep priority in the shared lookup. This helper
    handles only missing-name supplemental conflicts; every candidate remains.
    """
    choices = list(dict.fromkeys(option for name in names for option in options(name)))
    fallback = len(choices) > 1 and len({len(name) for name in choices}) > 1
    display = sorted(choices, key=lambda name: -len(name)) if fallback else choices
    return {'name': display[0], 'displayNames': display, 'alternatives': choices,
            'resolution': 'fallback-source-alternatives' if fallback else 'equal-complexity-alternatives',
            'ambiguous': len(display) > 1, 'estimated': fallback}


def arbitrate_by_median(names, median):
    """Use a clearly straight recorded trajectory to arbitrate basic directions.
    Dot length and compound/curved-stroke conventions remain undecided. This is
    provisional source selection, not a new linguistic label or inferred path.
    """
    choices = list(dict.fromkeys(option for name in names for option in options(name)))
    if len(median) < 2:
        return choices, None
    sx, sy = median[0]
    ex, ey = median[-1]
    dx, dy = ex - sx, ey - sy
    chord = math.hypot(dx, dy)
    length = sum(math.dist(a, b) for a, b in zip(median, median[1:]))
    if chord < 12 or not length or chord / length < 0.94:
        return choices, None
    deviation = max(abs(dx * (y - sy) - dy * (x - sx)) / chord for x, y in median)
    if deviation / chord > 0.08:
        return choices, None
    expected = None
    if dx > 0 and abs(dy) <= dx * 0.22:
        expected = '横'
    elif dy < 0 and abs(dx) <= -dy * 0.22:
        expected = '竖'
    elif dx > 0 and dy > dx * 0.47 and dy < dx * 4.5:
        expected = '提'
    elif dx < 0 and dy < 0:
        expected = '撇'
    elif dx > 0 and dy < 0:
        expected = '捺'
    basic = {'横', '竖', '撇', '捺', '提'}
    if expected not in choices:
        return choices, None
    rejected = [name for name in choices if name in basic and name != expected]
    if not rejected:
        return choices, None
    retained = [name for name in choices if name not in rejected]
    return retained, {'expectedBasicDirection': expected, 'rejectedNames': rejected,
                      'retainedNames': retained, 'chordToLength': round(chord / length, 6),
                      'relativeDeviation': round(deviation / chord, 6)}


def complexity_summary(audit):
    stats = Counter()
    for row in audit['records']:
        candidates = [candidate for candidate in row['candidates'] if candidate['countMatches'] is True]
        disputed = []
        for i in range(row['geometry']['strokeCount'] if row['geometry'] else 0):
            values = [candidate['names'][i] for candidate in candidates]
            sets = [set(options(name)) for name in values]
            if len(sets) < 2 or all(left & right for left, right in combinations(sets, 2)):
                continue
            resolved = historical_longer_name_choice(values)['resolution'] == 'more-complex-name'
            disputed.append(resolved)
            stats['disputedPositions'] += 1
            stats['resolvedPositions' if resolved else 'tiedPositions'] += 1
        if disputed:
            stats['disputedGlyphs'] += 1
            stats['fullyResolvedGlyphs' if all(disputed) else 'partiallyResolvedGlyphs' if any(disputed) else 'unchangedGlyphs'] += 1
    return dict(stats)


def name_syllables():
    syllables = {}
    entries = [(note.split(' · ')[0].split(' / ')[0], reading)
               for _, reading, _, note, *_ in load(ROOT / 'public/data/strokes.json')['strokes']]
    for definition in load(ROOT / 'public/data/radical-families-source.json')['strokeDefinitions'].values():
        for value in definition.get('names', [definition]):
            if value.get('name') and value.get('pinyin'):
                entries.append((spelling(value['name']), value['pinyin']))
    for name, reading in entries:
        words = reading.split(' / ')[0].split()
        if len(name) != len(words) or any('\u3400' <= char <= '\u9fff' for char in reading):
            continue
        for char, word in zip(name, words):
            if char in syllables and syllables[char] != word:
                raise ValueError(f'Conflicting recorded stroke-name reading for {char}')
            syllables[char] = word
    return syllables


def build(verify_raw=False):
    source.verify()
    audit, baseline = load(INPUT), load(BASELINE)
    assert source.sha(BASELINE.read_bytes()) == audit['bindings']['baselineSha256']
    assert source.sha((source.SOURCES / 'manifest.json').read_bytes()) == audit['bindings']['nameSourcesManifestSha256']
    # Naming/identity inputs stay pinned; unrelated display metadata can evolve.
    # Git's platform-specific line-ending conversion does not change content.
    verify_baseline_inputs(baseline)
    family_data = load(ROOT / 'public/data/radical-strokes.json')
    definitions = {code: name for code, name, _ in source.rows('strokes')}
    explicit = {(row[0], int(row[2])): row[1] for row in source.rows('strokeorder')}
    syllables = name_syllables()
    name_characters = ''.join(sorted({char for row in audit['records'] for candidate in row['candidates']
                                     for name in candidate['names'] for option in options(name) for char in option}))
    records, decisions = {}, []
    geometry_stats = Counter()
    website_report_path = ROOT / 'reports/stroke-name-web-review.json'
    smaller_report_path = ROOT / 'reports/stroke-name-smaller-groups-web-review.json'
    website_report = None
    smaller_report = None
    website_positions = {}
    if website_report_path.exists():
        # Recompute every decision from committed attributed name extracts and
        # their manifest bindings. An explicit source audit also reparses HTML.
        web_spec = importlib.util.spec_from_file_location('stroke_web_review', ROOT / 'scripts/review-stroke-name-web-evidence.py')
        web = importlib.util.module_from_spec(web_spec)
        web_spec.loader.exec_module(web)
        website_report = web.build(verify_raw=verify_raw)
        assert website_report == load(website_report_path), 'Stale website evidence ledger'
        website_positions = {(entry['glyph'], entry['strokeNumber']): entry for entry in website_report['entries']
                             if entry['status'] == 'website-supported'}
    if smaller_report_path.exists():
        small_spec = importlib.util.spec_from_file_location('stroke_small_review', ROOT / 'scripts/review-smaller-stroke-name-groups.py')
        small = importlib.util.module_from_spec(small_spec)
        small_spec.loader.exec_module(small)
        smaller_report = small.build(verify_raw=verify_raw)
        assert smaller_report == load(smaller_report_path), 'Stale smaller-group website evidence ledger'
        for entry in smaller_report['entries']:
            if entry['status'] == 'website-supported':
                key = (entry['glyph'], entry['strokeNumber'])
                assert key not in website_positions, 'Overlapping website review scope'
                website_positions[key] = entry
    applied_website_positions = set()
    with tempfile.TemporaryDirectory(prefix='stroke-name-import-') as temporary:
        npm = source.node_names(Path(temporary), name_characters)
        for char, reading in npm['nameReadings'].items():
            if char not in syllables and re.fullmatch(r'[a-z\u00c0-\u024f\u1e00-\u1eff]+', reading):
                syllables[char] = reading
        for row in audit['records']:
            glyph = row['glyph']
            reason = None
            if row['disposition'] not in ['exact-table-candidate', 'component-derived-candidate']:
                reason = row['disposition']
            elif row['current']['status'] != 'unrecorded':
                reason = 'preserve-existing-name-record'
            if reason:
                decisions.append({'glyph': glyph, 'status': 'held', 'reason': reason, 'recordIds': row['recordIds']})
                continue
            candidates = [candidate for candidate in row['candidates'] if candidate['countMatches'] is True]
            if not candidates or not row['geometry']:
                raise ValueError(f'{glyph}: no exact recorded candidate or current geometry')
            chosen = candidates[0]
            if chosen['source'] == 'hanzilib':
                sequence = chosen['sequence']
                if chosen['evidence'] == 'exact-whole-glyph-table':
                    assert explicit.get((glyph, chosen['glyph'])) == sequence, glyph
                else:
                    # Preserve the frozen library-derived sequence as provisional;
                    # its original checksummed decomposition/source inputs remain.
                    assert chosen['evidence'] == 'component-derived'
                names = [definitions[code] for code in sequence.replace(' ', '-').split('-')]
            else:
                names = npm['traditional' if chosen['source'] == 'cnchar-trad' else 'simple'].get(glyph)
            assert names == chosen['names'], f'{glyph}: frozen names differ from pinned explicit table'
            geometry = row['geometry']
            raw_geometry = (ROOT / geometry['path']).read_bytes()
            assert source.sha(raw_geometry) == geometry['sha256'], glyph
            geometry_data = json.loads(raw_geometry)
            assert len(geometry_data['strokes']) == len(names) == geometry['strokeCount'], glyph
            conflicting = any(comparison['status'] == 'conflicting-name-types' for comparison in row['sourceComparisons'])
            provisional = conflicting or chosen['evidence'] == 'component-derived'
            named = []
            for i, name in enumerate(names):
                values = [candidate['names'][i] for candidate in candidates]
                sets = [set(options(value)) for value in values]
                disputed = len(sets) > 1 and any(not left & right for left, right in combinations(sets, 2))
                before_geometry = choose_disputed_name(values) if disputed else None
                retained, geometry_decision = arbitrate_by_median(values, geometry_data['medians'][i]) if disputed else ([], None)
                decision = choose_disputed_name(retained) if disputed else None
                if geometry_decision:
                    geometry_stats['arbitratedPositions'] += 1
                    if before_geometry['ambiguous'] and not decision['ambiguous']:
                        geometry_stats['resolvedPreviouslyTiedPositions'] += 1
                        decision['resolution'] = 'geometry-supported-name'
                alternatives = options(name)
                display = decision['displayNames'] if decision else alternatives
                alternatives = decision['alternatives'] if decision else alternatives
                website = website_positions.get((glyph, i + 1))
                if website:
                    assert website['geometrySha256'] == geometry['sha256']
                    assert decision and decision['ambiguous'] and set(website['names']) <= set(display)
                    assert website['selectedName'] in display
                    display = [website['selectedName']]
                    decision = {**decision, 'resolution': 'website-supported-name', 'ambiguous': False, 'estimated': False}
                    applied_website_positions.add((glyph, i + 1))
                readings = [' '.join(syllables[char] for char in option) for option in display]
                named.append({'name': ' / '.join(display), 'pinyin': ' / '.join(readings),
                              **({'alternatives': alternatives} if len(alternatives) > 1 else {}),
                              **({'resolution': decision['resolution'], 'ambiguous': decision['ambiguous']} if decision else {}),
                              **({'estimated': True, 'fallbackReason': 'source-name-conflict'} if decision and decision.get('estimated') else {}),
                              **({'geometryArbitration': geometry_decision} if geometry_decision else {}),
                              **({'websiteEvidence': [{key: item[key] for key in ['source', 'url', 'sha256', 'name']}
                                                       for item in website['evidence'] if item['eligible']]} if website else {})})
            family_keys = [form['key'] for family in family_data['families'] for form in family['forms']
                           if form['character'] == glyph and form['record']['status'] == 'unrecorded'
                           and form['strokeCount'] == len(named)]
            records[glyph] = {'character': glyph, 'sourceId': chosen['source'],
                              'geometrySha256': geometry['sha256'], 'strokeCount': len(named),
                              'familyFormKeys': family_keys, 'strokes': named, 'provisional': provisional,
                              'sourceRecord': {'names': names, 'evidence': chosen['evidence'],
                                               **({key: chosen[key] for key in ['glyph', 'locale', 'sequence']} if chosen['source'] == 'hanzilib' else {})},
                              'independentlyReviewed': False}
            if provisional:
                records[glyph]['sourceCandidates'] = candidates
            decisions.append({'glyph': glyph, 'status': 'imported', 'source': chosen['source'],
                              'tier': 'conflicting-source-version' if conflicting else 'component-derived-version' if provisional else 'exact-recorded-complement',
                              'recordIds': row['recordIds'], 'familyFormKeys': family_keys})
    assert applied_website_positions == set(website_positions), 'A website decision did not match an imported missing-name position'
    file = {'schemaVersion': 1, 'policy': 'complementary-recorded-and-provisional-names',
            'sources': {'cnchar-trad': {'name': 'cnchar-trad 3.2.6', 'url': 'https://github.com/theajack/cnchar', 'license': 'MIT'},
                        'cnchar-order': {'name': 'cnchar-order 3.2.6', 'url': 'https://github.com/theajack/cnchar', 'license': 'MIT'},
                        'hanzilib': {'name': 'hanzilib 0.0.12 · C-locale reference', 'url': 'https://pypi.org/project/hanzilib/0.0.12/', 'license': 'LGPL-3.0-or-later'}},
            'inputs': {'preImportAuditSha256': source.sha(INPUT.read_bytes()),
                       'sourceManifestSha256': source.sha((source.SOURCES / 'manifest.json').read_bytes()),
                       'strokeNamesCatalogueSha256': source.sha((ROOT / 'public/data/strokes.json').read_bytes()),
                       'strokeNameDefinitionsSha256': source.sha((ROOT / 'public/data/radical-families-source.json').read_bytes()),
                       **({'websiteReviewSha256': source.sha(website_report_path.read_bytes())} if website_report else {}),
                       **({'smallerWebsiteReviewSha256': source.sha(smaller_report_path.read_bytes())} if smaller_report else {})},
            'records': records}
    imported = [row for row in decisions if row['status'] == 'imported']
    # Scope includes exact family-only glyphs, matching the original 9,608-glyph
    # baseline. A single displayed choice is not independent linguistic review.
    existing = {row['glyph']: row for row in baseline['glyphs'] if row['current']['status'] == 'recorded'}
    covered = set(existing) | set(records)
    single = {glyph for glyph, row in existing.items() if all(' / ' not in name for name in row['current']['sequence'])}
    single.update(glyph for glyph, record in records.items() if all(' / ' not in stroke['name'] for stroke in record['strokes']))
    coverage = {'scope': 'Distinct exact glyphs across the original catalogue and family-selection baseline; existing recorded names plus imported source versions.',
                'baselineGlyphs': len(baseline['glyphs']), 'withExistingOrSupplementalSequences': len(covered),
                'singleDisplayedChoiceAtEveryStroke': len(single), 'withSlashAlternatives': len(covered - single),
                'estimatedConflictFallbackPositions': sum(stroke.get('estimated') is True for record in records.values() for stroke in record['strokes']),
                'independentCorrectnessReviewClaimed': False}
    report = {'format': 'complementary-stroke-name-import', 'schemaVersion': 1,
              'policy': 'Original recorded sources first. Name length only orders estimated fallback alternatives; it never validates or resolves a name. Every drawn stroke retains a basic fallback.',
              'independentShapeOrOrderReviewClaimed': False, 'ownerApprovalsCreated': 0,
              'preImportAuditSha256': source.sha(INPUT.read_bytes()),
              'summary': {'importedGlyphs': len(records), 'bySource': dict(Counter(row['source'] for row in imported)),
                          'byTier': dict(Counter(row['tier'] for row in imported)),
                          'complexityConvention': complexity_summary(audit),
                          'geometryArbitration': dict(geometry_stats),
                          'nameCoverage': coverage,
                          **({'websiteReview': website_report['summary']} if website_report else {}),
                          **({'smallerGroupsWebsiteReview': smaller_report['summary']} if smaller_report else {}),
                          'importedRecordIds': sum(len(row['recordIds']) for row in imported),
                          'filledFamilySelections': sum(len(row['familyFormKeys']) for row in imported),
                          'heldGlyphs': len(decisions) - len(imported),
                          'heldReasons': dict(Counter(row['reason'] for row in decisions if row['status'] == 'held'))},
              'decisions': decisions}
    with tarfile.open(source.SOURCES / 'cnchar-trad-3.2.6.tgz') as archive:
        license_bytes = archive.extractfile('package/LICENSE').read()
    return file, report, license_bytes


def markdown(report):
    summary = report['summary']
    return '\n'.join([
        '# Complementary stroke-name import', '',
        f"Imported **{summary['importedGlyphs']} exact glyph sequences** covering **{summary['importedRecordIds']} raw record IDs** "
        f"and **{summary['filledFamilySelections']} previously unrecorded family selections**.", '',
        f"Across the original **{summary['nameCoverage']['baselineGlyphs']} distinct exact glyphs** "
        '(including family-only selections), '
        f"**{summary['nameCoverage']['withExistingOrSupplementalSequences']} have existing or supplementary sequences**: "
        f"**{summary['nameCoverage']['singleDisplayedChoiceAtEveryStroke']} have one displayed choice at every stroke**; "
        f"**{summary['nameCoverage']['withSlashAlternatives']} retain at least one slash alternative**. "
        'These are naming-coverage/display counts, not counts of independently certified correct glyphs. '
        'Previously accepted alternative/derived radical presentations remain separately governed by their native records.', '',
        *[f'- {name}: {count} glyphs.' for name, count in summary['bySource'].items()], '',
        '| Tier | Glyphs |', '| --- | ---: |',
        *[f'| {name} | {count} |' for name, count in summary['byTier'].items()], '',
        'Existing recorded names, accepted radical alternatives and the explicitly permitted derived-radical '
        'presentation keep their priority. The supplement is lazy runtime data and is accepted only for its '
        'exact glyph, original outline checksum and complete stroke count. Family selections additionally '
        'require an exact recorded form key. Raw catalogue/family rows and geometry are unchanged.', '',
        'Source records and provisional versions remain distinct; neither imports independent shape/order '
        'certification or new owner approvals. The app marks provisional versions `ver.`, basic geometry '
        'estimates `est.`, and slash alternatives with the existing ambiguity marker. '
        'Original names, source glyph index/locale where applicable, alternatives and source provenance remain '
        'in the sidecar. Stroke-label typography and the known 点2 tag are adapted for display only. '
        'Name readings use recorded catalogue/family syllables and the pinned cnchar spelling table.', '',
        '## Owner-requested resolution policy', '',
        '1. Keep all existing names first; do not overwrite recorded radical/character sequences.',
        '2. Use the actual Hanzi Writer median at the bound position to arbitrate clearly straight basic '
        'directions. The conservative arbiter does not distinguish dot versus right-falling by length or '
        'claim to classify curved/compound stroke conventions.',
        '3. Name length never validates or resolves a name. For unresolved mixed-length source conflicts, '
        'show all alternatives with the longer label first only as an explicitly estimated fallback. '
        'Original recorded names keep priority; supplementary references never overwrite them.',
        '4. When no usable source sequence fits, show a labeled basic estimate for every drawn stroke, '
        'including radical forms and count conflicts. Missing outlines remain unavailable; no paths are invented.', '',
        f"The retired length convention previously selected **{summary['complexityConvention']['resolvedPositions']}** "
        f"of **{summary['complexityConvention']['disputedPositions']}** disputed positions by name length. "
        'Those historical counts are retained for the [frozen review](stroke-name-longer-priority-review.md), '
        'not used as current correctness or resolution counts. '
        f"The current handoff has **{summary['nameCoverage']['estimatedConflictFallbackPositions']} positions** "
        'with explicitly estimated mixed-length alternatives. '
        f"The conservative geometry arbiter resolves **{summary['geometryArbitration'].get('resolvedPreviouslyTiedPositions', 0)}** more; "
        'the remaining whole-character disagreements are grouped in the '
        '[batch review](stroke-name-review-batches.md) and its [visual viewer](stroke-name-review-batches.html).', '',
        *([f"The [website review](stroke-name-web-review.md) checked **{summary['websiteReview']['targetPositions']} positions** "
           f"and selected matching detailed dictionary names for **{summary['websiteReview']['websiteSupportedPositions']}**. "
           'Those exact-position source versions retain their original alternatives, website attribution and '
           'provisional status; published alternatives and different-order forms remain unresolved.', '']
          if 'websiteReview' in summary else []),
        *([f"The [smaller-group review](stroke-name-smaller-groups-web-review.md) checked another "
           f"**{summary['smallerGroupsWebsiteReview']['targetPositions']} positions** in 17 groups and selected "
           f"**{summary['smallerGroupsWebsiteReview']['websiteSupportedPositions']}** detailed source names. "
           'It additionally rejects website sequences with clear basic-direction/order contradictions '
           'against the bound Hanzi Writer medians. Curved/compound conventions are unassessed; '
           'lack of a detected contradiction does not certify the full sequence.', '']
          if 'smallerGroupsWebsiteReview' in summary else []),
        '| Held reason | Glyphs |', '| --- | ---: |',
        *[f'| {key} | {count} |' for key, count in summary['heldReasons'].items()], '',
        '**鱻 receives an explicitly provisional 33-stroke source version.** Its second strokes are 横钩 '
        'in hanzilib, while the three mapped 魚 donors suggest 横撇. Their fit remains unestablished. '
        'The separate mapped-component batch shows all three positions (2, 13, 24) as 横撇 / 横钩 for review; '
        'no donor transfer is silently treated as a recorded parent name.', '',
        '[Full decisions](stroke-name-import.json) · [Frozen pre-import audit](missing-stroke-names.md) · '
        '[Runtime data contract](../public/data/stroke-names/README.md)', '',
        'Generate/check offline with `python scripts/import-stroke-name-supplements.py --write` / `--check`. '
        'The earlier missing-name baseline and its material audit are historical pre-import snapshots; '
        'their live-adapter checks will intentionally differ after this integration. Preserve those inputs '
        'for reproducibility of the selection rather than regenerating them over the evidence.',
    ]) + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    parser.add_argument('--verify-raw', action='store_true',
                        help='Also require and reparse original local website/reference snapshots.')
    args = parser.parse_args()
    data, report, license_bytes = build(verify_raw=args.verify_raw)
    files = {DIRECTORY / 'supplements.json': (json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n').encode(),
             DIRECTORY / 'cnchar-LICENSE.txt': license_bytes,
             DIRECTORY / 'hanzilib-COPYING.txt': (source.SOURCES / 'hanzilib-COPYING').read_bytes(),
             ROOT / 'reports/stroke-name-import.json': (json.dumps(report, ensure_ascii=False, indent=2) + '\n').encode(),
             ROOT / 'reports/stroke-name-import.md': markdown(report).encode()}
    for path, raw in files.items():
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
        else:
            assert path.read_bytes() == raw, f'Stale generated stroke-name supplement: {path}'
    print(json.dumps(report['summary'], indent=2))
