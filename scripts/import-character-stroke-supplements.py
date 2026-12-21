"""Import count-matched Mainland AnimCJK outlines and complementary names for added Characters.

Original Hanzi Writer Data, supplementary/component manifests, and frozen
supplements remain untouched. Only exact-code-point, count-matched svgsZhHans
outlines qualify. Runtime cnchar-order characters keep their existing names;
cnchar-trad and hanzilib fill complementary provisional name versions where
counts and medians match.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import tempfile

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / 'importer/data/stroke-names/character-review'


def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / filename)
    value = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(value)
    return value


policy = module('character_name_policy', 'import-stroke-name-supplements.py')
component = module('character_component_importer', 'import-component-stroke-supplements.py')


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def build(review=None):
    review = review or load(DIRECTORY / 'review.json')
    manifest = load(DIRECTORY / 'source-manifest.json')
    inventory = load(ROOT / 'importer/data/stroke-names/component-review/animcjk-inventory.json')
    assert review['schemaVersion'] == manifest['schemaVersion'] == inventory['schemaVersion'] == 1
    assert manifest['commit'] == inventory['commit']
    rows = {row[0]: row for row in load(ROOT / 'public/data/characters.json')['characters']}
    old_outlines = load(ROOT / 'src/data/supplementary-outlines.json')
    component_outlines = load(ROOT / 'src/data/component-stroke-outlines.json')
    old_names = load(ROOT / 'public/data/stroke-names/supplements.json')['records']
    resources = {row['path']: row for row in manifest['resources']}
    assert len(resources) == len(manifest['resources'])
    zh_tree = next(tree for tree in inventory['trees'] if tree['folder'] == 'svgsZhHans')
    assert zh_tree['complete']
    for resource in [*manifest['resources'], *manifest['licenses']]:
        raw = (ROOT / resource['path']).read_bytes()
        assert len(raw) == resource['bytes'] and sha(raw) == resource['sha256'], f"Changed source bytes: {resource['path']}"
    for resource in manifest['resources']:
        assert resource['folder'] == 'svgsZhHans'
        assert f"{ord(resource['glyph'])}.svg" in zh_tree['members']
        assert resource['url'] == f"https://raw.githubusercontent.com/{manifest['repository']}/{manifest['commit']}/svgsZhHans/{ord(resource['glyph'])}.svg"
    policy.source.verify()
    definitions = {code: policy.spelling(name) for code, name, _ in policy.source.rows('strokes')}
    tables = {(glyph, int(index)): sequence for glyph, sequence, index, _ in policy.source.rows('strokeorder')}
    syllables = policy.name_syllables()
    name_chars = ''.join(sorted({char for value in definitions.values() for char in value}))
    with tempfile.TemporaryDirectory(prefix='character-stroke-import-') as temporary:
        npm = policy.source.node_names(Path(temporary), name_chars)
    for char, reading in npm['nameReadings'].items():
        if char not in syllables and re.fullmatch(r'[a-z\u00c0-\u024f\u1e00-\u1eff]+', reading):
            syllables[char] = reading

    outputs, geometry_manifest, names, decisions, seen = {}, {}, {}, [], set()
    for entry in review['entries']:
        glyph = entry['glyph']
        assert glyph not in seen and len(glyph) == 1, 'Duplicate or non-single character identity'
        seen.add(glyph)
        assert entry['recordId'] == f'Characters:{glyph}' and rows.get(glyph) == entry['recordedRow'], 'Changed exact character tuple'
        assert int(re.match(r'\d+', rows[glyph][3])[0]) == entry['strokeCount'], 'Changed character count'
        assert entry['decision'] == 'import-exact-source'
        assert glyph not in old_outlines and glyph not in component_outlines and glyph not in old_names, 'Existing outline/supplement would be replaced'
        assert not (ROOT / f'public/data/hanzi-writer-data/{ord(glyph):x}.json').exists(), 'Exact Hanzi Writer outline already exists'

        source = resources[entry['geometrySource']]
        assert source['glyph'] == glyph, 'A character cannot borrow another glyph outline'
        geometry = component.parse_svg((ROOT / source['path']).read_bytes(), glyph)
        assert len(geometry['strokes']) == source['strokeCount'] == entry['strokeCount'], 'Recorded source/character counts differ'

        style = 'Mainland (ZhHans)'
        record = {
            'character': glyph,
            'source': {
                'name': 'AnimCJK',
                'url': source['url'],
                'recordedAs': glyph,
                'style': style,
                'license': 'Arphic Public License',
                'sha256': source['sha256'],
                'reviewStatus': 'source-reviewed-exact-code-point',
                'ownerApprovalCreated': False,
                'reviewNote': 'Exact recorded Mainland AnimCJK code point and catalogue count; no look-alike link or new owner approval.',
            },
            **geometry,
        }
        path = f'public/data/supplementary-outlines/{ord(glyph):x}.json'
        raw = component.encoded(record)
        outputs[ROOT / path] = raw
        geometry_manifest[glyph] = {'file': path.removeprefix('public'), 'recordedAs': glyph, 'style': style}

        decision = {
            'glyph': glyph,
            'recordId': entry['recordId'],
            'strokeCount': entry['strokeCount'],
            'geometry': {'path': path, 'sha256': sha(raw), 'style': style},
        }
        named = entry.get('nameSource')
        if not named:
            decision.update(nameSource='explicitly-estimated-basic-fallback', names=None)
            decisions.append(decision)
            continue

        kind = named['kind']
        if kind == 'cnchar-order-runtime':
            simple = npm['simple'].get(glyph)
            assert simple and len(simple) == entry['strokeCount'], f'cnchar-order missing or count differs for {glyph}'
            decision.update(nameSource='cnchar-order-runtime', names=[policy.spelling(item.split('|')[0]) for item in simple])
            decisions.append(decision)
            continue

        if kind == 'cnchar-trad':
            trad = npm['traditional'].get(glyph)
            assert trad and len(trad) == entry['strokeCount'], f'cnchar-trad missing or count differs for {glyph}'
            values = [policy.options(item) for item in trad]
            source_id = 'cnchar-trad'
            source_record = {'evidence': 'exact-whole-character-table', 'raw': trad}
        elif kind == 'hanzilib':
            glyph_idx = int(named['glyph'])
            sequence = tables[(glyph, glyph_idx)]
            values = [[definitions[code]] for code in re.findall('[A-Z]+', sequence)]
            assert len(values) == entry['strokeCount'], f'hanzilib count differs for {glyph}'
            source_id = 'hanzilib'
            source_record = {'evidence': 'exact-whole-glyph-table', 'sequence': sequence, 'locale': 'C', 'glyph': glyph_idx}
        else:
            raise AssertionError(f'Unsupported nameSource kind: {kind}')

        strokes = []
        for choices, median in zip(values, geometry['medians']):
            retained, _ = policy.arbitrate_by_median(choices, median)
            assert set(retained) == set(choices), f'Name source contradicts drawn median for {glyph}'
            name = ' / '.join(choices)
            pinyin = ' / '.join(' '.join(syllables[char] for char in option) for option in choices)
            strokes.append({
                'name': name,
                'pinyin': pinyin,
                **({'alternatives': choices, 'resolution': 'equal-complexity-alternatives', 'ambiguous': True} if len(choices) > 1 else {}),
            })
        names[glyph] = {
            'character': glyph,
            'sourceId': source_id,
            'geometrySha256': sha(raw),
            'strokeCount': len(strokes),
            'familyFormKeys': [],
            'strokes': strokes,
            'provisional': True,
            'sourceRecord': {**source_record, 'names': [stroke['name'] for stroke in strokes]},
            'independentlyReviewed': False,
        }
        decision.update(nameSource=source_id, names=[stroke['name'] for stroke in strokes], provisional=True)
        decisions.append(decision)

    data = {
        'schemaVersion': 1,
        'policy': 'complementary-recorded-and-provisional-names',
        'sources': {
            'cnchar-trad': {'name': 'cnchar-trad 3.2.6', 'url': 'https://github.com/theajack/cnchar', 'license': 'MIT'},
            'hanzilib': {'name': 'hanzilib 0.0.12 · C-locale reference', 'url': 'https://pypi.org/project/hanzilib/0.0.12/', 'license': 'LGPL-3.0-or-later'},
        },
        'inputs': {
            'reviewSha256': sha((DIRECTORY / 'review.json').read_bytes()),
            'sourceManifestSha256': sha((DIRECTORY / 'source-manifest.json').read_bytes()),
        },
        'records': names,
    }
    outputs[ROOT / 'src/data/character-stroke-outlines.json'] = component.encoded(geometry_manifest)
    outputs[ROOT / 'public/data/stroke-names/character-supplements.json'] = component.encoded(data, compact=True)
    return outputs, decisions


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    outputs, decisions = build()
    for path, raw in outputs.items():
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
        else:
            assert path.read_bytes() == raw, f'Stale character stroke output: {path.relative_to(ROOT)}'
    print(json.dumps({
        'reviewedCharacters': len(decisions),
        'newOutlines': len(outputs) - 2,
        'cncharOrderRuntime': sum(row.get('nameSource') == 'cnchar-order-runtime' for row in decisions),
        'newNameVersions': sum(row.get('nameSource') in ['cnchar-trad', 'hanzilib'] for row in decisions),
        'basicFallbackOnly': sum(row.get('nameSource') == 'explicitly-estimated-basic-fallback' for row in decisions),
    }))
