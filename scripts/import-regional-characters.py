"""Import the 23 owner-approved regional character forms into Characters.

Reads the checksum-verified regional source report and official lexical review
offline, preserves the entire pre-import prefix of public/data/characters.json,
and binds each new tuple in catalog.json characterAdditions + readingAudio.
Unresolved secondary readings stay unpartitioned; no senses are fabricated.
"""
import argparse
from collections import Counter
import importlib.util
import json
from pathlib import Path
import re
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
BATCH = 'regional-character-expansion'
BASE_COUNT = 12477
REPORT_PATH = ROOT / 'reports/regional-character-import-sources.json'
OFFICIAL_PATH = ROOT / 'importer/data/character-variants/official-lexical-review.json'

spec = importlib.util.spec_from_file_location('character_sources', Path(__file__).with_name('import-missing-app-characters.py'))
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)
sha, compact, require = source.sha, source.compact, source.require


def hanyu_readings(raw_value):
    """Extract ordered pinyin syllables from a Unihan kHanyuPinyin field."""
    out = []
    for segment in raw_value.split():
        part = segment.split(':', 1)[-1]
        for reading in part.split(','):
            reading = reading.strip()
            if reading and reading not in out:
                out.append(reading)
    return out


def compile_entry(entry, official_sources, variants, headings):
    glyph = entry['glyph']
    unihan = entry['unihanFields']
    fields = {k: v['value'] for k, v in unihan.items()}
    for key, item in unihan.items():
        require(item['rawLine'] == f'U+{ord(glyph):04X}\t{key}\t{item["value"]}', f'{glyph}: invalid Unihan identity')
    cedict = entry['cedictEntries']
    script, basis = source.script_for(glyph, fields, cedict, variants)
    official = entry.get('officialFollowup')

    # Collect ordered readings from official review, Unihan, and CC-CEDICT.
    readings = []
    def add_reading(val):
        val = val.strip()
        if val and val not in readings:
            readings.append(val)

    if official:
        add_reading(official['primaryProposal'])
        for binding in official.get('sourceSenseBindings', []):
            add_reading(binding['reading'])
        for sid in official.get('sourceIds', []):
            for r in official_sources.get(sid, {}).get('readings', []):
                add_reading(r)
    for r in fields.get('kMandarin', '').split():
        add_reading(r)
    for c in cedict:
        add_reading(c['displayPinyin'])
    for r in hanyu_readings(fields.get('kHanyuPinyin', '')):
        add_reading(r)
    require(readings, f'{glyph}: no recorded reading')

    # Build per-reading English map only when every recorded reading has an explicit
    # source binding; otherwise retain the combined row with readings={} so secondary
    # readings never inherit an unverified sense.
    pairs = {}
    if official:
        english = official['englishProposal']
        primary = official['primaryProposal']
        for binding in official.get('sourceSenseBindings', []):
            r = binding['reading']
            draft = binding['englishDraft']
            pairs[r] = f'{pairs[r]}; {draft}' if r in pairs and draft not in pairs[r] else pairs.get(r, draft)
        # Keep explicit Cantonese CC-CEDICT wěn reading on 搵 alongside MOE Mandarin wèn.
        for c in cedict:
            r = c['displayPinyin']
            if r not in pairs and glyph == '搵':
                pairs[r] = '; '.join(source.pinyin.render_gloss(g) for g in c['glosses'])
        if len(readings) == 1 and readings[0] not in pairs:
            pairs[readings[0]] = english
        def_source = 'cc-cedict' if 'CC-CEDICT' in official['englishKind'] else 'unihan' if 'Unihan' in official['englishKind'] else 'official-review'
    else:
        primary = readings[0]
        unihan_def = fields.get('kDefinition', '')
        cedict_glosses = ['; '.join(source.pinyin.render_gloss(g) for g in c['glosses']) for c in cedict]
        # Prefer Unihan's direct English definition over bare "variant of ..." CC-CEDICT glosses.
        if unihan_def:
            english = unihan_def
            if len(readings) == 1:
                # Keep richer non-variant CC-CEDICT glosses (e.g. 枴 cane; walking stick...) when available.
                non_variant = [g for g in cedict_glosses if not re.match(r'^(old )?variant of\b', g, re.I)]
                pairs[primary] = non_variant[0] if non_variant and len(non_variant[0]) > len(unihan_def) else unihan_def
            def_source = 'unihan'
        else:
            english = cedict_glosses[0]
            if len(readings) == 1:
                pairs[primary] = english
            def_source = 'cc-cedict'

    require(english, f'{glyph}: missing English meaning')
    mapped = bool(pairs) and all(r in pairs and pairs[r] for r in readings)
    ordered_pairs = {r: pairs[r] for r in readings} if mapped else {}
    row_reading = primary if mapped else ' / '.join(readings)

    radicals = []
    for raw in fields.get('kRSUnicode', '').split():
        match = re.fullmatch(r'(\d+)([\'"!]*)\.(-?\d+)', raw)
        require(match and int(match[1]) in headings, f'{glyph}: unsupported radical assignment')
        radicals.append({'number': int(match[1]), 'glyph': headings[int(match[1])], 'residual': int(match[3]), 'raw': raw})
    strokes = fields.get('kTotalStrokes', '').split()
    require(all(v.isdigit() for v in strokes), f'{glyph}: invalid stroke count')
    facts = ([f'{strokes[0]} strokes'] if strokes else []) + ([f'{radicals[0]["glyph"]} radical'] if radicals else [])
    row = [glyph, row_reading, english, ' · '.join(facts)]
    if script:
        row.append(script)

    links = [{'label': 'Unicode Unihan', 'url': f'https://www.unicode.org/cgi-bin/GetUnihanData.pl?codepoint={ord(glyph):X}'}]
    if cedict:
        links.append({'label': 'CC-CEDICT', 'url': f'https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb={quote(glyph)}'})
    if official:
        for sid in official['sourceIds']:
            src = official_sources[sid]
            label = 'Taiwan MOE' if sid.startswith('moe-') else 'CNS11643' if sid.startswith('cns-') else 'HK CLIAC (2016)'
            link = {'label': label, 'url': src['url']}
            if link not in links:
                links.append(link)

    source_parts = ['Unicode Unihan 17.0.0 (Unicode License V3)']
    if cedict:
        source_parts.append('exact-headword CC-CEDICT, MDBG/community contributors (CC BY-SA 4.0)')
    if official:
        source_parts.append('official dictionary extracts in importer/data/character-variants/official-lexical-review.json (editorial English translations/descriptions)')
    note = 'Owner-approved regional character import. '
    if official:
        note += official['resolution']
        if official.get('remaining'):
            note += ' ' + ' '.join(official['remaining'])
    else:
        note += 'Readings and English come directly from exact Unihan 17.0.0 and CC-CEDICT records. Etymology, dictionary radicals and geometry stay independent.'

    record = {
        'recordedRow': row,
        'readings': ordered_pairs,
        'primaryReading': primary,
        'definitionSource': def_source,
        'source': '; '.join(source_parts) + '.',
        'sourceUrl': links[0]['url'],
        'sourceLinks': links,
        'note': note,
        'radicals': radicals,
        'scriptBasis': basis,
        'unihanDefinition': fields.get('kDefinition', ''),
        'unihanMandarin': fields.get('kMandarin', ''),
    }
    return row, record, readings


def build():
    report_raw = REPORT_PATH.read_bytes()
    report = json.loads(report_raw)
    official_raw = OFFICIAL_PATH.read_bytes()
    official = json.loads(official_raw)
    expected_official_sha = report['sources']['officialReview']['sha256']
    require(sha(official_raw) == expected_official_sha, 'official-lexical-review.json checksum mismatch with report')

    entries = report['entries']
    chosen = [e['glyph'] for e in entries]
    require(len(chosen) == len(set(chosen)) == 23, f'Expected 23 unique regional candidates, got {len(chosen)}')

    chars_path = ROOT / 'public/data/characters.json'
    chars_raw = chars_path.read_bytes()
    current = json.loads(chars_raw)['characters']
    base = current[:BASE_COUNT]
    require(len(base) == BASE_COUNT, f'Expected at least {BASE_COUNT} base rows')
    require(not set(chosen) & {r[0] for r in base}, 'Selected regional glyph already in base characters')

    catalog_path = ROOT / 'public/data/catalog.json'
    catalog_raw = catalog_path.read_bytes()
    catalog = json.loads(catalog_raw)
    variants = json.loads((ROOT / 'public/data/character-variants-v1.4.0.json').read_bytes())
    headings = {int(re.search(r'Radical #(\d+)', row[3])[1]): row[0] for row in json.loads((ROOT / 'public/data/radicals.json').read_bytes())['radicals']}
    sound_audio = json.loads((ROOT / 'src/data/pinyin/audio.json').read_bytes())

    rows, records = [], {}
    bindings, attachments = dict(catalog['readingAudio']), dict(catalog['audio'])
    syllables = {}
    for existing in catalog['readingAudio'].values():
        for reading, recording in existing.items():
            if recording and attachments.get(recording, {}).get('recordingKind') == 'syllable':
                syllables.setdefault(reading, recording)

    for entry in entries:
        row, record, readings = compile_entry(entry, official['sources'], variants, headings)
        rows.append(row)
        records[entry['glyph']] = record
        exact_audio = {}
        for reading in readings:
            sound_id = source.pinyin.reading_importer.numbered(reading).replace('u:', 'ü')
            recording = sound_audio['recordings'].get(sound_id)
            recording_id = syllables.get(reading) if not sound_id.endswith('5') else None
            if recording_id is None and recording and not sound_id.endswith('5'):
                recording_id = 'cmn-syl-' + sound_id.replace('ü', 'v')
                attachment = {'url': recording['url'], 'source': 'audio-cmn / Chen Wang (Pinyin sound chart)',
                    'license': sound_audio['source']['license'], 'recordingKind': 'syllable'}
                if recording_id in attachments and attachments[recording_id] != attachment:
                    recording_id = 'cmn-chart-syl-' + sound_id.replace('ü', 'v')
                require(recording_id not in attachments or attachments[recording_id] == attachment, 'Recording ID conflict')
                attachments[recording_id] = attachment
            exact_audio[reading] = recording_id
        require(entry['glyph'] not in bindings or bindings[entry['glyph']] == exact_audio, f'Audio conflict for {entry["glyph"]}')
        bindings[entry['glyph']] = exact_audio

    if len(current) == BASE_COUNT:
        pos = chars_raw.rfind(b']')
        generated = chars_raw[:pos] + b',' + compact(rows)[1:-1] + chars_raw[pos:]
    else:
        tail = current[BASE_COUNT:BASE_COUNT + len(rows)]
        require(tail == rows, 'Regional batch rows differ from current characters.json')
        generated = chars_raw

    additions = catalog['characterAdditions']
    updated = {
        **additions,
        'records': {**additions['records'], **records},
        'batches': {
            **additions.get('batches', {}),
            BATCH: {
                'reportSha256': sha(report_raw),
                'officialReviewSha256': sha(official_raw),
                'source': 'Owner-approved import of 23 regional Taiwan/Hong Kong character forms',
                'glyphs': chosen,
            },
        },
    }
    metadata = catalog_raw
    for key, value in [('characterAdditions', updated), ('readingAudio', bindings), ('audio', attachments)]:
        original = compact(catalog[key])
        require(metadata.count(original) == 1, f'Cannot safely replace {key}')
        metadata = metadata.replace(original, compact(value), 1)

    summary = {
        'imported': len(chosen),
        'totalRawCharacters': BASE_COUNT + len(rows),
        'script': dict(Counter(r[4] if len(r) > 4 else 'unclassified' for r in rows)),
        'perReadingMeanings': sum(bool(r['readings']) for r in records.values()),
        'unpartitionedMultiReading': sum(not r['readings'] for r in records.values()),
        'recordedSyllableBindings': sum(bool(v) for g in chosen for v in bindings[g].values()),
        'totalReadings': sum(len(bindings[g]) for g in chosen),
    }
    return {chars_path: generated, catalog_path: metadata}, summary


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    outputs, summary = build()
    for path, content in outputs.items():
        if args.write:
            path.write_bytes(content)
        else:
            require(path.read_bytes() == content, f'Stale output: {path}')
    print(json.dumps(summary, ensure_ascii=False, indent=2))