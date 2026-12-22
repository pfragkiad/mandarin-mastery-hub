"""Import the owner's frozen 571 exact app/corpus character gaps; preserve base data.

Source rows and provenance are independently bound. This importer owns only its
appended Characters rows, characterAdditions metadata and exact syllable bindings.
It never invents English, script identities, decomposition trees or geometry.
"""
import argparse
import hashlib
import importlib.util
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/character-expansion'
spec = importlib.util.spec_from_file_location('expansion_pinyin', Path(__file__).with_name('prepare-catalogue-reading-expansion.py'))
pinyin = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pinyin)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode('utf8')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def script_for(glyph, fields, dictionary, variants):
    """Recorded exact roles only; unknown/contradictory roles remain unclassified."""
    if glyph in variants['groups']:
        return 'Simplified', 'owner-curated script-association key'
    if any(glyph in forms for forms in variants['groups'].values()):
        return 'Traditional', 'owner-curated script-association member'
    roles = set()
    for property_name, role in [('kSimplifiedVariant', 'Traditional'), ('kTraditionalVariant', 'Simplified')]:
        values = fields.get(property_name, '').split()
        targets = {chr(int(token.split('<')[0][2:], 16)) for token in values}
        if targets - {glyph}:
            roles.add(role)
    if len(roles) == 1:
        return next(iter(roles)), 'Unihan exact variant property'
    if roles:
        return None, 'conflicting Unihan script roles; unclassified'
    columns = set()
    for entry in dictionary:
        if entry['traditional'] == entry['simplified'] == glyph:
            columns.add('Common')
        elif entry['traditional'] == glyph:
            columns.add('Traditional')
        elif entry['simplified'] == glyph:
            columns.add('Simplified')
    return (next(iter(columns)), 'exact CC-CEDICT headword columns') if len(columns) == 1 else (None, 'script not established')


def source_records(chosen, sources, catalog, variants, headings):
    """Compile exact source tuples shared by separately frozen import batches."""
    syllables = {}
    for bindings in catalog['readingAudio'].values():
        for reading, recording in bindings.items():
            if recording and catalog['audio'].get(recording, {}).get('recordingKind') == 'syllable':
                syllables.setdefault(reading, recording)
    rows, records, audio = [], {}, {}
    for glyph in chosen:
        evidence = sources['records'][glyph]
        fields = {key: value['value'] for key, value in evidence['unihan'].items()}
        for key, item in evidence['unihan'].items():
            require(item['rawLine'] == f'U+{ord(glyph):04X}\t{key}\t{item["value"]}', f'Invalid exact Unihan source: {glyph}')
        dictionary, meanings = [], {}
        for entry in evidence['cedict']:
            match = re.fullmatch(r'(\S+) (\S+) \[([^]]+)\] /(.*)/', entry['rawLine'])
            require(match and glyph in match.group(1, 2), f'Invalid exact dictionary identity: {glyph}')
            traditional, simplified, numbered, gloss = match.groups()
            dictionary.append({'traditional': traditional, 'simplified': simplified})
            try:
                reading = pinyin.accented_pinyin(numbered.lower())
            except ValueError:
                continue  # Retain unsupported transcription in source evidence only.
            if ' ' in reading:
                continue
            senses = [pinyin.render_gloss(text) for text in gloss.split('/') if text]
            values = meanings.setdefault(reading, [])
            values.extend(text for text in senses if text not in values)
        english = fields.get('kDefinition', '')
        unihan_readings = fields.get('kMandarin', '').split()
        first = unihan_readings[0] if unihan_readings else ''
        primary = first if first and (english or first in meanings or not meanings) else next(iter(meanings), '')
        if not primary:
            primary = next(iter(meanings), '')
        if english and primary not in meanings:
            meanings[primary] = [english]
        ordered = {reading: '; '.join(meanings[reading]) for reading in [primary, *meanings] if reading in meanings}
        meaning = english or ordered.get(primary, '')
        radical_values = fields['kRSUnicode'].split()
        radicals = []
        for value in radical_values:
            match = re.fullmatch(r'(\d+)([\'"!]*)\.(-?\d+)', value)
            require(match and int(match[1]) in headings, f'Invalid sourced radical: {glyph} {value}')
            radicals.append({'number': int(match[1]), 'glyph': headings[int(match[1])], 'residual': int(match[3]), 'raw': value})
        strokes = fields['kTotalStrokes'].split()
        require(strokes and all(value.isdigit() for value in strokes), f'Missing recorded stroke count: {glyph}')
        script, script_basis = script_for(glyph, fields, dictionary, variants)
        row = [glyph, primary, meaning, f'{strokes[0]} strokes · {radicals[0]["glyph"]} radical']
        if script:
            row.append(script)
        rows.append(row)
        definition_source = 'unihan' if english else 'cc-cedict' if meaning else None
        unihan_url = f'https://www.unicode.org/cgi-bin/GetUnihanData.pl?codepoint={ord(glyph):X}'
        dictionary_url = f'https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb={quote(glyph)}'
        record = {'recordedRow': row, 'readings': ordered, 'definitionSource': definition_source,
                  'source': 'Unicode Unihan 17.0.0 (Unicode License V3); exact-headword CC-CEDICT, MDBG/community contributors, 2026-11-24 (CC BY-SA 4.0).',
                  'sourceUrl': unihan_url, 'sourceLinks': [{'label': 'Unicode Unihan', 'url': unihan_url}],
                  'note': 'Source import, not independent linguistic review. Unrecorded definitions remain missing; historical etymology and geometry are independent.',
                  'radicals': radicals, 'scriptBasis': script_basis,
                  'unihanDefinition': english, 'unihanMandarin': fields.get('kMandarin', '')}
        if evidence['cedict']:
            record['sourceLinks'].append({'label': 'CC-CEDICT', 'url': dictionary_url})
        records[glyph] = record
        existing_audio = catalog['readingAudio'].get(glyph, {})
        audio[glyph] = {reading: existing_audio[reading] if reading in existing_audio else syllables.get(reading)
                        for reading in dict.fromkeys([primary, *ordered]) if reading}
    return rows, records, audio


def build():
    selection_raw = (INPUT / 'selection.json').read_bytes()
    selection = json.loads(selection_raw)
    sources_raw = (INPUT / 'sources.json').read_bytes()
    sources = json.loads(sources_raw)
    require(sha(sources_raw) == selection['sourcesSha256'], 'Frozen source evidence changed')
    chosen = [item['glyph'] for item in selection['glyphs']]
    require(len(chosen) == len(set(chosen)) == 571 and set(chosen) == set(sources['records']), 'Frozen 571-glyph scope changed')
    character_file = ROOT / 'public/data/characters.json'
    character_raw = character_file.read_bytes()
    character_rows = json.loads(character_raw)['characters']
    base = character_rows[:selection['baseCharacterCount']]
    require(sha(compact(base)) == selection['baseRowsSha256'], 'Existing Characters rows/order changed')
    require(not set(chosen) & {r[0] for r in base}, 'Selected glyph already in base catalogue')
    catalog_file = ROOT / 'public/data/catalog.json'
    catalog_raw = catalog_file.read_bytes()
    catalog = json.loads(catalog_raw)
    variants = json.loads((ROOT / 'public/data/character-variants-v1.4.0.json').read_bytes())
    headings = {int(re.search(r'Radical #(\d+)', row[3])[1]): row[0]
                for row in json.loads((ROOT / 'public/data/radicals.json').read_bytes())['radicals']}
    rows, records, audio = source_records(chosen, sources, catalog, variants, headings)
    require(len(character_rows) == len(base) or len(character_rows) >= len(base) + len(rows), 'Unexpected appended Characters scope')
    if len(character_rows) > len(base):
        require(character_rows[len(base):len(base) + len(rows)] == rows, 'Imported tuple changed; explicit source update required')
        # Later owner-requested batches keep their own frozen source checks. This
        # importer preserves their exact bound rows instead of erasing their data.
        for row in character_rows[len(base) + len(rows):]:
            require(catalog.get('characterAdditions', {}).get('records', {}).get(row[0], {}).get('recordedRow') == row,
                    'Unbound later character addition')
        generated_characters = character_raw
    else:
        require(sha(character_raw) == selection['baseCharactersSha256'], 'Base character bytes changed')
        position = character_raw.rfind(b']')
        generated_characters = character_raw[:position] + b',' + compact(rows)[1:-1] + character_raw[position:]
    additions = {'schemaVersion': 1, 'selectionSha256': sha(selection_raw), 'sourcesSha256': sha(sources_raw),
                 'source': 'Owner-requested exact app/corpus character-gap import, 2026-12-21', 'records': records}
    existing = catalog.get('characterAdditions', {})
    additions['records'].update({glyph: record for glyph, record in existing.get('records', {}).items() if glyph not in records})
    if existing.get('batches'):
        additions['batches'] = existing['batches']
    # Replace only our two owned metadata fields; leave all other JSON bytes intact.
    updated = catalog_raw
    key = 'characterAdditions'
    if key in catalog:
        old = compact(catalog[key])
        require(updated.count(old) == 1, 'Cannot safely replace addition metadata')
        updated = updated.replace(old, compact(additions), 1)
    else:
        position = updated.rfind(b'}')
        updated = updated[:position] + b',"characterAdditions":' + compact(additions) + updated[position:]
    old_audio = compact(catalog['readingAudio'])
    require(updated.count(old_audio) == 1, 'Cannot safely replace reading-audio map')
    updated = updated.replace(old_audio, compact({**catalog['readingAudio'], **audio}), 1)
    supplements = catalog.get('definitionSupplements', {}).get('records', {})
    supplemented = sum(not row[2] and supplements.get(row[0], {}).get('recordedRow') == row
                       and bool(supplements.get(row[0], {}).get('meaning')) for row in rows)
    summary = {'selected': len(chosen), 'baseRows': len(base), 'newStoredRows': len(base) + len(rows),
               'rawEnglishAvailable': sum(bool(row[2]) for row in rows), 'rawEnglishMissing': sum(not row[2] for row in rows),
               'sourceBoundSupplements': supplemented,
               'englishAvailable': sum(bool(row[2]) for row in rows) + supplemented,
               'englishMissing': sum(not row[2] for row in rows) - supplemented,
               'script': dict(Counter(row[4] if len(row) > 4 else 'unclassified' for row in rows)),
               'polyphones': sum(len(records[glyph]['readings']) > 1 for glyph in chosen),
               'radicalAlternatives': sum(len(records[glyph]['radicals']) > 1 for glyph in chosen),
               'selectionSha256': sha(selection_raw), 'sourcesSha256': sha(sources_raw),
               'geometry': 'No inferred or substituted outlines; existing exact-source geometry remains lazy.'}
    return {character_file: generated_characters, catalog_file: updated,
            ROOT / 'reports/missing-character-import.json': (json.dumps(summary, ensure_ascii=False, indent=2) + '\n').encode('utf8')}, summary


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    outputs, summary = build()
    for path, raw in outputs.items():
        if args.write:
            path.write_bytes(raw)
        else:
            require(path.read_bytes() == raw, f'Stale character import: {path.relative_to(ROOT)}')
    print(json.dumps(summary, indent=2))
