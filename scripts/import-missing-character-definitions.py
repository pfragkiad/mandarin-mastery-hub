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
PRACTICAL_REPORT = Path('reports/practical-character-glosses.md')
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
    rows_by_glyph = {row[0]: row for row in rows}
    missing = {row[0]: row for row in rows if row[1].strip() and not row[2].strip()}
    require(set(missing) == set(review['entries']), 'Missing-definition inventory changed; review added/removed records')
    wikt_dir = root / 'importer/data/wiktionary-character-expansion/definitions'
    wikt_review_bytes = (wikt_dir / 'review.json').read_bytes() if (wikt_dir / 'review.json').exists() else None
    wikt_review = json.loads(wikt_review_bytes) if wikt_review_bytes else None
    if wikt_review:
        wikt_manifest_bytes = (wikt_dir / 'manifest.json').read_bytes()
        wikt_manifest = json.loads(wikt_manifest_bytes)
        require(wikt_review['schemaVersion'] == wikt_manifest['schemaVersion'] == 1, 'Unknown Wiktionary review/source schema')
        require(hashlib.sha256(wikt_manifest_bytes).hexdigest() == wikt_review['manifestSha256'],
                'Wiktionary definition source manifest changed')
        uncertain = {row[0] for row in rows if 'the meaning of this term is uncertain' in row[2].lower()}
        require(uncertain == set(wikt_review['entries']), 'Wiktionary uncertain-meaning inventory changed; review added/removed records')
    sources = {}
    all_manifests = [('main', manifest)] + ([('wikt', wikt_manifest)] if wikt_review else [])
    for _, src_manifest in all_manifests:
        for key, source in src_manifest['sources'].items():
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
    if wikt_review:
        for glyph, item in wikt_review['entries'].items():
            row = rows_by_glyph.get(glyph)
            require(row is not None and item['recordedRow'] == row, f'{glyph}: exact source tuple changed')
            require(item['meaning'].strip(), f'{glyph}: empty replacement meaning')
            selected = item['sourceIds']
            evidence = [sources[key] for key in selected]
            for excerpt in item['evidence']:
                require(any(''.join(excerpt.split()) in text for text in evidence), f'{glyph}: unsupported evidence excerpt {excerpt}')
            for reading in item.get('readingEvidence', []):
                require(any(''.join(reading.split()) in text for text in evidence), f'{glyph}: unsupported pronunciation evidence {reading}')
            if 'readings' in item:
                row_readings = [part.strip() for part in row[1].split('/')]
                require(list(item['readings']) == row_readings and all(v.strip() for v in item['readings'].values()),
                        f'{glyph}: per-reading definitions do not match recorded readings')
            primary = selected[-1]
            src_meta = wikt_manifest['sources'][primary]
            name = src_meta['name']
            entry = {'recordedRow': row, 'meaning': item['meaning'],
                     'source': name + '; AI-assisted English adaptation, not independently certified.',
                     'sourceUrl': src_meta['url'],
                     'note': item['note'],
                     'date': item.get('date', wikt_review['date'])}
            if item.get('unattested'):
                entry['unattested'] = True
            if 'readings' in item:
                entry['readings'] = item['readings']
            records[glyph] = entry
            outcome = 'Unattested in historical dictionaries (note)' if item.get('unattested') else 'Dictionary-backed English supplement (Wiktionary placeholder replaced)'
            lines.append(f'| {glyph} | {row[1]} | {outcome} | {item["meaning"]} |')
    payload = {'schemaVersion': 1, 'reviewSha256': hashlib.sha256(review_bytes).hexdigest(),
               **({'wiktionaryReviewSha256': hashlib.sha256(wikt_review_bytes).hexdigest()} if wikt_review_bytes else {}),
               'records': records}
    practical_content = None
    practical_path = root / 'importer/data/character-meanings/practical-glosses/review.json'
    if practical_path.exists():
        practical_spec = importlib.util.spec_from_file_location('practical_glosses', Path(__file__).with_name('practical_character_glosses.py'))
        practical_module = importlib.util.module_from_spec(practical_spec)
        practical_spec.loader.exec_module(practical_module)
        practical_records, practical_hashes, practical_report = practical_module.build(root, catalog, rows_by_glyph, records)
        records.update(practical_records)
        payload.update(practical_hashes)
        practical_review = json.loads(practical_path.read_bytes())
        inventory = practical_review['inventory']
        practical_lines = ['# Practical English before character usage notes', '',
            f'{len(practical_report)} reading-specific English leads on {len(practical_records)} exact Characters records. '
            f'The initial review covers {len(inventory)} usage-leading senses on {len(set(item["glyph"] for item in inventory))} characters. '
            'The independently bound follow-up also reviews qualified usage and dictionary/variant references; '
            'see [the complete current coverage audit](character-translation-coverage.md).', '',
            'Each lead is followed by the unchanged original usage text. Other readings and meanings remain intact. '
            'Compound translations stay scoped to the named compound; no word reading is imported as a new character reading. '
            'English adaptations are AI-assisted and source-bound, not independent linguistic certification.', '',
            'Source data: [review and licences](../importer/data/character-meanings/practical-glosses/README.md). '
            'Runtime: the existing `definitionSupplements` catalogue layer, validated against original tuples and complete reading maps. '
            'Learner-facing credits are in Preferences → Sources and licenses.', '',
            '| Character | Reading | Prepended translation | Preserved usage |', '| --- | --- | --- | --- |']
        for glyph, reading, prefix, usage in practical_report:
            practical_lines.append(f'| {glyph} | {reading} | {prefix} | {usage} |')
        practical_lines += ['', '## Retained naming, transcription and already meaningful entries', '',
            'These keep their recorded scope. A name/transcription role does not establish an ordinary lexical translation. '
            'Already supplied practical meanings are not replaced with guesses.', '',
            '| Character | Reading | Recorded function / meaning |', '| --- | --- | --- |']
        for item in inventory:
            if item['outcome'] != 'practical-lead-added':
                practical_lines.append(f'| {item["glyph"]} | {item["reading"]} | {item["meaning"]} |')
        practical_content = ('\n'.join(practical_lines) + '\n').encode('utf8')
        lines += ['', f'{len(practical_report)} additional practical English leads: [complete review](practical-character-glosses.md).']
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
    lines += ['', f'{len(records)} source-bound supplements; {len(missing) - sum(g in missing for g in records)} existing blank-definition reading reviews reused.', '',
              'Raw tuples and their empty imported English remain preserved, with no pronunciation, audio, identity, IDS or geometry changes.', '',
              '韰 uses its own narrow-minded/swift/surname senses, not a shallot gloss inherited from 薤. 隡 retains visible lexical uncertainty.', '',
              'Definitions are dictionary adaptations, not historical/etymological annotations or independent linguistic certification.', '',
              'Inputs and exact evidence: [source guide](../importer/data/character-meanings/README.md).',
              'Generate/check with `python scripts/import-missing-character-definitions.py --write` / `--check`.', '']
    return {CATALOG: updated.encode('utf8'), REPORT: '\n'.join(lines).encode('utf8'),
            **({PRACTICAL_REPORT: practical_content} if practical_content else {})}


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
            actual = (ROOT / path).read_bytes().decode('utf8').replace('\r\n', '\n')
            require(actual == content.decode('utf8').replace('\r\n', '\n'), f'Stale output: {path}')
    print(('Wrote' if args.write else 'Verified') + ' missing Character definitions; source rows and readings unchanged.')
