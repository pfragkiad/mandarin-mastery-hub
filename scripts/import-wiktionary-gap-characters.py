"""Import the owner's frozen lexical-source-backed Wiktionary character gaps.

Preparation preserves exact source fields and the entire pre-import prefix.
Ordinary replay is offline, tuple guarded, and independent of changing gap reports.
Combined multi-reading English is never split by guessing which sense it owns.
"""
import argparse
from collections import Counter, defaultdict
import csv
import gzip
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import quote
import zipfile

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/wiktionary-character-expansion'
BATCH = 'wiktionary-character-expansion'
ARCHIVE_SHA = 'f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e'
spec = importlib.util.spec_from_file_location('character_sources', Path(__file__).with_name('import-missing-app-characters.py'))
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)
sha, compact, require = source.sha, source.compact, source.require


def portable_result_bytes(raw):
    """Measure repository JSON as UTF-8/CRLF-to-LF; leave stored bytes untouched."""
    canonical = raw.decode('utf8').replace('\r\n', '\n').encode('utf8')
    return {'raw': len(canonical), 'gzip': len(gzip.compress(canonical, mtime=0))}


def prepare(archive):
    require(not (INPUT / 'selection.json').exists(), 'Refusing to overwrite the frozen selection')
    audit = json.loads((ROOT / 'reports/wiktionary-missing-characters.json').read_bytes())
    csv_path = ROOT / 'reports/wiktionary-gap-lexical-sources-available.csv'
    csv.field_size_limit(20_000_000)
    selected = list(csv.DictReader(io.StringIO(csv_path.read_text(encoding='utf8'))))
    require(len(selected) == 2311, 'Expected the owner-requested 2,311 source-covered forms')
    wanted = {r['glyph'] for r in selected}
    gaps = {r['glyph']: r for r in audit['records'] if r['absentFromAllSectionEntries']}
    require(len(wanted) == len(selected) and wanted <= gaps.keys(), 'Candidate inventory changed')
    rows = json.loads((ROOT / 'public/data/characters.json').read_bytes())['characters']
    require(not wanted & {r[0] for r in rows}, 'Selected glyph already in Characters')
    for kind in ['components', 'radicals', 'strokes']:
        require(not wanted & {r[0] for r in json.loads((ROOT / f'public/data/{kind}.json').read_bytes())[kind]}, 'Selected glyph already in another section')
    raw = archive.read_bytes()
    require(sha(raw) == ARCHIVE_SHA, 'Unexpected Unihan archive')
    unihan, members = defaultdict(dict), {}
    fields = {'kMandarin', 'kDefinition', 'kRSUnicode', 'kTotalStrokes', 'kSimplifiedVariant', 'kTraditionalVariant'}
    with zipfile.ZipFile(io.BytesIO(raw)) as zipped:
        for member in ['Unihan_Readings.txt', 'Unihan_IRGSources.txt', 'Unihan_Variants.txt']:
            data = zipped.read(member)
            members[member] = sha(data)
            for number, line in enumerate(data.decode('utf8').splitlines(), 1):
                if not line or line.startswith('#'):
                    continue
                cp, key, value = line.split('\t', 2)
                glyph = chr(int(cp[2:], 16))
                if glyph in wanted and key in fields:
                    unihan[glyph][key] = {'value': value, 'rawLine': line, 'line': number, 'member': member}
    # Validate selected lexical fields against the preserved full source bytes.
    manifest_raw = (ROOT / 'importer/data/glyph-notes/manifest.json').read_bytes()
    manifest = json.loads(manifest_raw)['wiktionary']
    subset = (ROOT / manifest['subset']).read_bytes()
    require(sha(subset) == manifest['subsetSha256'], 'Changed Wiktionary snapshot')
    wiki_lines = gzip.decompress(subset).splitlines(keepends=True)
    cedict_meta = audit['cedictAttribution']
    cedict_raw = (ROOT / cedict_meta['path']).read_bytes()
    require(sha(cedict_raw) == cedict_meta['sha256'], 'Changed CC-CEDICT snapshot')
    cedict_lines = gzip.decompress(cedict_raw).decode('utf8').splitlines()
    records = {}
    for selected_row in selected:
        glyph = selected_row['glyph']
        cc = json.loads(selected_row['cedictEntries'])
        wiki = json.loads(selected_row['wiktionaryEntries'])
        for entry in cc:
            require(cedict_lines[entry['line'] - 1] == entry['rawLine'], 'Changed dictionary locator')
        for entry in wiki:
            raw_line = wiki_lines[entry['subsetLine'] - 1]
            original = json.loads(raw_line)
            require(sha(raw_line) == entry['rawLineSha256'] and original['word'] == glyph, 'Changed Wiktionary locator')
            require(manifest['sourceLines'][entry['subsetLine'] - 1] == entry['sourceLine'], 'Changed Wiktionary line')
            for group, key in [('mandarinPinyin', 'sounds'), ('senses', 'senses')]:
                for field in entry[group]:
                    index = int(field['field'].split('/')[1])
                    require({k: v for k, v in field.items() if k != 'field'} == original[key][index], 'Changed lexical source field')
        records[glyph] = {'unihan': unihan[glyph], 'cedict': cc, 'wiktionary': wiki,
            'ownSelectedHeadword': gaps[glyph]['ownSelectedHeadword'],
            'displayRetainedForExistingCharacter': gaps[glyph]['displayRetainedForExistingCharacter']}
    evidence = {'schemaVersion': 1, 'unihan': {'url': 'https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip',
        'sha256': ARCHIVE_SHA, 'members': members, 'license': 'Unicode License V3',
        'readingOrderDocumentation': 'https://www.unicode.org/reports/tr38/tr38-38.html#kMandarin'},
        'cedict': cedict_meta, 'wiktionaryManifestSha256': sha(manifest_raw),
        'dataset_metadata': audit['dataset_metadata'], 'records': records}
    compressed = gzip.compress(compact(evidence), mtime=0)
    plan = {'schemaVersion': 1, 'date': '2026-12-22', 'ownerRequest': 'Import missing Wiktionary etymology-related glyphs with sourced pinyin and English',
        'candidateAuditSha256': sha((ROOT / 'reports/wiktionary-missing-characters.json').read_bytes()),
        'lexicalCandidatesSha256': sha(csv_path.read_bytes()), 'sourcesSha256': sha(compressed),
        'baseCharacterCount': len(rows), 'baseRowsSha256': sha(compact(rows)),
        'audioManifestSha256': sha((ROOT / 'src/data/pinyin/audio.json').read_bytes()),
        'supplementsSha256': sha((INPUT / 'lexical-supplements.json').read_bytes()),
        'baselineBytes': {name: {'raw': len(b := (ROOT / f'public/data/{name}.json').read_bytes()),
            'gzip': len(gzip.compress(b, mtime=0))} for name in ['characters', 'catalog']},
        'glyphs': [r['glyph'] for r in selected]}
    INPUT.mkdir(parents=True, exist_ok=True)
    (INPUT / 'sources.json.gz').write_bytes(compressed)
    (INPUT / 'selection.json').write_bytes((json.dumps(plan, ensure_ascii=False, indent=2) + '\n').encode('utf8'))
    print(f'Frozen {len(records)} exact candidates and {len(rows)} unchanged original rows')


def marked_reading(text):
    """Accept only an explicit one-syllable pinyin transcription, never a word part.

    Wiktionary repeats marked pinyin followed by parenthesized numeric notation.
    Superscript tones are explicit source tones, not an inferred pronunciation.
    """
    text = unicodedata.normalize('NFC', text.split(' (', 1)[0].strip().lower())
    text = text.translate(str.maketrans('¹²³⁴⁵', '12345'))
    if re.fullmatch(r'[a-zü:]+[1-5]', text):
        try:
            text = source.pinyin.accented_pinyin(text.replace('ü', 'u:'))
        except ValueError:
            return None
    decomposed = unicodedata.normalize('NFD', text)
    if not text or not all('a' <= c <= 'z' or unicodedata.combining(c) for c in decomposed):
        return None
    if len(re.findall('[\u0304\u0301\u030c\u0300]', decomposed)) > 1:
        return None
    return text


def prepare_reading_comparison(archive, refresh=False):
    """Preserve the old reading snapshot and bind a new complete comparison scope."""
    target = INPUT / 'unihan-reading-comparison.json.gz'
    require(not target.exists() or refresh, 'Refusing to overwrite the pinned pronunciation comparison without an explicit refresh')
    manifest_path = ROOT / 'importer/data/character-readings/manifest.json'
    manifest = json.loads(manifest_path.read_bytes())
    previous_source = manifest['sources']['unihan17-pronunciation-comparison']
    previous_raw = (ROOT / previous_source['path']).read_bytes()
    require(sha(previous_raw) == previous_source['sha256'], 'Previous reading snapshot changed')
    previous = json.loads(gzip.decompress(previous_raw) if previous_source['path'].endswith('.gz') else previous_raw)
    raw = archive.read_bytes()
    require(sha(raw) == ARCHIVE_SHA, 'Unexpected Unihan archive')
    with zipfile.ZipFile(io.BytesIO(raw)) as zipped:
        readings_raw = zipped.read('Unihan_Readings.txt')
    require(sha(readings_raw) == previous['memberSha256'], 'Changed Unicode readings member')
    characters = (ROOT / 'public/data/characters.json').read_bytes()
    wanted = {r[0] for r in json.loads(characters)['characters']}
    records = defaultdict(dict)
    for number, line in enumerate(readings_raw.decode('utf8').splitlines(), 1):
        if not line or line.startswith('#'):
            continue
        cp, field, value = line.split('\t', 2)
        glyph = chr(int(cp[2:], 16))
        if glyph in wanted and field in {'kMandarin', 'kHanyuPinyin'}:
            records[glyph][field] = {'value': value, 'rawLine': line, 'line': number}
    require(all(records[g] == fields for g, fields in previous['records'].items()), 'Existing Unicode source fields changed')
    expanded = {**previous, 'charactersSha256': sha(characters), 'records': dict(sorted(records.items(), key=lambda item: ord(item[0])))}
    compressed = gzip.compress(compact(expanded), mtime=0)
    target.write_bytes(compressed)
    manifest['sources']['unihan17-pronunciation-comparison'] = {**previous_source,
        'path': target.relative_to(ROOT).as_posix(), 'sha256': sha(compressed),
        'sourceBytes': len(gzip.decompress(compressed)), 'sourceBytesSha256': sha(gzip.decompress(compressed)), 'acquired': '2026-12-22'}
    manifest_path.write_bytes((json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode('utf8'))
    print(f'Pinned complete reading-comparison fields for {len(wanted)} raw characters; prior snapshot preserved')


def wiki_meaning(entry):
    values = []
    for sense in entry['senses']:
        tags = [t for t in sense.get('tags', []) if t not in {'form-of', 'alt-of'}]
        labels = '(' + ', '.join(tags) + ') ' if tags else ''
        for gloss in sense.get('glosses', []):
            if gloss and labels + gloss not in values:
                values.append(labels + gloss)
    return '; '.join(values)


def compile_record(glyph, evidence, variants, headings, supplement=None):
    fields = {k: v['value'] for k, v in evidence['unihan'].items()}
    for key, entry in evidence['unihan'].items():
        require(entry['rawLine'] == f'U+{ord(glyph):04X}\t{key}\t{entry["value"]}', 'Invalid Unihan identity')
    script, basis = source.script_for(glyph, fields, evidence['cedict'], variants)
    readings, pairs, taiwan = [], defaultdict(list), []
    unqualified, mainland = set(), set()
    unsupported = []

    def remember(value):
        reading = marked_reading(value)
        if reading and reading not in readings:
            readings.append(reading)
        if not reading:
            unsupported.append(value)
        return reading

    unihan_order = list(dict.fromkeys(fields.get('kMandarin', '').split()))
    if len(unihan_order) == 2:
        mainland.add(unihan_order[0])
        taiwan.append(unihan_order[1])
        if script == 'Traditional':
            unihan_order.reverse()
    elif unihan_order:
        unqualified.add(unihan_order[0])
    for value in unihan_order:
        remember(value)
    for entry in evidence['cedict']:
        match = re.fullmatch(r'(\S+) (\S+) \[([^]]+)\] /(.*)/', entry['rawLine'])
        require(match and glyph in match.group(1, 2), 'Invalid dictionary identity')
        try:
            value = source.pinyin.accented_pinyin(match[3].lower())
        except ValueError:
            unsupported.append(match[3])
            continue
        reading = remember(value)
        if reading:
            unqualified.add(reading)
            for gloss in match[4].split('/'):
                gloss = source.pinyin.render_gloss(gloss)
                if gloss and gloss not in pairs[reading]:
                    pairs[reading].append(gloss)
    wiki_glosses, wiki_regional = [], defaultdict(set)
    for entry in evidence['wiktionary']:
        entry_readings = []
        for sound in entry['mandarinPinyin']:
            reading = remember(sound.get('zh_pron', sound.get('other', '')))
            if reading and reading not in entry_readings:
                entry_readings.append(reading)
            tags = sound.get('tags', [])
            if reading and 'Taiwan' in tags and 'Mainland-China' not in tags:
                taiwan.append(reading)
            if reading and 'Mainland-China' in tags:
                mainland.add(reading)
            if reading and 'Taiwan' not in tags and 'Mainland-China' not in tags:
                unqualified.add(reading)
            if reading:
                wiki_regional[reading].update(t for t in tags if t not in {'Mandarin', 'Pinyin', 'Standard-Chinese', 'Standard', 'standard', 'variant'})
        gloss = wiki_meaning(entry)
        if entry_readings and gloss:
            if gloss not in wiki_glosses:
                wiki_glosses.append(gloss)
            # A row listing several pronunciations is not a per-reading sense split.
            if len(entry_readings) == 1 and gloss not in pairs[entry_readings[0]]:
                pairs[entry_readings[0]].append(gloss)
    require(readings, f'{glyph}: no supported explicit character reading')
    # A regional attestation does not erase another source's unqualified/CN use.
    taiwan_only = set(taiwan) - unqualified - mainland
    preferred = [r for r in readings if r in taiwan] if script == 'Traditional' else [r for r in readings if r not in taiwan_only]
    if preferred:
        primary = preferred[0]
        readings = [primary, *(r for r in readings if r != primary)]
    english = fields.get('kDefinition', '')
    if supplement:
        require(supplement['reading'] == fields.get('kMandarin') and supplement['reading'] in readings,
                'Supplement is not bound to the exact recorded glyph reading')
        pairs[supplement['reading']].append(supplement['meaning'])
    all_paired_glosses = list(dict.fromkeys(gloss for values in pairs.values() for gloss in values))
    meaning = english or '; '.join(pairs.get(readings[0], [])) or '; '.join(all_paired_glosses) or '; '.join(wiki_glosses)
    require(meaning, f'{glyph}: no sourced English for a supported reading')
    if len(readings) == 1 and not pairs[readings[0]]:
        pairs[readings[0]] = [meaning]
    mapped = all(pairs[r] for r in readings)
    # Raw tuples retain unpartitioned readings together. A separate exact source
    # primary supports Sound filtering without assigning the combined English.
    row_reading = readings[0] if mapped else ' / '.join(readings)
    radicals = []
    for raw in fields.get('kRSUnicode', '').split():
        match = re.fullmatch(r'(\d+)([\'"!]*)\.(-?\d+)', raw)
        require(match and int(match[1]) in headings, f'{glyph}: unsupported radical assignment')
        radicals.append({'number': int(match[1]), 'glyph': headings[int(match[1])], 'residual': int(match[3]), 'raw': raw})
    strokes = fields.get('kTotalStrokes', '').split()
    require(all(v.isdigit() for v in strokes), 'Invalid exact stroke count')
    facts = ([f'{strokes[0]} strokes'] if strokes else []) + ([f'{radicals[0]["glyph"]} radical'] if radicals else [])
    row = [glyph, row_reading, meaning, ' · '.join(facts)]
    if script:
        row.append(script)
    links = []
    if evidence['unihan']:
        links.append({'label': 'Unicode Unihan', 'url': f'https://www.unicode.org/cgi-bin/GetUnihanData.pl?codepoint={ord(glyph):X}'})
    if evidence['cedict']:
        links.append({'label': 'CC-CEDICT', 'url': f'https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb={quote(glyph)}'})
    if evidence['wiktionary']:
        links.append({'label': 'Wiktionary', 'url': 'https://en.wiktionary.org/wiki/' + quote(glyph) + '#Chinese'})
    if supplement:
        links.extend(link for link in supplement['sourceLinks'] if link not in links)
    note = 'Source import, not independent linguistic review. Combined character glosses are not reading-specific; unsupported transcriptions stay offline. Etymology, dictionary radicals and geometry are independent.'
    if any(wiki_regional.values()):
        note += ' Recorded pronunciation qualifiers: ' + '; '.join(r + ': ' + ', '.join(sorted(tags)) for r, tags in wiki_regional.items() if tags) + '.'
    if supplement:
        note += ' ' + supplement['scope']
    record = {'recordedRow': row, 'readings': {r: '; '.join(pairs[r]) for r in readings} if mapped else {},
        'primaryReading': readings[0], 'definitionSource': 'unihan' if english else 'cc-cedict' if evidence['cedict'] else 'wiktionary',
        'source': 'Unicode Unihan 17.0.0 (Unicode License V3); exact-headword CC-CEDICT, MDBG/community contributors (CC BY-SA 4.0); English Wiktionary contributors via the frozen Kaikki Chinese snapshot (see source notices).',
        'sourceUrl': links[0]['url'], 'sourceLinks': links, 'note': note, 'radicals': radicals,
        'scriptBasis': basis, 'unihanDefinition': english, 'unihanMandarin': fields.get('kMandarin', '')}
    return row, record, readings, unsupported


def build(refresh_batch=False):
    plan_raw = (INPUT / 'selection.json').read_bytes()
    plan = json.loads(plan_raw)
    evidence_raw = (INPUT / 'sources.json.gz').read_bytes()
    require(sha(evidence_raw) == plan['sourcesSha256'], 'Frozen source evidence changed')
    evidence = json.loads(gzip.decompress(evidence_raw))
    supplement_raw = (INPUT / 'lexical-supplements.json').read_bytes()
    require(sha(supplement_raw) == plan['supplementsSha256'], 'Lexical supplement evidence changed')
    supplements = json.loads(supplement_raw)['records']
    chosen = plan['glyphs']
    require(len(chosen) == len(set(chosen)) == 2311 and set(chosen) == set(evidence['records']), 'Frozen character scope changed')
    path = ROOT / 'public/data/characters.json'
    raw = path.read_bytes()
    current = json.loads(raw)['characters']
    base = current[:plan['baseCharacterCount']]
    require(sha(compact(base)) == plan['baseRowsSha256'], 'Existing character prefix changed')
    require(not set(chosen) & {r[0] for r in base}, 'Selected glyph already in base')
    catalog_path = ROOT / 'public/data/catalog.json'
    catalog_raw = catalog_path.read_bytes()
    catalog = json.loads(catalog_raw)
    variants = json.loads((ROOT / 'public/data/character-variants-v1.4.0.json').read_bytes())
    headings = {int(re.search(r'Radical #(\d+)', row[3])[1]): row[0] for row in json.loads((ROOT / 'public/data/radicals.json').read_bytes())['radicals']}
    audio_raw = (ROOT / 'src/data/pinyin/audio.json').read_bytes()
    require(sha(audio_raw) == plan['audioManifestSha256'], 'Sound recording manifest changed')
    sound_audio = json.loads(audio_raw)
    rows, records, bindings, attachments, unsupported = [], {}, dict(catalog['readingAudio']), dict(catalog['audio']), {}
    syllables = {}
    for existing in catalog['readingAudio'].values():
        for reading, recording in existing.items():
            if recording and attachments.get(recording, {}).get('recordingKind') == 'syllable':
                syllables.setdefault(reading, recording)
    for glyph in chosen:
        row, record, readings, held = compile_record(glyph, evidence['records'][glyph], variants, headings, supplements.get(glyph))
        rows.append(row)
        records[glyph] = record
        if held:
            unsupported[glyph] = list(dict.fromkeys(held))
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
        require(glyph not in bindings or bindings[glyph] == exact_audio, 'Existing audio binding conflicts')
        bindings[glyph] = exact_audio
    if len(current) == len(base):
        position = raw.rfind(b']')
        generated = raw[:position] + b',' + compact(rows)[1:-1] + raw[position:]
    else:
        previous_rows = current[len(base):len(base) + len(rows)]
        if previous_rows != rows:
            require(refresh_batch, 'Imported character tuples changed; an explicit source-bound batch refresh is required')
            batch = catalog['characterAdditions'].get('batches', {}).get(BATCH, {})
            require(batch.get('selectionSha256') == sha(plan_raw) and batch.get('sourcesSha256') == sha(evidence_raw), 'Previous batch source binding changed')
            require([r[0] for r in previous_rows] == chosen and all(catalog['characterAdditions']['records'][r[0]]['recordedRow'] == r for r in previous_rows), 'Edited batch tuple cannot be refreshed')
            old = b',' + compact(previous_rows)[1:-1]
            require(raw.count(old) == 1, 'Cannot safely replace own appended tuples')
            generated = raw.replace(old, b',' + compact(rows)[1:-1], 1)
        else:
            generated = raw
        for later in current[len(base) + len(rows):]:
            require(catalog['characterAdditions']['records'].get(later[0], {}).get('recordedRow') == later, 'Unbound later addition')
    additions = catalog['characterAdditions']
    updated = {**additions, 'records': {**additions['records'], **records},
        'batches': {**additions.get('batches', {}), BATCH: {'selectionSha256': sha(plan_raw),
            'sourcesSha256': sha(evidence_raw), 'source': plan['ownerRequest'], 'glyphs': chosen}}}
    metadata = catalog_raw
    for key, value in [('characterAdditions', updated), ('readingAudio', bindings), ('audio', attachments)]:
        original = compact(catalog[key])
        require(metadata.count(original) == 1, f'Cannot safely replace {key}')
        metadata = metadata.replace(original, compact(value), 1)
    summary = {'selected': len(chosen), 'baseRawCharacters': len(base), 'importedRawCharacters': len(base) + len(rows),
        'ownSelectedHeadwords': sum(evidence['records'][g]['ownSelectedHeadword'] for g in chosen),
        'gapsInExistingNotes': sum(evidence['records'][g]['displayRetainedForExistingCharacter'] for g in chosen),
        'script': dict(Counter(r[4] if len(r) > 4 else 'unclassified' for r in rows)),
        'dictionaryRadicalAvailable': sum(bool(r['radicals']) for r in records.values()),
        'combinedMultiReadingRows': sum('/' in r[1] for r in rows),
        'perReadingMeaningsAvailable': sum(bool(r['readings']) for r in records.values()),
        'readings': sum(len(bindings[g]) for g in chosen),
        'recordedSyllableBindings': sum(bool(v) for g in chosen for v in bindings[g].values()),
        'unsupportedSourceTranscriptions': unsupported, 'baselineBytes': plan['baselineBytes'],
        'resultBytesMode': 'Repository-owned UTF-8 text with CRLF converted to LF only; files are not rewritten',
        'baselineBytesMode': 'Unchanged frozen exact-byte measurements from selection.json',
        'resultBytes': {name: portable_result_bytes(b) for name, b in [('characters', generated), ('catalog', metadata)]},
        'selectionSha256': sha(plan_raw), 'sourcesSha256': sha(evidence_raw)}
    return {path: generated, catalog_path: metadata, ROOT / 'reports/wiktionary-character-import.json':
        (json.dumps(summary, ensure_ascii=False, indent=2) + '\n').encode('utf8')}, summary


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    for flag in ['prepare', 'prepare-reading-comparison', 'write', 'check']:
        mode.add_argument('--' + flag, action='store_true')
    parser.add_argument('--unihan-archive', type=Path, default=ROOT / 'importer/data/stroke-names/component-review/raw/Unihan-17.0.0.zip')
    parser.add_argument('--refresh-batch', action='store_true', help='Explicitly refresh only this exact source-bound batch, rejecting edited tuples')
    args = parser.parse_args()
    if args.prepare:
        prepare(args.unihan_archive)
    elif args.prepare_reading_comparison:
        prepare_reading_comparison(args.unihan_archive, args.refresh_batch)
    else:
        require(not args.refresh_batch or args.write, 'Batch refresh requires --write')
        outputs, summary = build(args.refresh_batch)
        for path, content in outputs.items():
            if args.write:
                path.write_bytes(content)
            else:
                actual = path.read_bytes()
                if path.parent == ROOT / 'reports':
                    actual = actual.decode('utf8').replace('\r\n', '\n').encode('utf8')
                require(actual == content, f'Stale output: {path}')
        print(json.dumps({k: v for k, v in summary.items() if k != 'unsupportedSourceTranscriptions'}, indent=2))
