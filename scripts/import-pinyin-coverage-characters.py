"""Import the separately frozen exact character examples for empty Pinyin sounds.

Reuses the app/corpus source compiler, preserving all earlier tuples and batches.
No word-internal neutral tone creates a lexical reading or an invented outline.
"""
import argparse
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/pinyin-character-coverage'
spec = importlib.util.spec_from_file_location('character_sources', Path(__file__).with_name('import-missing-app-characters.py'))
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)


def build():
    selection_raw = (INPUT / 'selection.json').read_bytes()
    plan = json.loads(selection_raw)
    evidence_raw = (INPUT / 'sources.json').read_bytes()
    evidence = json.loads(evidence_raw)
    source.require(source.sha(evidence_raw) == plan['sourcesSha256'], 'Pinyin character source evidence changed')
    source.require(source.sha((ROOT / 'src/data/pinyin/inventory.json').read_bytes()) == plan['inventorySha256'], 'Pinyin inventory changed; re-audit coverage')
    audio_raw = (ROOT / 'src/data/pinyin/audio.json').read_bytes()
    source.require(source.sha(audio_raw) == plan['audioManifestSha256'], 'Pinyin recording manifest changed')
    sound_audio = json.loads(audio_raw)
    chosen = [item['glyph'] for item in plan['glyphs']]
    source.require(len(chosen) == len(set(chosen)) == 20 and set(chosen) == set(evidence['records']), 'Frozen pinyin character selection changed')
    path = ROOT / 'public/data/characters.json'
    raw = path.read_bytes()
    current = json.loads(raw)['characters']
    base = current[:plan['baseCharacterCount']]
    source.require(source.sha(source.compact(base)) == plan['baseRowsSha256'], 'Existing character prefix changed')
    source.require(not set(chosen) & {row[0] for row in base}, 'Selected glyph already in base')
    catalog_path = ROOT / 'public/data/catalog.json'
    catalog_raw = catalog_path.read_bytes()
    catalog = json.loads(catalog_raw)
    variants = json.loads((ROOT / 'public/data/character-variants-v1.4.0.json').read_bytes())
    import re
    headings = {int(re.search(r'Radical #(\d+)', row[3])[1]): row[0]
                for row in json.loads((ROOT / 'public/data/radicals.json').read_bytes())['radicals']}
    rows, records, audio = source.source_records(chosen, evidence, catalog, variants, headings)
    # Reuse the chart's exact toned recordings, with its source/speaker/license.
    # This copies CDN pointers only; word/neutral recordings never become syllables.
    attachments = dict(catalog['audio'])
    bindings = {**catalog['readingAudio'], **audio}
    requested = [(glyph, reading) for glyph, record in records.items() for reading in dict.fromkeys([record['recordedRow'][1], *record['readings']])]
    requested += [('哈', 'hà'), ('嚷', 'rāng')]
    for glyph, reading in requested:
        sound_id = source.pinyin.reading_importer.numbered(reading).replace('u:', 'ü')
        recording = sound_audio['recordings'].get(sound_id)
        if sound_id.endswith('5') or not recording or bindings.get(glyph, {}).get(reading):
            continue
        recording_id = 'cmn-syl-' + sound_id.replace('ü', 'v')
        attachment = {'url': recording['url'], 'source': 'audio-cmn / Chen Wang (Pinyin sound chart)',
                      'license': sound_audio['source']['license'], 'recordingKind': 'syllable'}
        source.require(recording_id not in attachments or attachments[recording_id] == attachment, 'Existing recording ID conflicts')
        attachments[recording_id] = attachment
        bindings[glyph] = {**bindings.get(glyph, {}), reading: recording_id}
    for selected, row in zip(plan['glyphs'], rows):
        readings = [source.pinyin.reading_importer.numbered(reading).replace('u:', 'ü') for reading in records[row[0]]['readings']]
        source.require(selected['soundId'] in readings, f'{row[0]} lacks its selected exact reading')
        source.require(row[1] and row[2], f'{row[0]} lacks a sourced reading/definition')
    if len(current) == len(base):
        position = raw.rfind(b']')
        generated = raw[:position] + b',' + source.compact(rows)[1:-1] + raw[position:]
    else:
        source.require(current[len(base):len(base) + len(rows)] == rows, 'Pinyin addition tuples/scope changed')
        for later in current[len(base) + len(rows):]:
            source.require(catalog.get('characterAdditions', {}).get('records', {}).get(later[0], {}).get('recordedRow') == later,
                           'Unbound later character addition')
        generated = raw
    additions = catalog['characterAdditions']
    updated = {**additions, 'records': {**additions['records'], **records},
               'batches': {**additions.get('batches', {}), 'pinyin-character-coverage': {
                   'selectionSha256': source.sha(selection_raw), 'sourcesSha256': source.sha(evidence_raw),
                   'source': 'Owner-requested empty Pinyin character examples, 2026-12-21', 'glyphs': chosen}}}
    old = source.compact(additions)
    source.require(catalog_raw.count(old) == 1, 'Cannot safely replace character additions')
    metadata = catalog_raw.replace(old, source.compact(updated), 1)
    old_audio = source.compact(catalog['readingAudio'])
    source.require(metadata.count(old_audio) == 1, 'Cannot safely replace reading audio')
    metadata = metadata.replace(old_audio, source.compact(bindings), 1)
    old_attachments = source.compact(catalog['audio'])
    source.require(metadata.count(old_attachments) == 1, 'Cannot safely replace recording attachments')
    metadata = metadata.replace(old_attachments, source.compact(attachments), 1)
    return {path: generated, catalog_path: metadata}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for path, raw in build().items():
        if args.write:
            path.write_bytes(raw)
        else:
            source.require(path.read_bytes() == raw, f'Stale pinyin character import: {path}')
    print('Verified 20 exact-source Pinyin character additions; previous tuples preserved.')
