"""Acquire dictionary pages and audit three frozen ambiguity batches.

Source pages stay offline with byte checksums. Detailed names must match the
exact glyph, complete count and whole-sequence five-category order of an
audited candidate. Agreement between websites does not imply independence.
Run --acquire (network), then --write / --check from committed name extracts.
Add --verify-raw to reparse the locally preserved original source snapshots.
"""
import argparse
from collections import Counter
import csv
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import hashlib
import html
import io
import importlib.util
import json
import math
from pathlib import Path
import re
import subprocess
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / 'importer/data/stroke-names/web-review'
TARGETS = DIRECTORY / 'targets.json'
MANIFEST = DIRECTORY / 'manifest.json'
REPORT = ROOT / 'reports/stroke-name-web-review.json'
EXTRA_GLYPHS = '綠鴻'  # The first dictionary publishes no detailed names for these exact forms.
spec = importlib.util.spec_from_file_location('stroke_policy', ROOT / 'scripts/import-stroke-name-supplements.py')
policy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policy)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def verify_snapshot(resource):
    """Require exact original bytes for an explicitly requested source audit."""
    path = ROOT / resource['path']
    if not path.is_file():
        raise FileNotFoundError(f"Raw-source verification needs {resource['path']}; "
                                'restore the archived snapshot before using --verify-raw')
    raw = path.read_bytes()
    assert sha(raw) == resource['sha256'], resource['path']
    assert 'bytes' not in resource or len(raw) == resource['bytes'], resource['path']
    return raw


def verify_page(page):
    raw = verify_snapshot(page)
    if page.get('names'):
        assert parse(page['source'], page['glyph'], raw) == page['names'], page['path']


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def parse(source, glyph, raw):
    text = raw.decode('utf-8')
    if source == 'hao86':
        plain = html.unescape(re.sub('<[^>]+>', ' ', text))
        match = re.search(re.escape(glyph) + r'的笔顺如下：\s*([^，]+)，\s*共\s*(\d+)\s*画', plain)
        assert match, 'No exact-glyph detailed name paragraph'
        names = [name.strip() for name in match[1].split('、')]
        assert len(names) == int(match[2]), 'Declared count disagrees with detailed sequence'
        return names
    if source == 'gushiju':
        assert re.search(r'<title>\s*' + re.escape(glyph) + r'_', text), 'Wrong glyph title'
        match = re.search(r'笔顺名称</th>\s*<td>(.*?)</td>', text, re.S)
        assert match, 'No detailed name table'
        return html.unescape(re.sub('<[^>]+>', '', match[1])).split()
    assert f'<h1>{glyph}笔顺</h1>' in text, 'Wrong glyph heading'
    match = re.search('《' + re.escape(glyph) + r'》字笔顺：</h2>(.*?)<h2>', text, re.S)
    assert match, 'No detailed stroke sequence'
    return html.unescape(re.sub('<[^>]+>', '', match[1])).strip().split('、')


def acquire(targets_path=TARGETS, manifest_path=MANIFEST, seed_manifest=None, raw_directory='raw', extra_glyphs=EXTRA_GLYPHS):
    if not targets_path.exists():
        assert targets_path == TARGETS, 'Additional review scopes must be frozen explicitly before acquisition'
        batches = policy.load(ROOT / 'reports/stroke-name-review-batches.json')
        groups = [g for g in batches['groups'] if g['id'] in ['b001', 'b002', 'b003']]
        assert [g['occurrences'] for g in groups] == [259, 139, 133]
        save(targets_path, {'auditSha256': sha(policy.INPUT.read_bytes()),
                       'description': 'Frozen original 531-position website review scope; not owner approvals.',
                       'groups': groups})
    targets = policy.load(targets_path)
    glyphs = sorted({entry['glyph'] for group in targets['groups'] for entry in group['entries']})
    old = policy.load(manifest_path) if manifest_path.exists() else {'pages': []}
    seed_paths = seed_manifest if isinstance(seed_manifest, (list, tuple)) else [seed_manifest]
    seed_pages = [page for path in seed_paths if path and path.exists() for page in policy.load(path)['pages']]
    cached = {(p['source'], p['glyph']): p for p in seed_pages + old['pages'] if p.get('sha256')}

    def fetch(item):
        source, glyph = item
        if (source, glyph) in cached:
            row = cached[(source, glyph)]
            assert sha((ROOT / row['path']).read_bytes()) == row['sha256'], row['path']
            return row
        url = (f'https://gushiju.net/zidian/{quote(glyph)}' if source == 'gushiju' else
               f'https://www.hao86.com/bishun/{quote(glyph)}/' if source == 'hao86' else
               f'https://www.dancihu.com/bishun/{ord(glyph):x}.htm')
        path = DIRECTORY / f'{raw_directory}/{source}/{ord(glyph):x}.html'
        path.parent.mkdir(parents=True, exist_ok=True)
        row = {'source': source, 'glyph': glyph, 'url': url, 'path': path.relative_to(ROOT).as_posix(),
               'retrievedUtc': datetime.now(timezone.utc).isoformat()}
        result = subprocess.run(['curl.exe', '-sS', '-L', '--fail', '--max-time', '35', '--retry', '1',
                                 '--retry-delay', '1', url, '-o', str(path)], capture_output=True)
        if result.returncode:
            row['error'] = result.stderr.decode(errors='replace').strip()
        else:
            raw = path.read_bytes()
            row.update({'sha256': sha(raw), 'bytes': len(raw)})
            try:
                row['names'] = parse(source, glyph, raw)
            except (AssertionError, UnicodeError) as error:
                row['parseError'] = str(error)
        return row

    results = []
    with ThreadPoolExecutor(max_workers=6) as pool:
        requests = [(source, glyph) for glyph in glyphs for source in ['gushiju', 'dancihu']]
        requests += [('hao86', glyph) for glyph in extra_glyphs if glyph in glyphs]
        futures = [pool.submit(fetch, item) for item in requests]
        for future in as_completed(futures):
            results.append(future.result())
            if len(results) % 40 == 0:
                print(f'Acquired {len(results)}/{len(futures)} dictionary pages', flush=True)
                save(manifest_path, {'targetsSha256': sha(targets_path.read_bytes()), 'pages': sorted(results, key=lambda p: (p['glyph'], p['source']))})
    save(manifest_path, {'targetsSha256': sha(targets_path.read_bytes()), 'pages': sorted(results, key=lambda p: (p['glyph'], p['source']))})
    print(Counter('error' if p.get('error') else 'parsed' if p.get('names') else 'no-names' for p in results), flush=True)


def variants(name):
    return set(policy.options(name.replace('/', ' / ')))


def categories(sequence):
    # These broad classes check order only; they never settle the name pair.
    def category(name):
        if name in ['横', '提']:
            return '1'
        if name in ['竖', '竖钩']:
            return '2'
        if name == '撇':
            return '3'
        if name in ['点', '捺']:
            return '4'
        return '5'
    return [{category(option) for option in variants(name)} for name in sequence]


def adjudicate(evidence):
    """Published alternatives and order-incompatible sequences must abstain."""
    eligible = [e for e in evidence if e['eligible']]
    singleton = [e for e in eligible if len(variants(e['name'])) == 1]
    chosen = next(iter(variants(singleton[0]['name']))) if singleton else None
    resolved = len(eligible) == 2 and len(singleton) == 2 and all(variants(e['name']) == {chosen} for e in singleton)
    return {'status': 'website-supported' if resolved else 'unresolved',
            'selectedName': chosen if resolved else None,
            'reason': 'matching-exact-glyph-detailed-names' if resolved else
                      'published-alternatives' if any(e['eligible'] and len(variants(e['name'])) > 1 for e in evidence) else
                      'name-disagreement' if len(singleton) == 2 else 'coverage-or-order-mismatch'}


def median_order_check(names, medians):
    """Reject clear basic-direction/order contradictions, never invent a name.

    A long/short threshold cannot distinguish a dot from a falling stroke.
    Compound names cannot be certified from their endpoint vector. Those cases
    stay unassessed; absence of a contradiction is not independent validation.
    """
    rejected, assessed, unassessed = [], 0, 0
    basic = {'横', '竖', '撇', '捺', '提'}
    for i, (name, median) in enumerate(zip(names, medians)):
        choices = variants(name)
        if not choices <= basic or len(median) < 2:
            unassessed += 1
            continue
        dx, dy = median[-1][0] - median[0][0], median[-1][1] - median[0][1]
        chord = math.hypot(dx, dy)
        length = sum(math.dist(a, b) for a, b in zip(median, median[1:]))
        if chord < 12 or not length or chord / length < 0.65:
            unassessed += 1
            continue
        compatible = {'横': dx > 0 and abs(dy) <= 0.8 * dx,
                      '竖': dy < 0 and abs(dx) <= -0.8 * dy,
                      '撇': dx < 0 and dy < 0,
                      '捺': dx > 0 and dy < 0,
                      '提': dx > 0 and dy > 0}
        assessed += 1
        if not any(compatible[choice] for choice in choices):
            rejected.append({'strokeNumber': i + 1, 'sourceName': name, 'dx': dx, 'dy': dy})
    return {'notContradicted': not rejected, 'assessedBasicStrokes': assessed,
            'unassessedStrokes': unassessed, 'rejectedPositions': rejected}


def build(targets_path=TARGETS, manifest_path=MANIFEST, verify_median_order=False, verify_raw=False):
    targets, manifest = policy.load(targets_path), policy.load(manifest_path)
    assert manifest['targetsSha256'] == sha(targets_path.read_bytes())
    assert targets['auditSha256'] == sha(policy.INPUT.read_bytes())
    audit = {row['glyph']: row for row in policy.load(policy.INPUT)['records']}
    pages = {}
    for page in manifest['pages']:
        if verify_raw and page.get('sha256'):
            verify_page(page)
        pages[(page['glyph'], page['source'])] = page
    entries = []
    for group in targets['groups']:
        for position in group['entries']:
            glyph, index = position['glyph'], position['strokeNumber'] - 1
            row = audit[glyph]
            assert row['geometry']['sha256'] == position['geometrySha256']
            geometry_raw = (ROOT / row['geometry']['path']).read_bytes()
            assert sha(geometry_raw) == position['geometrySha256']
            medians = json.loads(geometry_raw)['medians'] if verify_median_order else None
            candidates = [categories(c['names']) for c in row['candidates'] if c['countMatches'] is True]
            evidence = []
            sources = ['gushiju', 'dancihu'] + (['hao86'] if (glyph, 'hao86') in pages else [])
            for source in sources:
                page = pages.get((glyph, source), {})
                names = page.get('names', [])
                checked = categories(names)
                compatible = any(len(candidate) == len(checked) and all(a & b for a, b in zip(candidate, checked)) for candidate in candidates)
                name = names[index] if len(names) == row['geometry']['strokeCount'] else None
                order_check = median_order_check(names, medians) if verify_median_order and name else None
                evidence.append({'source': source, 'url': page.get('url'), 'sha256': page.get('sha256'),
                                 'name': name, 'strokeCount': len(names), 'wholeSequenceOrderMatches': compatible,
                                 **({'hanziWriterOrderCheck': order_check} if verify_median_order else {}),
                                 'eligible': bool(name and compatible and variants(name) <= set(group['names'])
                                                  and (not order_check or order_check['notContradicted']))})
            # Require both dictionary pages to name the same single stroke.
            # Published slashes, absent coverage and different-order forms abstain.
            decision = adjudicate(evidence)
            if verify_median_order and decision['status'] == 'unresolved' and any(
                    e.get('hanziWriterOrderCheck') and not e['hanziWriterOrderCheck']['notContradicted'] for e in evidence):
                decision['reason'] = 'hanzi-writer-order-contradiction'
            entries.append({**position, 'batch': group['id'], 'evidence': evidence, **decision})
    summary = {'targetPositions': len(entries), 'targetGlyphs': len({e['glyph'] for e in entries}),
               'websiteSupportedPositions': sum(e['status'] == 'website-supported' for e in entries),
               'unresolvedPositions': sum(e['status'] != 'website-supported' for e in entries),
               'byBatch': [{'id': g['id'], 'names': g['names'], 'positions': g['occurrences'],
                            'resolved': sum(e['batch'] == g['id'] and e['status'] == 'website-supported' for e in entries),
                            'selectedNames': dict(Counter(e['selectedName'] for e in entries if e['batch'] == g['id'] and e['selectedName']))}
                           for g in targets['groups']],
               'unresolvedReasons': dict(Counter(e['reason'] for e in entries if e['status'] == 'unresolved'))}
    materials_path = ROOT / 'importer/data/stroke-names/materials/manifest.json'
    official = []
    for item in policy.load(materials_path)['resources']:
        if item['id'] not in ['cn-gf2001', 'tw-teacher-strokes', 'tw-stroke-names-1', 'tw-stroke-names-2']:
            continue
        path = materials_path.parent / item['file']
        if verify_raw:
            verify_snapshot({**item, 'path': path.relative_to(ROOT).as_posix()})
        official.append({'id': item['id'], 'url': item['requestedUrl'],
                         'path': path.relative_to(ROOT).as_posix(), 'sha256': item['sha256'],
                         'scope': 'stroke-type naming reference; not a per-occurrence name table'})
    return {'format': 'stroke-name-web-review', 'schemaVersion': 1,
            'policy': 'Two matching exact-glyph detailed dictionary names and complete count/order compatibility; no global pair aliases, no claims of independent certification.',
            'inputs': {'targetsSha256': sha(targets_path.read_bytes()), 'manifestSha256': sha(manifest_path.read_bytes()),
                       'auditSha256': sha(policy.INPUT.read_bytes()), 'materialsManifestSha256': sha(materials_path.read_bytes())},
            'officialNamingReferences': official, 'summary': summary, 'entries': entries}


def markdown(data):
    s = data['summary']
    lines = ['# Website review of three stroke-name pairs', '',
             f"Reviewed **{s['targetPositions']} positions across {s['targetGlyphs']} exact traditional glyphs**. "
             f"**{s['websiteSupportedPositions']} positions** have matching detailed names in both dictionaries; "
             f"**{s['unresolvedPositions']} remain slash alternatives**.", '',
             '| Pair | Positions | Website-supported | Remaining | Selected names |', '| --- | ---: | ---: | ---: | --- |']
    for group in s['byBatch']:
        names = ', '.join(f'{name}: {count}' for name, count in group['selectedNames'].items()) or 'None'
        lines.append(f"| {' / '.join(group['names'])} | {group['positions']} | {group['resolved']} | {group['positions'] - group['resolved']} | {names} |")
    lines += ['', '## Evidence and limits', '',
              'The review uses per-stroke names from [古诗句汉语字典](https://gushiju.net/zidian/) and '
              '[单词乎笔顺](https://www.dancihu.com/bishun/). For 綠 and 鴻, which lack detailed '
              'names in the first dictionary, [好查](https://www.hao86.com/bishun/) supplies the second '
              'detailed sequence. Exact page URLs, downloaded-byte SHA-256, '
              'stroke numbers, count/order checks, original alternatives and geometry bindings are recorded '
              'for every position in [the JSON ledger](stroke-name-web-review.json). Website agreement is '
              'corroboration, not proof that the sites have independent upstream sources. Results stay '
              'attributed provisional versions; existing recorded names retain priority.', '',
              '[Position spreadsheet](stroke-name-web-review.csv) · '
              '[Remaining visual review](stroke-name-review-batches.html)', '',
              'Only full exact-glyph sequences with compatible five-category order qualify. The broad '
              'codes are used to reject order mismatches, never to distinguish 提/横 or 捺/点. '
              'A different regional stroke order cannot be aligned by count alone. No simplified/traditional '
              'substitution, decomposition transfer or global pair preference is applied.', '',
              'The Ministry of Education’s [GF 2001—2001 table](https://www.moe.gov.cn/ewebeditor/uploadfile/2015/01/12/20150112170016626.pdf) '
              'distinguishes 竖折 (山、世…) from 竖弯 (四、西、范). Dictionary entries that explicitly '
              'publish 竖折/竖弯 do not resolve that distinction. Such positions retain both labels.', '',
              'Taiwan’s official [國字筆畫名稱表](https://language.moe.gov.tw/001/Upload/files/SITE_CONTENT/M0001/STD/fu.htm?open) '
              'is also preserved with both original chart images and verified byte hashes. It explicitly '
              'distinguishes 點、長頓點、捺 and uses 挑 for the rising stroke. These are official naming '
              'references, not animation-based guesses. A chart supplies a type inventory; it does not '
              'by itself assign a name to all 531 parent-character occurrences. Regional terminology '
              'must stay attached rather than being silently unified. Official animation availability '
              'is not used as evidence for a detailed stroke name.', '',
              *[f'- {reason}: {count} positions.' for reason, count in s['unresolvedReasons'].items()], '',
              'Source pages are local reference snapshots under [the input guide](../importer/data/stroke-names/web-review/README.md), '
              'not redistributed website content or a new open-license dataset. Runtime exports carry '
              'only stroke-name facts and individual attribution. Generate/check offline with '
              '`python scripts/review-stroke-name-web-evidence.py --write` / `--check`.']
    return '\n'.join(lines) + '\n'


def spreadsheet(data):
    stream = io.StringIO(newline='')
    writer = csv.writer(stream, lineterminator='\n')
    writer.writerow(['batch', 'glyph', 'strokeNumber', 'alternatives', 'status', 'selectedName', 'reason',
                     'geometrySha256', 'gushijuName', 'gushijuUrl', 'gushijuOrderMatches',
                     'dancihuName', 'dancihuUrl', 'dancihuOrderMatches', 'hao86Name', 'hao86Url', 'hao86OrderMatches'])
    for row in data['entries']:
        evidence = {item['source']: item for item in row['evidence']}
        writer.writerow([row['batch'], row['glyph'], row['strokeNumber'], ' / '.join(row['names']), row['status'],
                         row['selectedName'], row['reason'], row['geometrySha256'],
                         *[evidence.get(source, {}).get(key) for source in ['gushiju', 'dancihu', 'hao86']
                           for key in ['name', 'url', 'wholeSequenceOrderMatches']]])
    return stream.getvalue().encode('utf-8-sig')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    for name in ['acquire', 'write', 'check']:
        mode.add_argument('--' + name, action='store_true')
    parser.add_argument('--verify-raw', action='store_true',
                        help='Also verify and reparse original local HTML/reference snapshots; never downloads or skips missing files.')
    args = parser.parse_args()
    if args.acquire:
        acquire()
    else:
        data = build(verify_raw=args.verify_raw)
        files = {REPORT: (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode(),
                 REPORT.with_suffix('.md'): markdown(data).encode(), REPORT.with_suffix('.csv'): spreadsheet(data)}
        for path, raw in files.items():
            if args.write:
                path.write_bytes(raw)
            else:
                assert path.read_bytes() == raw, f'Stale website review: {path}'
        print(json.dumps(data['summary'], indent=2))
