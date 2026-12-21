"""Compile source-bound English supplements for Characters with empty imported English.

Original section rows, readings, audio and reviewed polyphones are never rewritten.
Run --write or --check; all evidence is validated offline against pinned sources.
"""
import argparse
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
INPUT = Path('importer/data/character-meanings')
CATALOG = Path('public/data/catalog.json')
REPORT = Path('reports/missing-character-definitions.md')
spec = importlib.util.spec_from_file_location('definition_sources', Path(__file__).with_name('acquire-missing-character-definitions.py'))
source_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source_module)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def build(root=ROOT):
    review_bytes = (root / INPUT / 'missing-definitions-review.json').read_bytes()
    review = json.loads(review_bytes)
    manifest = json.loads((root / INPUT / 'missing-definitions-sources.json').read_bytes())
    expansion = root / 'importer/data/character-expansion/definitions'
    if (expansion / 'review.json').exists():
        additions = json.loads((expansion / 'review.json').read_bytes())
        require(hashlib.sha256((expansion / 'manifest.json').read_bytes()).hexdigest() == additions['manifestSha256'],
                'Expansion dictionary source manifest changed')
        for glyph, item in additions['entries'].items():
            require(review['entries'].get(glyph) == item, f'{glyph}: expansion supplement review changed')
    require(review['schemaVersion'] == manifest['schemaVersion'] == 1, 'Unknown review/source schema')
    rows = json.loads((root / 'public/data/characters.json').read_bytes())['characters']
    missing = {row[0]: row for row in rows if row[1].strip() and not row[2].strip()}
    require(set(missing) == set(review['entries']), 'Missing-definition inventory changed; review added/removed records')
    sources = {}
    for key, source in manifest['sources'].items():
        raw = (root / source['path']).read_bytes()
        require(hashlib.sha256(raw).hexdigest() == source['sha256'], f'{key}: changed evidence bytes')
        if source['path'].endswith('.gz'):
            original = gzip.decompress(raw)
            require(hashlib.sha256(original).hexdigest() == source['sourceBytesSha256'], f'{key}: changed original source')
            page = source_module.PageText()
            page.feed(original.decode('utf8'))
            text = ' '.join(page.parts)
        else:
            text = json.loads(raw)['text']
        sources[key] = ''.join(text.split())
    original = (root / CATALOG).read_bytes().decode('utf8')
    catalog = json.loads(original)
    records = {}
    lines = ['# Missing Character English definitions', '', review['scope'], '', review['verification'], '',
             '| Character | Recorded reading | Outcome | English |', '| --- | --- | --- | --- |']
    for glyph, item in review['entries'].items():
        row = missing[glyph]
        require(item['recordedRow'] == row, f'{glyph}: exact source tuple changed')
        if item.get('status') == 'existing-reviewed':
            record = catalog['readingMeanings'][glyph]
            revision = next((r for r in catalog.get('readingRevisions', []) if r['glyph'] == glyph and r.get('recordedRow') == row), None)
            readings = (revision['reading'] if revision else row[1]).split(' / ')
            require(record['combined'] == '' and set(record['readings']) == set(readings) and all(record['readings'].values()),
                    f'{glyph}: changed existing reading review')
            meaning = next(iter(record['readings'].values()))
            outcome = 'Existing reviewed senses; empty lead-card fallback fixed'
        else:
            require(len(row[1].split('/')) == 1 and item['meaning'].strip(), f'{glyph}: new readings require separate review')
            selected = item.get('sourceIds', [glyph])
            evidence = [sources[key] for key in selected]
            for excerpt in item['evidence']:
                require(any(''.join(excerpt.split()) in text for text in evidence), f'{glyph}: unsupported evidence excerpt {excerpt}')
            for reading in item.get('readingEvidence', []):
                require(any(''.join(reading.split()) in text for text in evidence), f'{glyph}: unsupported pronunciation evidence {reading}')
            primary = selected[-1]
            name = manifest['sources'][primary].get('name') or ('Taiwan MOE dictionary' if primary.endswith('-moe') else 'Dong Chinese dictionary' if primary.endswith('-dong') else 'Han Dian dictionary')
            meaning = item['meaning']
            records[glyph] = {'recordedRow': row, 'meaning': meaning,
                              'source': name + '; AI-assisted English adaptation, not independently certified.',
                              'sourceUrl': manifest['sources'][primary]['url'],
                              'note': item.get('note', 'Only the recorded Mandarin reading is covered; historical and compound scope is retained.'),
                              'date': item.get('date', review['date'])}
            outcome = 'Source-bound English supplement' + ('; uncertainty retained' if glyph == '隡' else '')
        lines.append(f'| {glyph} | {row[1]} | {outcome} | {meaning} |')
    payload = {'schemaVersion': 1, 'reviewSha256': hashlib.sha256(review_bytes).hexdigest(), 'records': records}
    key = 'definitionSupplements'
    if key in catalog:
        marker = f'"{key}":'
        offset = original.index(marker) + len(marker)
        _, end = json.JSONDecoder().raw_decode(original[offset:])
        updated = original[:offset] + compact(payload) + original[offset + end:]
    else:
        end = original.rfind('}')
        updated = original[:end] + ',' + f'"{key}":' + compact(payload) + original[end:]
    # Guard the writer's ownership: only the new independent metadata key may differ.
    require({k: v for k, v in json.loads(updated).items() if k != key} == {k: v for k, v in catalog.items() if k != key},
            'Unrelated catalogue metadata changed')
    lines += ['', f'{len(records)} source-bound supplements; {len(missing) - len(records)} existing reading reviews reused.', '',
              'Raw tuples and their empty imported English remain preserved, with no pronunciation, audio, identity, IDS or geometry changes.', '',
              '韰 uses its own narrow-minded/swift/surname senses, not a shallot gloss inherited from 薤. 隡 retains visible lexical uncertainty.', '',
              'Definitions are dictionary adaptations, not historical/etymological annotations or independent linguistic certification.', '',
              'Inputs and exact evidence: [source guide](../importer/data/character-meanings/README.md).',
              'Generate/check with `python scripts/import-missing-character-definitions.py --write` / `--check`.', '']
    return {CATALOG: updated.encode('utf8'), REPORT: '\n'.join(lines).encode('utf8')}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for path, content in build().items():
        if args.write:
            (ROOT / path).write_bytes(content)
        else:
            require((ROOT / path).read_bytes() == content, f'Stale output: {path}')
    print(('Wrote' if args.write else 'Verified') + ' missing Character definitions; source rows and readings unchanged.')
