"""Gather every longer-name priority decision for evidence-based owner review.

Includes the original 1,131 single-winner positions plus mixed-length cases with
tied longest labels. Preserves native/source identities, actual Hanzi Writer
paths and current choices. Website findings are comparisons only: this script
never writes runtime data or approvals.
"""
import argparse
from collections import Counter, defaultdict
import csv
import importlib.util
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / filename)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


web = module('longer_web', 'review-stroke-name-web-evidence.py')
batch = module('longer_view', 'build-stroke-name-review-batches.py')
policy = web.policy
DIRECTORY = web.DIRECTORY
TARGETS = DIRECTORY / 'targets-longer-priority.json'
MANIFEST = DIRECTORY / 'manifest-longer-priority.json'
TERMINOLOGY = DIRECTORY / 'longer-priority-terminology.json'
PREFIX = 'stroke-name-longer-priority-review'
RUNTIME = policy.DIRECTORY / 'supplements.json'
RUNTIME_SNAPSHOT = DIRECTORY / 'runtime-longer-priority-snapshot.json'


def snapshot():
    audit = policy.load(policy.INPUT)
    runtime = policy.load(RUNTIME)
    positions = []
    for row in audit['records']:
        if not row['geometry']:
            continue
        raw = (ROOT / row['geometry']['path']).read_bytes()
        assert web.sha(raw) == row['geometry']['sha256']
        geometry = json.loads(raw)
        candidates = [candidate for candidate in row['candidates'] if candidate['countMatches'] is True]
        for i in range(len(geometry['strokes'])):
            names = [candidate['names'][i] for candidate in candidates]
            sets = [set(policy.options(name)) for name in names]
            if len(sets) < 2 or all(a & b for a, b in policy.combinations(sets, 2)):
                continue
            choice = policy.historical_longer_name_choice(names)
            if len({len(name) for name in choice['alternatives']}) < 2:
                continue
            current = runtime['records'].get(row['glyph'])
            current_stroke = current['strokes'][i] if current else None
            contexts = []
            for donor in row['occurrenceCandidates']:
                if i not in donor['strokeIndices'] or not donor['donorChecksumMatches']:
                    continue
                contexts.append({'glyph': donor['donor'], 'path': donor['path'],
                                 'localStroke': donor['strokeIndices'].index(i) + 1,
                                 'standaloneFit': donor['standaloneFit']})
            positions.append({'scope': 'longer-single-winner' if len(choice['displayNames']) == 1 else 'longer-tied-winners',
                              'names': sorted(choice['alternatives']), 'glyph': row['glyph'], 'strokeNumber': i + 1,
                              'geometrySha256': row['geometry']['sha256'], 'geometryPath': row['geometry']['path'],
                              'recordIds': row['recordIds'], 'originalStatus': row['current'],
                              'originalDisposition': row['disposition'],
                              'sourceNames': [{'source': candidate['source'], 'name': candidate['names'][i],
                                               'kind': candidate['evidence'],
                                               **{key: candidate[key] for key in ['glyph', 'locale', 'sequence'] if key in candidate}}
                                              for candidate in candidates],
                              'lengthRuleChoice': choice['displayNames'],
                              'discardedShorterNames': [name for name in choice['alternatives'] if name not in choice['displayNames']],
                              'nameLengths': {name: len(name) for name in choice['alternatives']},
                              'currentRuntimeName': current_stroke['name'] if current_stroke else None,
                              'currentRuntimeResolution': current_stroke.get('resolution') if current_stroke else None,
                              'currentProvisional': current['provisional'] if current else None,
                              'componentContexts': contexts, 'approved': False, 'reviewState': 'pending'})
    single = [row for row in positions if row['scope'] == 'longer-single-winner']
    assert len(single) == 1131 and len(positions) == 1151
    grouped = defaultdict(list)
    for row in positions:
        grouped[(row['scope'], tuple(row['names']))].append(row)
    groups = []
    for (scope, names), entries in sorted(grouped.items(), key=lambda item: (item[0][0] != 'longer-single-winner', -len(item[1]), item[0][1])):
        signatures, contexts = Counter(), Counter()
        for row in entries:
            signatures[tuple(sorted((source['source'], source['name']) for source in row['sourceNames']))] += 1
            contexts.update(context['glyph'] for context in row['componentContexts'])
        groups.append({'id': f'l{len(groups) + 1:03}', 'scope': scope, 'names': list(names), 'occurrences': len(entries),
                       'glyphCount': len({row['glyph'] for row in entries}), 'consistentSourceAssignment': len(signatures) == 1,
                       'sourcePatterns': [{'assignments': dict(signature), 'occurrences': count} for signature, count in signatures.most_common()],
                       'componentSubgroups': [{'glyph': glyph, 'occurrences': count} for glyph, count in contexts.most_common()],
                       'entries': entries})
    return {'auditSha256': web.sha(policy.INPUT.read_bytes()), 'runtimeSnapshotSha256': web.sha(RUNTIME.read_bytes()),
            'description': 'Frozen longer-name priority review scope; gathering and website comparisons do not change app names or create approvals.',
            'groups': groups}


def freeze_scope():
    if not TARGETS.exists():
        web.save(TARGETS, snapshot())


def reference_comparison(position, pages, audit):
    row = audit[position['glyph']]
    raw = (ROOT / position['geometryPath']).read_bytes()
    assert web.sha(raw) == position['geometrySha256']
    geometry = json.loads(raw)
    candidates = [web.categories(candidate['names']) for candidate in row['candidates'] if candidate['countMatches'] is True]
    evidence = []
    for source in ['gushiju', 'dancihu', 'hao86']:
        page = pages.get((position['glyph'], source))
        if not page:
            continue
        names = page.get('names', [])
        count_matches = len(names) == len(geometry['strokes'])
        name = names[position['strokeNumber'] - 1] if count_matches else None
        compatible = count_matches and any(all(a & b for a, b in zip(candidate, web.categories(names))) for candidate in candidates)
        checked = web.median_order_check(names, geometry['medians']) if count_matches else None
        evidence.append({'source': source, 'url': page['url'], 'sha256': page.get('sha256'),
                         'retrievedUtc': page.get('retrievedUtc'), 'name': name, 'strokeCount': len(names),
                         'countMatches': count_matches, 'sourceSequenceOrderMatches': compatible,
                         'hanziWriterOrderCheck': checked, 'parseError': page.get('parseError'), 'error': page.get('error'),
                         'eligibleForComparison': bool(name and compatible and checked['notContradicted'])})
    # Prefer the two primary dictionaries; additional coverage can fill a miss.
    usable = [item for item in evidence if item['eligibleForComparison']]
    primary = [item for item in usable if item['source'] in ['gushiju', 'dancihu']]
    considered = primary if len(primary) == 2 else usable
    agreed = None
    if len(considered) < 2:
        status = 'hanzi-writer-order-conflict' if any(item['hanziWriterOrderCheck'] and not item['hanziWriterOrderCheck']['notContradicted'] for item in evidence) else 'incomplete-or-incompatible-sources'
    elif any(len(web.variants(item['name'])) > 1 for item in considered):
        status = 'published-alternatives'
    elif len({next(iter(web.variants(item['name']))) for item in considered}) > 1:
        status = 'sources-disagree'
    else:
        agreed = next(iter(web.variants(considered[0]['name'])))
        if agreed in position['lengthRuleChoice']:
            status = 'agrees-with-longer-choice'
        elif agreed in position['discardedShorterNames']:
            status = 'supports-shorter-alternative'
        else:
            status = 'uses-another-name'
    return {'status': status, 'agreedReferenceName': agreed, 'evidence': evidence,
            'appliedToRuntime': False, 'independentlyCertified': False}


def build():
    targets = policy.load(TARGETS)
    assert web.sha(policy.INPUT.read_bytes()) == targets['auditSha256']
    # Keep the original review reproducible after the owner changes the policy.
    snapshot_path = RUNTIME_SNAPSHOT if RUNTIME_SNAPSHOT.exists() else RUNTIME
    assert web.sha(snapshot_path.read_bytes()) == targets['runtimeSnapshotSha256']
    audit = {row['glyph']: row for row in policy.load(policy.INPUT)['records']}
    pages = {}
    if MANIFEST.exists():
        manifest = policy.load(MANIFEST)
        assert manifest['targetsSha256'] == web.sha(TARGETS.read_bytes())
        for page in manifest['pages']:
            if page.get('sha256'):
                raw = (ROOT / page['path']).read_bytes()
                assert web.sha(raw) == page['sha256'] and len(raw) == page['bytes']
                if page.get('names'):
                    assert web.parse(page['source'], page['glyph'], raw) == page['names']
            pages[(page['glyph'], page['source'])] = page
    geometries, positions, groups = {}, [], []
    for group in targets['groups']:
        entries = []
        for original in group['entries']:
            position = {**original, 'referenceComparison': reference_comparison(original, pages, audit)}
            entries.append(position)
            positions.append(position)
            raw = (ROOT / position['geometryPath']).read_bytes()
            assert web.sha(raw) == position['geometrySha256']
            geometries[position['glyph']] = {'sha256': position['geometrySha256'], 'strokes': json.loads(raw)['strokes']}
        groups.append({**group, 'referenceFindings': dict(Counter(row['referenceComparison']['status'] for row in entries)), 'entries': entries})
    single = [row for row in positions if row['scope'] == 'longer-single-winner']
    summary = {'positions': len(positions), 'glyphs': len(geometries), 'groups': len(groups),
               'originalSingleWinnerPositions': len(single), 'originalSingleWinnerGlyphs': len({row['glyph'] for row in single}),
               'currentlyAppliedSingleWinnerPositions': sum(row['currentRuntimeResolution'] == 'more-complex-name' for row in single),
               'heldNativePositions': sum(row['currentRuntimeName'] is None for row in single),
               'additionalTiedLongestPositions': len(positions) - len(single),
               'labelLengthPatterns': {' > '.join(map(str, sorted(pattern, reverse=True))): count
                                       for pattern, count in sorted(Counter(tuple(sorted(set(row['nameLengths'].values()))) for row in positions).items())},
               'referenceFindings': dict(Counter(row['referenceComparison']['status'] for row in positions)),
               'websitePages': len(pages), 'downloadedPages': sum(bool(page.get('sha256')) for page in pages.values()),
               'detailedNamePages': sum(bool(page.get('names')) for page in pages.values()),
               'runtimeChanges': 0, 'ownerApprovalsCreated': 0}
    baseline = policy.load(policy.BASELINE)
    recorded = {row['glyph']: row for row in baseline['glyphs'] if row['current']['status'] == 'recorded'}
    snapshot_records = policy.load(snapshot_path)['records']
    covered = set(recorded) | set(snapshot_records)
    single_choices = {glyph for glyph, row in recorded.items() if all(' / ' not in name for name in row['current']['sequence'])}
    single_choices.update(glyph for glyph, record in snapshot_records.items() if all(' / ' not in stroke['name'] for stroke in record['strokes']))
    coverage = {'scope': 'Distinct exact glyphs across the original catalogue and family-selection baseline; existing recorded names plus imported source versions.',
                'baselineGlyphs': len(baseline['glyphs']), 'withExistingOrSupplementalSequences': len(covered),
                'singleDisplayedChoiceAtEveryStroke': len(single_choices), 'withSlashAlternatives': len(covered - single_choices),
                'independentCorrectnessReviewClaimed': False}
    terminology = policy.load(TERMINOLOGY) if TERMINOLOGY.exists() else {'resources': []}
    for resource in terminology['resources']:
        raw = (ROOT / resource['path']).read_bytes()
        assert web.sha(raw) == resource['sha256'] and len(raw) == resource['bytes']
    return {'format': 'longer-stroke-name-priority-review', 'schemaVersion': 1,
            'policy': 'Gather exact-position longer-name decisions and compare explicit sources; findings require review and never mutate runtime names or approvals.',
            'inputs': {'targetsSha256': web.sha(TARGETS.read_bytes()), 'auditSha256': targets['auditSha256'],
                       'runtimeSnapshotSha256': targets['runtimeSnapshotSha256'],
                       'manifestSha256': web.sha(MANIFEST.read_bytes()) if MANIFEST.exists() else None,
                       'terminologyManifestSha256': web.sha(TERMINOLOGY.read_bytes()) if TERMINOLOGY.exists() else None},
            'summary': summary, 'nameAvailabilityContext': coverage, 'terminologyReferences': terminology['resources'],
            'groups': groups, 'geometries': geometries}


def markdown(data):
    s = data['summary']
    lines = ['# Longer stroke-name priority: review inventory', '',
             f"Gathered **{s['positions']} positions across {s['glyphs']} exact glyphs**, grouped into **{s['groups']} name sets**.", '',
             f"The original convention selected one longer label at **{s['originalSingleWinnerPositions']} positions across "
             f"{s['originalSingleWinnerGlyphs']} glyphs**. **{s['currentlyAppliedSingleWinnerPositions']}** were applied in the "
             f"supplement at that snapshot; **{s['heldNativePositions']}** was held because native recorded alternatives retain priority. "
             f"Another **{s['additionalTiedLongestPositions']} positions** discarded shorter labels but left tied longest names. "
             'Those extra positions are a separate queue so the original 1,131 count remains reproducible.', '',
             '**This is the historical review snapshot before the fallback-only policy correction.** '
             'The original displayed choice, original source alternatives, '
             'exact record IDs, component contexts and Hanzi Writer checksum/position remain attached to every case. '
             'Name length is a count of label syllables, never a count of pen strokes.', '',
             f"At that snapshot the wider catalogue had **{data['nameAvailabilityContext']['withExistingOrSupplementalSequences']} glyphs with existing or supplementary sequences**, "
             f"including **{data['nameAvailabilityContext']['singleDisplayedChoiceAtEveryStroke']} with one displayed label per stroke** and "
             f"**{data['nameAvailabilityContext']['withSlashAlternatives']} with slash alternatives**. These are availability counts, "
             'not independent correctness certification. Glyphs outside this inventory have no identified longer-priority '
             'case in this scope; they have not all undergone a fresh reference review.', '',
             f'[Visual review]({PREFIX}.html) · [Position spreadsheet]({PREFIX}.csv) · [Full JSON]({PREFIX}.json)', '',
             '## Current reference comparisons', '',
             f"The reference manifest includes **{s['websitePages']} pages**: **{s['downloadedPages']} downloaded** and "
             f"**{s['detailedNamePages']} with detailed name sequences**. Original bytes and retrieval times remain preserved. "
             'The first two dictionaries are 古诗句汉语字典 and 单词乎; existing 好查 entries can fill coverage gaps. '
             'Source agreement does not prove upstream independence.', '',
             '| Finding | Positions |', '| --- | ---: |',
             *[f'| {name} | {count} |' for name, count in sorted(s['referenceFindings'].items())], '',
             'These are evidence comparisons for review. A shorter label can be a broader description of the same '
             'stroke, and a longer label can be a subtype or a different naming convention. Neither length nor '
             'agreement alone proves correctness. Full glyph/count/source-order checks and conservative Hanzi '
             'Writer median checks reject clear mismatches; compound conventions and dot length remain unassessed. '
             'Unassessed positions are never described as independently verified.', '',
             'Official type references are preserved in the [material collection](../importer/data/stroke-names/materials/README.md), '
             'including the [Taiwan teacher-manual charts](https://language.moe.gov.tw/001/Upload/files/SITE_CONTENT/M0001/STD/fu.htm?open) '
             'and [GF 2001—2001](https://www.moe.gov.cn/ewebeditor/uploadfile/2015/01/12/20150112170016626.pdf). '
             'They supply naming terminology, not automatic per-occurrence assignments.', '',
             'The current Taiwan Ministry of Education '
             '[國字筆畫併類表](https://dict.variants.moe.edu.tw/page.jsp?ID=298&la=1&powerMode=2) '
             'is preserved as a separately checksummed terminology reference. It distinguishes named forms '
             'within broader classes (including 點 and 長頓點). It does not by itself select a name at any '
             'parent-character position in this inventory.', '',
             '## Single-winner batches', '',
             '| Batch | Original alternatives | Longer-rule choice | Positions | Glyphs |', '| --- | --- | --- | ---: | ---: |']
    for group in data['groups']:
        if group['scope'] == 'longer-single-winner':
            choices = sorted({name for row in group['entries'] for name in row['lengthRuleChoice']})
            lines.append(f"| {group['id']} | {' / '.join(group['names'])} | {' / '.join(choices)} | {group['occurrences']} | {group['glyphCount']} |")
    lines += ['', '## Additional tied-longest batches', '',
              '| Batch | Original alternatives | Positions | Glyphs |', '| --- | --- | ---: | ---: |']
    for group in data['groups']:
        if group['scope'] == 'longer-tied-winners':
            lines.append(f"| {group['id']} | {' / '.join(group['names'])} | {group['occurrences']} | {group['glyphCount']} |")
    lines += ['', 'Review a complete batch or exact component subgroup with exceptions. Preserve the stroke position '
              'and checksum; never turn a naming-pair preference into a universal glyph/component alias. Native '
              'records, accepted alternatives and basic fallbacks keep their priority during this review.', '',
              'Generate/check with `python scripts/gather-longer-stroke-name-review.py --write` / `--check`. '
              'Acquire missing reference pages with `--acquire`; see the '
              '[input guide](../importer/data/stroke-names/web-review/README.md).']
    return '\n'.join(lines) + '\n'


def spreadsheet(data):
    stream = io.StringIO(newline='')
    writer = csv.writer(stream, lineterminator='\n')
    writer.writerow(['batch', 'queue', 'glyph', 'strokeNumber', 'sourceAlternatives', 'lengthRuleChoice', 'discardedShorterNames',
                     'currentAppName', 'currentResolution', 'referenceFinding', 'referenceName', 'geometrySha256',
                     'recordIds', 'componentContexts', 'sourceRows', 'referenceEvidence', 'reviewState'])
    for group in data['groups']:
        for row in group['entries']:
            comparison = row['referenceComparison']
            writer.writerow([group['id'], row['scope'], row['glyph'], row['strokeNumber'], ' / '.join(row['names']),
                             ' / '.join(row['lengthRuleChoice']), ' / '.join(row['discardedShorterNames']), row['currentRuntimeName'],
                             row['currentRuntimeResolution'], comparison['status'], comparison['agreedReferenceName'],
                             row['geometrySha256'], ' | '.join(row['recordIds']),
                             *[json.dumps(value, ensure_ascii=False, separators=(',', ':')) for value in
                               [row['componentContexts'], row['sourceNames'], comparison['evidence']]], row['reviewState']])
    return stream.getvalue().encode('utf-8-sig')


def html(data):
    text = batch.html(data).replace('Stroke-name batch review', 'Longer-name priority review')
    # Change only controls, never provenance strings inside the embedded JSON.
    text = text.replace('value="whole-character"', 'value="longer-single-winner"')
    text = text.replace('value="mapped-component-comparison"', 'value="longer-tied-winners"')
    text = text.replace('Whole-character disagreements', 'Original single-winner choices')
    text = text.replace('Mapped-component comparisons (unverified fit)', 'Additional tied-longest choices')
    text = text.replace('Library assignments can repeat across a batch; context can still require exceptions.',
                        'Historical choices and source comparisons are shown for owner review. Current policy uses length only in estimated fallbacks.')
    anchor = "const context=node('p',r.componentContexts"
    assert anchor in text
    details = """c.append(node('p','Length-rule choice: '+r.lengthRuleChoice.join(' / ')+'. App at snapshot: '+(r.currentRuntimeName||'native record retained; not applied')+'.'));
const finding=node('p','Reference comparison: '+r.referenceComparison.status.replaceAll('-',' ')+(r.referenceComparison.agreedReferenceName?' ('+r.referenceComparison.agreedReferenceName+')':'')+'. Pending review.');finding.className='sources';c.append(finding);
for(const e of r.referenceComparison.evidence){const p=node('p');p.className='sources';const a=node('a',e.source);a.href=e.url;a.target='_blank';a.rel='noreferrer';p.append(a,document.createTextNode(': '+(e.name||'no compatible detailed sequence')+(e.eligibleForComparison?'':' — count/order/coverage check not passed')));c.append(p)}
"""
    return text.replace(anchor, details + anchor)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    for name in ['acquire', 'write', 'check']:
        mode.add_argument('--' + name, action='store_true')
    args = parser.parse_args()
    if args.acquire:
        freeze_scope()
        extra = set(web.EXTRA_GLYPHS)
        if MANIFEST.exists():
            previous = policy.load(MANIFEST)['pages']
            # Keep acquired fallback pages; add coverage for primary pages that
            # lack explicit names or failed in the first acquisition pass.
            extra.update(page['glyph'] for page in previous if page['source'] == 'hao86' or not page.get('names'))
        web.acquire(TARGETS, MANIFEST, seed_manifest=[web.MANIFEST, DIRECTORY / 'manifest-smaller.json'],
                    raw_directory='raw/longer-priority', extra_glyphs=''.join(sorted(extra)))
    else:
        if args.check:
            assert TARGETS.exists(), 'Gather the frozen review scope before checking'
        else:
            freeze_scope()
        data = build()
        outputs = {'json': (json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n').encode(),
                   'md': markdown(data).encode(), 'csv': spreadsheet(data), 'html': html(data).encode()}
        for extension, raw in outputs.items():
            path = ROOT / f'reports/{PREFIX}.{extension}'
            if args.write:
                path.write_bytes(raw)
            else:
                assert path.read_bytes() == raw, f'Stale longer-name review: {path}'
        print(json.dumps(data['summary'], ensure_ascii=False, indent=2))
