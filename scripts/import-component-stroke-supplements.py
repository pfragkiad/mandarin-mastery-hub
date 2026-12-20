"""Import reviewed exact component outlines and complementary source name versions.

Original native/Hanzi Writer records and the frozen name supplement are untouched.
Only exact-code-point, count-matched SVGs qualify. Names come from recorded tables
or regional stroke-type data, never from those SVG medians or parent characters.
"""
import argparse
import csv
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / 'importer/data/stroke-names/component-review'


def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / filename)
    value = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(value)
    return value


policy = module('component_name_policy', 'import-stroke-name-supplements.py')
outline = module('component_outline_conversion', 'import-supplementary-outlines.py')


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def encoded(value, compact=False):
    return (json.dumps(value, ensure_ascii=False, **({'separators': (',', ':')} if compact else {'indent': 1})) + '\n').encode()


def parse_svg(raw, glyph):
    """Preserve numbered source paths; convert only the recorded coordinate system."""
    svg = ET.fromstring(raw)
    point = ord(glyph)
    assert svg.attrib.get('id') == f'z{point}', 'Source SVG is not this exact code point'
    strokes, medians = {}, {}
    for path in svg.iter('{http://www.w3.org/2000/svg}path'):
        identifier, d = path.attrib.get('id', ''), path.attrib.get('d', '')
        stroke = re.fullmatch(fr'z{point}d(\d+)', identifier)
        median = re.fullmatch(fr'url\(#z{point}c(\d+)\)', path.attrib.get('clip-path', ''))
        if stroke:
            assert set(re.findall('[A-Za-z]', d)) <= set('MLCQZ'), 'Unsupported source outline commands'
            key = int(stroke[1])
            assert key not in strokes, 'Duplicate source stroke number'
            strokes[key] = outline.flip_path(d)
        if median:
            assert set(re.findall('[A-Za-z]', d)) <= set('ML'), 'Unsupported source median commands'
            key = int(median[1])
            assert key not in medians, 'Duplicate source median number'
            medians[key] = outline.flip_median(d)
    order = list(range(1, len(strokes) + 1))
    assert order and sorted(strokes) == sorted(medians) == order, 'Source path/median numbering differs'
    assert all(len(medians[i]) >= 2 for i in order), 'Missing recorded source median'
    return {'strokes': [strokes[i] for i in order], 'medians': [medians[i] for i in order]}


def build(review=None, verify_raw=False):
    review = review or load(DIRECTORY / 'review.json')
    manifest = load(DIRECTORY / 'source-manifest.json')
    inventory = load(DIRECTORY / 'animcjk-inventory.json')
    assert review['schemaVersion'] == manifest['schemaVersion'] == inventory['schemaVersion'] == 1
    assert manifest['commit'] == inventory['commit']
    selected = {(entry['glyph'], next(resource['folder'] for resource in manifest['resources'] if resource['path'] == entry['geometrySource']))
                for entry in review['entries'] if entry['decision'] == 'import-exact-source'}
    assert selected == set(outline.SOURCE_REVIEWED_COMPONENTS), 'Component source selection differs from the explicit outline list'
    rows = {row[0]: row for row in load(ROOT / 'public/data/components.json')['components']}
    radical_glyphs = {form['character'] for family in load(ROOT / 'public/data/radical-strokes.json')['families'] for form in family['forms']}
    old_outlines = load(ROOT / 'src/data/supplementary-outlines.json')
    old_names = load(ROOT / 'public/data/stroke-names/supplements.json')['records']
    resources = {row['path']: row for row in manifest['resources']}
    assert len(resources) == len(manifest['resources'])
    # All inspected candidates, including rejected counts/styles, stay byte-bound.
    for resource in [*manifest['resources'], *manifest['licenses']]:
        raw = (ROOT / resource['path']).read_bytes()
        assert len(raw) == resource['bytes'] and sha(raw) == resource['sha256'], f"Changed source bytes: {resource['path']}"
    for resource in manifest['resources']:
        tree = next(tree for tree in inventory['trees'] if tree['folder'] == resource['folder'])
        assert tree['complete'] and Path(resource['path']).name in tree['members']
        hit = next(hit for hit in tree['targetFiles'] if hit['path'] == Path(resource['path']).name)
        assert hit['sha'] == resource['gitBlobSha'] and int(hit['path'].removesuffix('.svg')) == ord(resource['glyph'])
        assert resource['url'] == f"https://raw.githubusercontent.com/{manifest['repository']}/{manifest['commit']}/{resource['folder']}/{ord(resource['glyph'])}.svg"
    policy.source.verify()
    definitions = {code: policy.spelling(name) for code, name, _ in policy.source.rows('strokes')}
    # Several historical name definitions share a printed symbol. Use Unicode's
    # actual stroke abbreviation, rather than silently selecting the last/longest
    # Chinese name associated with that symbol (e.g. HZ versus HZS for ㇕).
    unicode_types = load(DIRECTORY / 'unicode-stroke-types.json')
    symbols = {row['symbol']: definitions[row['abbreviation']] for row in unicode_types['records'] if row['abbreviation'] in definitions}
    tables = {(glyph, int(index)): sequence for glyph, sequence, index, _ in policy.source.rows('strokeorder')}
    syllables = policy.name_syllables()
    equivalent_path = ROOT / 'importer/data/radical-identities/EquivalentUnifiedIdeograph.txt'
    equivalent_raw = equivalent_path.read_bytes()
    equivalents = {chr(int(a, 16)): chr(int(b, 16)) for a, b in re.findall(r'^([0-9A-F]+)\s*;\s*([0-9A-F]+)', equivalent_raw.decode(), re.M)}
    kvg = load(DIRECTORY / 'kanjivg-extracts.json')
    unihan = load(DIRECTORY / 'unihan-counts.json')
    unihan_counts = {row['glyph']: int(row['values']) for row in unihan['records']}
    kvg_records = {row['glyph']: row for row in kvg['records']}
    if verify_raw:
        cns = load(DIRECTORY / 'cns-reference-coverage.json')
        for item in cns['sourceFiles']:
            assert sha((ROOT / item['path']).read_bytes()) == item['sha256'], 'Changed original CNS archive'
        references = module('component_cns_reference', 'audit-stroke-name-materials.py').cns_tables()
        assert all(references.get(row['glyph'], []) == row['cns'] for row in cns['records']), 'Changed CNS reference extract'
        raw_unihan = (ROOT / unihan['sourceFile']).read_bytes()
        assert sha(raw_unihan) == unihan['sha256'], 'Changed original Unihan archive'
        with zipfile.ZipFile(ROOT / unihan['sourceFile']) as archive:
            lines = set(archive.read(unihan['member']).decode('utf-8').splitlines())
        assert all(row['rawLine'] in lines for row in unihan['records']), 'Changed Unihan count extract'
        names_list = (ROOT / unicode_types['sourceFile']).read_bytes()
        assert sha(names_list) == unicode_types['sourceSha256'], 'Changed Unicode NamesList archive'
        raw_types = {chr(int(cp, 16)): code for cp, code in re.findall(r'^(31[CD][0-9A-F])\tCJK STROKE ([A-Z]+)\s*$', names_list.decode('utf-8'), re.M)}
        assert all(raw_types[row['symbol']] == row['abbreviation'] for row in unicode_types['records']), 'Changed Unicode stroke abbreviation extract'
        raw = (ROOT / kvg['sourceFile']).read_bytes()
        assert sha(raw) == kvg['sourceSha256'], 'Changed original KanjiVG archive'
        original = {entry.attrib.get('id'): [node.attrib.get('{http://kanjivg.tagaini.net}type') for node in entry.iter('path')] for entry in ET.fromstring(gzip.decompress(raw))}
        for row in kvg['records']:
            assert original[row['id']] == row['strokeTypes'], 'Changed KanjiVG source extract'
    outputs, geometry_manifest, names, decisions, seen = {}, {}, {}, [], set()
    for entry in review['entries']:
        glyph = entry['glyph']
        assert glyph not in seen and len(glyph) == 1 and glyph not in radical_glyphs, 'Duplicate/non-component identity'
        seen.add(glyph)
        assert entry['recordId'] == f'Components:{glyph}' and rows.get(glyph) == entry['recordedRow'], 'Changed exact component tuple'
        assert int(re.match(r'\d+', rows[glyph][3])[0]) == entry['strokeCount'], 'Changed component count'
        assert unihan_counts[glyph] == entry['strokeCount'], 'Original Unicode component count differs'
        decision = {'glyph': glyph, 'recordId': entry['recordId'], 'decision': entry['decision'], 'note': entry['note']}
        if entry['decision'] != 'import-exact-source':
            assert entry['decision'] in ['retain-existing-source', 'hold-source-count-conflict', 'hold-no-exact-outline']
            if entry['decision'] == 'retain-existing-source':
                assert glyph in old_names, 'Existing component recording disappeared'
            else:
                candidates = [resource for resource in manifest['resources'] if resource['glyph'] == glyph]
                if entry['decision'] == 'hold-no-exact-outline':
                    assert not candidates, 'Held missing-outline disposition is stale'
                else:
                    assert candidates and all(row['strokeCount'] != entry['strokeCount'] for row in candidates), 'Held count conflict is stale'
            decisions.append(decision)
            continue
        assert glyph not in old_outlines and glyph not in old_names, 'Existing original source would be replaced'
        assert not (ROOT / f'public/data/hanzi-writer-data/{ord(glyph):x}.json').exists(), 'Exact Hanzi Writer outline already exists'
        source = resources[entry['geometrySource']]
        assert source['glyph'] == glyph, 'An exact component cannot borrow another glyph outline'
        geometry = parse_svg((ROOT / source['path']).read_bytes(), glyph)
        assert len(geometry['strokes']) == source['strokeCount'] == entry['strokeCount'], 'Recorded source/component counts differ'
        style = {'svgsZhHans': 'Mainland (ZhHans)', 'svgsZhHant': 'Taiwan (ZhHant)', 'svgsJa': 'Japan (Ja)'}[source['folder']]
        record = {'character': glyph, 'source': {'name': 'AnimCJK', 'url': source['url'], 'recordedAs': glyph,
                  'style': style, 'license': 'Arphic Public License', 'sha256': source['sha256'],
                  'reviewStatus': 'source-reviewed-exact-code-point', 'ownerApprovalCreated': False,
                  'reviewNote': 'Exact recorded source code point and catalogue count; no look-alike link or new owner approval.'}, **geometry}
        path = f'public/data/supplementary-outlines/{ord(glyph):x}.json'
        raw = encoded(record)
        outputs[ROOT / path] = raw
        geometry_manifest[glyph] = {'file': path.removeprefix('public'), 'recordedAs': glyph, 'style': style}
        decision.update(geometry={'path': path, 'sha256': sha(raw), 'strokeCount': entry['strokeCount'], 'style': style})
        named = entry.get('nameSource')
        if named:
            if named['kind'] == 'unicode-equivalent-radical-table':
                symbol = named['radicalSymbol']
                assert equivalents.get(symbol) == glyph, 'Unicode-equivalent stroke source names another glyph'
                sequence = tables[(symbol, 0)]
                values = [[definitions[code]] for code in re.findall('[A-Z]+', sequence)]
                source_id = 'hanzilib'
                source_record = {'evidence': 'unicode-equivalent-radical-table', 'radicalSymbol': symbol, 'equivalentGlyph': glyph,
                                 'sequence': sequence, 'locale': 'C', 'glyph': 0, 'equivalenceSourceSha256': sha(equivalent_raw)}
            else:
                assert named['kind'] == 'kanjivg-regional-reference' and source['folder'] == 'svgsJa', 'Regional names do not match the outline style'
                typed = kvg_records[glyph]
                values = []
                for tag in typed['strokeTypes']:
                    alternatives = tag.split('/')
                    assert all(re.fullmatch(r'[\u31c0-\u31e5][ab]?', item) for item in alternatives), 'Uninterpreted source stroke type'
                    values.append(list(dict.fromkeys(symbols[item[0]] for item in alternatives)))
                source_id = 'kanjivg'
                source_record = {'evidence': 'regional-stroke-type-version', **typed, 'sourceArchiveSha256': kvg['sourceSha256'],
                                 'strokeTypeCodeSourceSha256': unicode_types['sourceSha256'],
                                 'subtypeSuffixesIndependentlyInterpreted': False}
            assert len(values) == entry['strokeCount'], 'Name source count differs'
            strokes = []
            for choices, median in zip(values, geometry['medians']):
                retained, check = policy.arbitrate_by_median(choices, median)
                assert set(retained) == set(choices), 'Name source has a clear basic-direction/order contradiction'
                name = ' / '.join(choices)
                strokes.append({'name': name, 'pinyin': ' / '.join(' '.join(syllables[char] for char in option) for option in choices),
                                **({'ambiguous': True, 'alternatives': choices} if len(choices) > 1 else {})})
            names[glyph] = {'character': glyph, 'sourceId': source_id, 'geometrySha256': sha(raw), 'strokeCount': len(strokes),
                            'familyFormKeys': [], 'strokes': strokes, 'provisional': True,
                            'sourceRecord': {**source_record, 'names': [stroke['name'] for stroke in strokes], 'region': style},
                            'independentlyReviewed': False}
            decision.update(nameSource=source_id, names=[stroke['name'] for stroke in strokes], provisional=True)
        else:
            decision.update(nameSource='explicitly-estimated-basic-fallback', names=None)
        decisions.append(decision)
    data = {'schemaVersion': 1, 'policy': 'complementary-recorded-and-provisional-names',
            'sources': {'hanzilib': {'name': 'hanzilib 0.0.12 · C-locale Unicode-equivalent radical recording', 'url': 'https://pypi.org/project/hanzilib/0.0.12/', 'license': 'LGPL-3.0-or-later'},
                        'kanjivg': {'name': 'KanjiVG 2026-07-14 · Japanese stroke-type reference', 'url': 'https://kanjivg.tagaini.net/', 'license': 'CC BY-SA 3.0', 'copyright': 'Copyright (C) 2009–2013 Ulrich Apel', 'licenseUrl': 'https://creativecommons.org/licenses/by-sa/3.0/'}},
            'inputs': {'reviewSha256': sha((DIRECTORY / 'review.json').read_bytes()), 'sourceManifestSha256': sha((DIRECTORY / 'source-manifest.json').read_bytes())},
            'records': names}
    outputs[ROOT / 'src/data/component-stroke-outlines.json'] = encoded(geometry_manifest)
    outputs[ROOT / 'public/data/stroke-names/component-supplements.json'] = encoded(data, compact=True)
    return outputs, decisions


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    parser.add_argument('--verify-raw', action='store_true')
    args = parser.parse_args()
    outputs, decisions = build(verify_raw=args.verify_raw)
    for path, raw in outputs.items():
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
        else:
            assert path.read_bytes() == raw, f'Stale component stroke output: {path.relative_to(ROOT)}'
    print(json.dumps({'reviewedComponents': len(decisions), 'newOutlines': len(outputs) - 2,
                      'newNameVersions': sum(row.get('nameSource') in ['hanzilib', 'kanjivg'] for row in decisions)}))
