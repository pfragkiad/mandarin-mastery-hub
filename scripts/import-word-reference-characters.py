"""Fill exact character-card gaps in the frozen meaning-reference word expansion.

Preparation records exact Unihan/CC-CEDICT/Wiktionary evidence and the unchanged
catalogue prefix. Offline replay appends only this batch and tuple-bound metadata;
word readings, compound meanings, script counterparts and outlines are never borrowed.
"""
import argparse
from collections import defaultdict, Counter
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import sys
import zipfile
from vocabulary_store import read_vocabulary, write_vocabulary

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/vocabulary-references/characters'
PLAN = 'importer/data/vocabulary-references/plan.json'
BATCH = 'word-reference-character-expansion'
HAN = re.compile(r'[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U0003ffff]')
ARCHIVE_SHA = 'f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e'
CEDICT = 'importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz'
CEDICT_SHA = 'dbb9d79208dec5149c73834c10ec7cb21cf3cd96d7f8b2a7b53d701a3bdcece8'
spec = importlib.util.spec_from_file_location('reference_character_sources', Path(__file__).with_name('import-wiktionary-gap-characters.py'))
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)
compact, require = source.compact, source.require
page_spec = importlib.util.spec_from_file_location('reference_dictionary_pages', Path(__file__).with_name('acquire-missing-character-definitions.py'))
pages = importlib.util.module_from_spec(page_spec)
page_spec.loader.exec_module(pages)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def text_hash(raw):
    """Repository UTF-8 only; original archives and compressed evidence stay exact."""
    return sha(raw.decode('utf-8').replace('\r\n', '\n').encode('utf-8'))


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


def word_glyphs(plan):
    return {g for entry in plan['entries'] for form in [entry['simplified'], entry.get('traditional') or '']
            for g in form if HAN.fullmatch(g)}


def prepare(archive):
    require(not (INPUT / 'selection.json').exists(), 'Refusing to overwrite the frozen character selection')
    plan_raw = (ROOT / PLAN).read_bytes()
    plan = json.loads(plan_raw)
    current = json.loads((ROOT / 'public/data/characters.json').read_bytes())['characters']
    known = {row[0] for kind in ['characters', 'components', 'radicals', 'strokes']
             for row in json.loads((ROOT / f'public/data/{kind}.json').read_bytes())[kind]}
    chosen = sorted(word_glyphs(plan) - known, key=ord)
    extension_path = INPUT / 'word-extension.json'
    if extension_path.exists():
        cited = {g for item in json.loads(extension_path.read_bytes())['records']
                 for g in item['entry']['simplified'] if HAN.fullmatch(g)}
        chosen += sorted(cited - known - set(chosen), key=ord)
    require(chosen and '㺝' in chosen, 'Expected the reported character-card gap')
    wanted = set(chosen)
    raw = archive.read_bytes()
    require(sha(raw) == ARCHIVE_SHA, 'Unexpected Unihan archive')
    fields = {'kMandarin', 'kDefinition', 'kRSUnicode', 'kTotalStrokes', 'kSimplifiedVariant', 'kTraditionalVariant'}
    unihan, members = defaultdict(dict), {}
    with zipfile.ZipFile(archive) as zipped:
        for member in ['Unihan_Readings.txt', 'Unihan_IRGSources.txt', 'Unihan_Variants.txt']:
            data = zipped.read(member)
            members[member] = sha(data)
            for number, line in enumerate(data.decode('utf-8').splitlines(), 1):
                if not line or line.startswith('#'):
                    continue
                cp, key, value = line.split('\t', 2)
                glyph = chr(int(cp[2:], 16))
                if glyph in wanted and key in fields:
                    unihan[glyph][key] = {'value': value, 'rawLine': line, 'line': number, 'member': member}
    cedict_raw = (ROOT / CEDICT).read_bytes()
    require(sha(cedict_raw) == CEDICT_SHA, 'Changed CC-CEDICT snapshot')
    dictionary = defaultdict(list)
    for number, line in enumerate(gzip.decompress(cedict_raw).decode('utf-8').splitlines(), 1):
        match = re.fullmatch(r'(\S+) (\S+) \[([^]]+)\] /(.*)/', line)
        if match:
            for glyph in wanted & set(match.group(1, 2)):
                dictionary[glyph].append({'rawLine': line, 'line': number,
                    'traditional': match[1], 'simplified': match[2]})
    manifest = json.loads((ROOT / 'importer/data/glyph-notes/manifest.json').read_bytes())['wiktionary']
    wiki_raw = (ROOT / manifest['subset']).read_bytes()
    require(sha(wiki_raw) == manifest['subsetSha256'], 'Changed Wiktionary snapshot')
    wiki = defaultdict(list)
    for number, line in enumerate(gzip.decompress(wiki_raw).splitlines(keepends=True), 1):
        row = json.loads(line)
        if row.get('word') in wanted:
            wiki[row['word']].append({'subsetLine': number, 'sourceLine': manifest['sourceLines'][number - 1],
                'rawLineSha256': sha(line), 'rawLine': line.decode('utf-8')})
    evidence = {'schemaVersion': 1,
        'unihan': {'url': 'https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip', 'version': '17.0.0',
            'license': 'Unicode License V3', 'archiveSha256': ARCHIVE_SHA, 'members': members},
        'cedict': {'path': CEDICT, 'sha256': CEDICT_SHA, 'license': 'CC BY-SA 4.0'},
        'wiktionary': {'subset': manifest['subset'], 'subsetSha256': manifest['subsetSha256'], 'license': 'CC BY-SA 4.0'},
        'records': {g: {'unihan': unihan[g], 'cedict': dictionary[g], 'wiktionary': wiki[g]} for g in chosen}}
    packed = gzip.compress(compact(evidence), mtime=0)
    selection = {'schemaVersion': 1, 'sourcePlan': PLAN, 'planSha256Utf8Lf': text_hash(plan_raw),
        'baseCharacterCount': len(current), 'baseRowsSha256': sha(compact(current)),
        'sourcesSha256': sha(packed), 'glyphs': chosen,
        'reason': 'Exact Han code points in the existing meaning-reference Words records without a card in any glyph section.'}
    catalog = json.loads((ROOT / 'public/data/catalog.json').read_bytes())
    selection['priorReadingAudio'] = {g: catalog['readingAudio'][g] for g in chosen if g in catalog['readingAudio']}
    INPUT.mkdir(parents=True, exist_ok=True)
    (INPUT / 'sources.json.gz').write_bytes(packed)
    (INPUT / 'selection.json').write_bytes(json_bytes(selection))
    print(f'Prepared {len(chosen)} exact character-card additions')


def validate_evidence(evidence):
    cedict_raw = (ROOT / CEDICT).read_bytes()
    require(sha(cedict_raw) == evidence['cedict']['sha256'] == CEDICT_SHA, 'Changed dictionary bytes')
    cedict_lines = gzip.decompress(cedict_raw).decode('utf-8').splitlines()
    wiki = evidence['wiktionary']
    wiki_raw = (ROOT / wiki['subset']).read_bytes()
    require(sha(wiki_raw) == wiki['subsetSha256'], 'Changed Wiktionary bytes')
    wiki_lines = gzip.decompress(wiki_raw).splitlines(keepends=True)
    for glyph, record in evidence['records'].items():
        for key, entry in record['unihan'].items():
            require(entry['rawLine'] == f'U+{ord(glyph):04X}\t{key}\t{entry["value"]}', 'Substituted Unihan identity')
        for entry in record['cedict']:
            require(cedict_lines[entry['line'] - 1] == entry['rawLine'], 'Substituted dictionary tuple')
        for entry in record['wiktionary']:
            raw = entry['rawLine'].encode('utf-8')
            require(raw == wiki_lines[entry['subsetLine'] - 1] and sha(raw) == entry['rawLineSha256'], 'Substituted Wiktionary line')
            require(json.loads(raw)['word'] == glyph, 'Substituted Wiktionary identity')


def build():
    selection_raw = (INPUT / 'selection.json').read_bytes()
    selection = json.loads(selection_raw)
    packed = (INPUT / 'sources.json.gz').read_bytes()
    require(sha(packed) == selection['sourcesSha256'], 'Frozen source evidence changed')
    evidence = json.loads(gzip.decompress(packed))
    plan_raw = (ROOT / PLAN).read_bytes()
    require(text_hash(plan_raw) == selection['planSha256Utf8Lf'], 'Source word plan changed')
    plan = json.loads(plan_raw)
    validate_evidence(evidence)
    chosen = selection['glyphs']
    require(len(chosen) == len(set(chosen)) and set(chosen) == set(evidence['records']), 'Changed selection')
    char_path, catalog_path = ROOT / 'public/data/characters.json', ROOT / 'public/data/catalog.json'
    char_raw, catalog_raw = char_path.read_bytes(), catalog_path.read_bytes()
    current = json.loads(char_raw)['characters']
    base_count = selection['baseCharacterCount']
    require(sha(compact(current[:base_count])) == selection['baseRowsSha256'], 'Existing Characters prefix changed')
    require(not set(chosen) & {r[0] for r in current[:base_count]}, 'Duplicate character identity')
    for kind in ['components', 'radicals', 'strokes']:
        require(not set(chosen) & {r[0] for r in json.loads((ROOT / f'public/data/{kind}.json').read_bytes())[kind]}, 'Existing card in another section')
    catalog = json.loads(catalog_raw)
    variants = json.loads((ROOT / 'public/data/character-variants-v1.4.0.json').read_bytes())
    headings = {int(re.search(r'Radical #(\d+)', r[3])[1]): r[0]
        for r in json.loads((ROOT / 'public/data/radicals.json').read_bytes())['radicals']}
    syllables = {}
    for bindings in catalog['readingAudio'].values():
        for reading, recording in bindings.items():
            if recording and catalog['audio'].get(recording, {}).get('recordingKind') == 'syllable':
                syllables.setdefault(reading, recording)
    review_path = INPUT / 'definition-review.json'
    review = json.loads(review_path.read_bytes()) if review_path.exists() else {'records': {}}
    extension_raw = (INPUT / 'word-extension.json').read_bytes()
    extension = json.loads(extension_raw)
    for item in extension['records']:
        value = evidence['records'][item['sourceGlyph']]['unihan']['kDefinition']['value']
        require(item['sourceText'] == value and item['entry']['simplified'] in value, 'Changed contextual word evidence')
        require(not item['entry']['pinyinDisplay'] and not item['entry']['tokens'], 'Unrecorded Mandarin reading must stay empty')
        additional = item['entry']['studyMetadata']['meaningSource'].get('additional_source_text')
        if additional:
            require(additional == evidence['records']['蟝']['unihan']['kDefinition']['rawLine'], 'Changed conflicting contextual evidence')
    rows, records, audio = [], {}, dict(catalog['readingAudio'])
    for glyph in chosen:
        item = evidence['records'][glyph]
        lexical = {**item, 'wiktionary': []}
        for entry in item['wiktionary']:
            row = json.loads(entry['rawLine'])
            lexical['wiktionary'].append({'mandarinPinyin': [sound for sound in row.get('sounds', [])
                if 'Mandarin' in sound.get('tags', []) and 'Pinyin' in sound.get('tags', [])], 'senses': row.get('senses', [])})
        supplement = review['records'].get(glyph)
        if supplement:
            require(supplement['sourcePath'] == f'definitions/{ord(glyph):x}.html.gz'
                    and supplement['sourceText'].startswith(glyph + ' 基本解释'), 'Substituted dictionary headword')
            raw = gzip.decompress((INPUT / supplement['sourcePath']).read_bytes())
            page = pages.PageText()
            page.feed(raw.decode('utf-8'))
            require(sha(raw) == supplement['sourceSha256'] and supplement['sourceText'] in ' '.join(page.parts), 'Changed definition evidence')
            require(supplement['glyph'] == glyph and supplement['reviewStatus'] == 'unreviewed-ai-translation', 'Changed definition identity/status')
        row, record, readings, unsupported = source.compile_record(glyph, lexical, variants, headings, supplement)
        record['sourceEvidenceSha256'] = selection['sourcesSha256']
        record['sourceBatch'] = BATCH
        if supplement:
            record['definitionSource'] = 'source-bound-dictionary-draft' if not item['unihan'].get('kDefinition') else record['definitionSource']
            record['source'] += ' Han Dian exact Chinese dictionary entry; English translation is an unreviewed AI draft.'
            if supplement.get('unpartitionedEnglish'):
                record['readings'] = {}
        if not row[2]:
            record['definitionSource'] = None
            record['note'] += ' No independent English definition is recorded in the supplied exact-character sources.'
        if unsupported:
            record['unsupportedReadings'] = unsupported
        rows.append(row)
        records[glyph] = record
        previous = audio.get(glyph, {})
        audio[glyph] = {**previous, **{r: previous.get(r, syllables.get(r)) for r in readings}}
    if len(current) == base_count:
        position = char_raw.rfind(b']')
        generated = char_raw[:position] + b',' + compact(rows)[1:-1] + char_raw[position:]
    else:
        require(current[base_count:base_count + len(rows)] == rows, 'Imported character tuple changed')
        generated = char_raw
        for later in current[base_count + len(rows):]:
            require(catalog['characterAdditions']['records'].get(later[0], {}).get('recordedRow') == later, 'Unbound later addition')
    additions = catalog['characterAdditions']
    updated = {**additions, 'records': {**additions['records'], **records},
        'batches': {**additions.get('batches', {}), BATCH: {'selectionSha256Utf8Lf': text_hash(selection_raw),
            'sourcesSha256': selection['sourcesSha256'], 'glyphs': chosen,
            'wordExtensionSha256Utf8Lf': text_hash(extension_raw),
            'definitionReviewSha256Utf8Lf': text_hash(review_path.read_bytes()) if review_path.exists() else None}}}
    metadata = catalog_raw
    for key, value in [('characterAdditions', updated), ('readingAudio', audio)]:
        original = compact(catalog[key])
        require(metadata.count(original) == 1, f'Cannot safely replace {key}')
        metadata = metadata.replace(original, compact(value), 1)
    coverage = word_glyphs(plan)
    coverage.update(g for item in extension['records'] for g in item['entry']['simplified'] if HAN.fullmatch(g))
    known = {r[0] for r in current[:base_count] + rows}
    for kind in ['components', 'radicals', 'strokes']:
        known.update(r[0] for r in json.loads((ROOT / f'public/data/{kind}.json').read_bytes())[kind])
    require(coverage <= known, 'Uncovered expansion-word character')
    report = {'schemaVersion': 1, 'selected': len(chosen), 'baseCharacters': base_count,
        'totalRawCharacters': len(json.loads(generated)['characters']), 'remainingCharacterCardGaps': sorted(coverage - known),
        'englishDefinitions': sum(bool(r[2]) for r in rows), 'englishUnrecorded': [r[0] for r in rows if not r[2]],
        'sourceBoundEnglishDrafts': len(review['records']), 'exactSyllableBindings': sum(bool(v) for g in chosen for v in audio[g].values()),
        'contextWordReferences': [item['entry']['simplified'] for item in extension['records']],
        'scripts': dict(Counter(r[4] if len(r) > 4 else 'unclassified' for r in rows)),
        'records': [{'glyph': r[0], 'recordedRow': r, 'referencedBy': [e['id'] for e in plan['entries']
                    if r[0] in e['simplified'] or r[0] in (e.get('traditional') or '')]} for r in rows]}
    return {char_path: generated, catalog_path: metadata, ROOT / 'reports/word-reference-character-import.json': json_bytes(report)}, report


def apply_word_extension(check=False):
    """Keep the new character definitions' two Cantonese references navigable.

    No Mandarin word reading is attested. These source-context entries deliberately
    bypass the implied-reading display used by the original context-word batch.
    """
    data = read_vocabulary(ROOT / 'src/data/vocabulary')
    by_id = {entry['id']: entry for entry in data['entries']}
    changed = False
    for item in json.loads((INPUT / 'word-extension.json').read_bytes())['records']:
        entry = item['entry']
        old = by_id.get(entry['id'])
        if old is not None:
            require(all(old.get(k) == v for k, v in entry.items() if k not in ('audio', 'examples', 'updatedAt')),
                    'Changed contextual word tuple')
        else:
            require(not check, 'Missing contextual word reference: ' + entry['simplified'])
            require(not any(e['simplified'] == entry['simplified'] for e in data['entries']), 'Existing word identity must be reviewed')
            data['entries'].append(entry)
            changed = True
    if changed:
        write_vocabulary(data, ROOT / 'src/data/vocabulary')


def baseline_meaning_input(name):
    """Recover the frozen input only after validating this complete append-only batch.

    The word importer still checks its original exact-text fingerprint. Reversing
    only these explicitly owned additions admits no edits to an earlier meaning,
    recording, source tree, or unrelated catalogue field.
    """
    require(name in ('public/data/characters.json', 'public/data/catalog.json'), 'Unsupported baseline input')
    outputs, _ = build()
    path = ROOT / name
    raw = path.read_bytes()
    require(raw.replace(b'\r\n', b'\n') == outputs[path].replace(b'\r\n', b'\n'), 'Character batch is not fully applied')
    selection = json.loads((INPUT / 'selection.json').read_bytes())
    if name.endswith('characters.json'):
        rows = json.loads(raw)['characters'][selection['baseCharacterCount']:]
        require([r[0] for r in rows] == selection['glyphs'], 'Unexpected later character batch')
        suffix = b',' + compact(rows)[1:-1]
        require(raw.count(suffix) == 1, 'Cannot recover original Characters bytes')
        return raw.replace(suffix, b'', 1)
    catalog = json.loads(raw)
    additions = catalog['characterAdditions']
    baseline = {**additions, 'records': {g: r for g, r in additions['records'].items() if g not in selection['glyphs']},
        'batches': {key: value for key, value in additions['batches'].items() if key != BATCH}}
    audio = {g: r for g, r in catalog['readingAudio'].items() if g not in selection['glyphs']}
    audio.update(selection['priorReadingAudio'])
    for key, value in [('characterAdditions', baseline), ('readingAudio', audio)]:
        old = compact(catalog[key])
        require(raw.count(old) == 1, 'Cannot recover original catalogue bytes')
        raw = raw.replace(old, compact(value), 1)
    return raw


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--prepare', type=Path, metavar='UNIHAN_ZIP')
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.prepare:
        prepare(args.prepare)
    else:
        outputs, report = build()
        apply_word_extension(check=args.check)
        for path, content in outputs.items():
            if args.write:
                path.write_bytes(content)
            else:
                require(path.read_bytes().replace(b'\r\n', b'\n') == content.replace(b'\r\n', b'\n'), f'Stale output: {path}')
        print(json.dumps({k: v for k, v in report.items() if k != 'records'}, ensure_ascii=False))
