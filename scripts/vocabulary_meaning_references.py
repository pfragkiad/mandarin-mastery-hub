"""Import exact, source-attested word targets named in vocabulary/glyph meanings.

Source records stay separate from the references that led to them. No script,
pronunciation, HSK classification, audio or example is inferred from characters.
"""
import argparse
from collections import defaultdict
import copy
from datetime import datetime, timezone
from functools import lru_cache
import gzip
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import unicodedata
from urllib.parse import quote
import uuid

from vocabulary_store import read_vocabulary, write_vocabulary

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/vocabulary-references'
PLAN = INPUT / 'plan.json'
REPORT = ROOT / 'reports/vocabulary-meaning-references.json'
CEDICT = ROOT / 'importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz'
CEDICT_SHA = 'dbb9d79208dec5149c73834c10ec7cb21cf3cd96d7f8b2a7b53d701a3bdcece8'
WIKI_ROOT = ROOT / 'importer/data/idioms/sources'
HAN = r'[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U0003ffff]'
HAN_RUN = re.compile(HAN + '{2,}')
PAIR = re.compile('(' + HAN + r'+)(?:\s*([|/／])\s*(' + HAN + r'+))?(?:\s*\[([^\[\]\n]+)\])?')
MIXED_HEAD = '[' + HAN[1:-1] + r'A-Za-z0-9·]+'
MIXED_PAIR = re.compile('(' + MIXED_HEAD + r')(?:\|(' + MIXED_HEAD + r'))?\[([^\]\n]+)\]')
LINE = re.compile(r'^(\S+) (\S+) \[([^\]]+)\] /(.*)/$')
REFERENCE_ONLY = re.compile(r'^(?:see\s|(?:[A-Za-z]+\s+)*variant of\s|used in\s|also (?:written|pr\.)|CL:)', re.I)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def canonical(raw):
    """Only repository-owned UTF-8 text: CRLF -> LF, with all other bytes intact."""
    raw.decode('utf-8')
    return raw.replace(b'\r\n', b'\n')


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def compact_reading(value):
    """Compare supplied pinyin notation only; never normalize headwords or source text."""
    return re.sub(r"[\s'’\-]", '', unicodedata.normalize('NFC', value)).lower()


@lru_cache(maxsize=1)
def pinyin_converter():
    # Reuse the established source-notation converter, without executing its CLI.
    spec = importlib.util.spec_from_file_location('reference_cedict', ROOT / 'scripts/import-shared-spoken-words.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.numbered_pinyin


def numbered_pinyin(value):
    return pinyin_converter()(value)


def references(text):
    """Exact Han words/script pairs and explicitly attached source readings, in order."""
    result = []
    mixed = []
    for match in MIXED_PAIR.finditer(text):
        forms = list(dict.fromkeys(f for f in match.groups()[:2] if f))
        if any(re.search(HAN, f) and re.search('[A-Za-z0-9]', f) for f in forms):
            mixed.append({'forms': forms, 'reading': match[3], 'start': match.start(), 'end': match.end(), 'text': match[0]})
    for match in PAIR.finditer(text):
        if any(r['start'] <= match.start() < r['end'] for r in mixed):
            continue
        forms = [match[1]] + ([match[3]] if match[3] else [])
        if not any(len(form) > 1 for form in forms):
            continue
        result.append({'forms': list(dict.fromkeys(forms)), 'reading': match[4],
                       'start': match.start(), 'end': match.end(), 'text': match[0]})
    return sorted(result + mixed, key=lambda r: r['start'])


def meaning_texts(data, include_glyphs=True):
    """Only runtime meaning fields, not source citations, etymology or Chinese sentences."""
    result = []
    for entry in data['entries']:
        for index, text in enumerate(entry.get('meanings') or []):
            result.append({'owner': 'word:' + entry['id'], 'field': f'meanings/{index}', 'text': text})
    variants = json.loads((ROOT / 'src/data/vocabulary/variant-glosses.json').read_bytes())
    for row in variants['rows']:
        for index, variant in enumerate(row['variants']):
            for number, text in enumerate(variant['glosses']):
                result.append({'owner': 'variant:' + row['id'], 'field': f'variants/{index}/glosses/{number}', 'text': text})
    if include_glyphs:
        for section in ('characters', 'components', 'radicals', 'strokes'):
            for row in json.loads((ROOT / f'public/data/{section}.json').read_bytes())[section]:
                result.append({'owner': section + ':' + row[0], 'field': 'meaning', 'text': row[2]})
        catalog = json.loads((ROOT / 'public/data/catalog.json').read_bytes())
        for glyph, row in catalog['readingMeanings'].items():
            for reading, text in row.get('readings', {}).items():
                result.append({'owner': 'reading:' + glyph, 'field': reading, 'text': text})
        for glyph, row in catalog['definitionSupplements']['records'].items():
            if row.get('meaning'):
                result.append({'owner': 'supplement:' + glyph, 'field': 'meaning', 'text': row['meaning']})
            for reading, text in row.get('readings', {}).items():
                if isinstance(text, str):
                    result.append({'owner': 'supplement:' + glyph, 'field': reading, 'text': text})
    return result


def cedict():
    raw = CEDICT.read_bytes()
    require(sha(raw) == CEDICT_SHA, 'Changed exact-byte supplied CC-CEDICT archive')
    index = defaultdict(list)
    for line in gzip.decompress(raw).decode('utf-8').splitlines():
        match = LINE.fullmatch(line)
        if not match:
            continue
        row = {'traditional': match[1], 'simplified': match[2], 'numberedPinyin': match[3],
               'meanings': match[4].split('/'), 'sourceEntry': line}
        # A fraction's slash is lexical content, not a new numbered sense.
        row['meanings'] = re.split(r'(?<!\d)/|/(?!\d)', match[4])
        for form in dict.fromkeys((match[1], match[2])):
            index[form].append(row)
    return index


def dictionary_closure(texts, existing_forms, dictionary):
    """Discover source tuples to a fixed point; newly added meanings are scanned too."""
    forms = set(existing_forms)
    selected, absent, occurrences = {}, set(), []
    for depth in range(100):
        pending = []
        for owner in texts:
            for reference in references(owner['text']):
                occurrences.append({**owner, **reference, 'sourceText': owner['text'], 'depth': depth})
                for form in reference['forms']:
                    if len(form) < 2 or form in forms:
                        continue
                    hits = dictionary.get(form, [])
                    if reference['reading']:
                        # Whitespace inside a source u: tone token is retained in the
                        # citation; repair its notation only for the lookup comparison.
                        wanted = re.sub(r'\s*:\s*', ':', reference['reading'])
                        wanted = re.sub(r'([A-Za-z:]+)\s+([1-5])', r'\1\2', wanted)
                        hits = [r for r in hits if compact_reading(r['numberedPinyin']) == compact_reading(wanted)]
                    if not hits:
                        absent.add(form)
                        continue
                    for row in hits:
                        identity = (row['traditional'], row['simplified'], row['numberedPinyin'])
                        if identity not in selected:
                            selected[identity] = row
                            pending.append(row)
                        forms.update((row['traditional'], row['simplified']))
        if not pending:
            return list(selected.values()), absent - forms, occurrences
        texts = [{'owner': 'cedict:' + r['sourceEntry'], 'field': 'meanings', 'text': '; '.join(r['meanings'])}
                 for r in pending]
    raise ValueError('Reference expansion did not reach a fixed point')


def extract_wiktionary(wanted, output):
    """Freeze complete original JSONL lines from the authorized local archive only."""
    archive = json.loads((WIKI_ROOT / 'manifest.json').read_bytes())['files']['kaikki-Chinese.jsonl.gz']
    path = WIKI_ROOT / 'kaikki-Chinese.jsonl.gz'
    require(sha(path.read_bytes()) == archive['sha256'], 'Changed exact-byte local Wiktionary archive')
    wanted_bytes = {word.encode('utf-8') for word in wanted}
    selected, locators, found = [], [], set()
    keys = re.compile(rb'"(?:word|form)":\s*"([^"\\]*)"')
    with gzip.open(path, 'rb') as handle:
        for number, raw in enumerate(handle, 1):
            matches = {m[1] for m in keys.finditer(raw)} & wanted_bytes
            if not matches:
                continue
            row = json.loads(raw)
            if row.get('lang_code') != 'zh':
                continue
            selected.append(raw)
            locators.append(number)
            found.update(x.decode('utf-8') for x in matches)
    original = b''.join(selected)
    buffer = io.BytesIO()
    with gzip.GzipFile(fileobj=buffer, mode='wb', filename='', mtime=0) as zipped:
        zipped.write(original)
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        require(output.read_bytes() == buffer.getvalue(), 'Refusing to overwrite pinned Wiktionary evidence')
    else:
        output.write_bytes(buffer.getvalue())
    return {'path': output.relative_to(ROOT).as_posix(), 'sha256': sha(buffer.getvalue()),
            'decompressedSha256': sha(original), 'originalLineNumbers': locators,
            'archive': archive, 'records': len(selected), 'found': sorted(found)}


def word_forms(entries):
    result = defaultdict(list)
    for entry in entries:
        if entry.get('entryKind') == 'word':
            for form in dict.fromkeys((entry['simplified'], entry.get('traditional'))):
                if form:
                    result[form].append(entry)
    return result


def record_id(kind, identity):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, 'mandarin-mastery/meaning-reference/' + kind + '/' + identity))


def new_entry(kind, identity, headword, traditional, reading, meanings, evidence, prepared_at):
    source_id = sha(identity.encode('utf-8'))
    source = {'sourceName': kind, 'sourceVersion': 'meaning-reference-expansion-1', 'sourceId': source_id}
    return {'id': record_id(kind, identity), **source, 'simplified': headword, 'traditional': traditional,
            'pinyinDisplay': reading, 'tokens': [], 'meanings': meanings, 'entryKind': 'word',
            'hskLevel': None, 'hskVersion': None, 'hsk_index': None, 'hskSource': None,
            'categoryId': None, 'categoryIds': [], 'partOfSpeech': None, 'partOfSpeechSource': None,
            'tags': [], 'contentStatus': 'draft', 'audio': None, 'examples': [],
            'createdAt': prepared_at, 'updatedAt': prepared_at,
            'studyMetadata': {'source': source, 'sourceSha256': evidence.get('source_sha256', ''),
                'taxonomyVersion': 'unclassified', 'primaryTopicId': '', 'topicIds': [],
                'primaryPosId': '', 'posIds': [], 'posLabels': [], 'posNote': None,
                'verificationStatus': 'exact_source_reference_import', 'classificationStatus': 'unclassified',
                'meaningSource': evidence}}


def dictionary_meanings(row, dictionary):
    """Keep raw notes and supply only an explicitly scoped translation of their target."""
    raw = row['meanings']
    if not raw or not all(REFERENCE_ONLY.match(m) for m in raw):
        return raw
    leads = []
    for meaning in raw:
        for reference in references(meaning):
            for form in reversed(reference['forms']):
                hits = dictionary.get(form, [])
                if reference['reading']:
                    hits = [r for r in hits if compact_reading(r['numberedPinyin']) == compact_reading(reference['reading'])]
                if len(hits) == 1:
                    for gloss in hits[0]['meanings']:
                        if not REFERENCE_ONLY.match(gloss):
                            leads.append(f'(reference: {form}) {gloss}')
                    break
    if not leads:
        leads = ['Cited dictionary form; an independent English definition is not supplied in the recorded entry.']
    return list(dict.fromkeys(leads)) + raw


def wiki_meanings(row):
    meanings = []
    for sense in row.get('senses', []):
        if any(tag in sense.get('tags', []) for tag in ('no-gloss', 'translation-hub')):
            continue
        for gloss in sense.get('raw_glosses') or sense.get('glosses') or []:
            if gloss and gloss not in meanings:
                meanings.append(gloss)
    return meanings or ['Cited dictionary form; the supplied dictionary does not record an independent English definition.']


def wiki_reading(row):
    values = []
    for sound in row.get('sounds', []):
        tags = sound.get('tags', [])
        text = sound.get('zh_pron')
        if 'Mandarin' in tags and 'Pinyin' in tags and 'phonetic' not in tags and text and text not in values:
            values.append(text)
    return ' / '.join(values)


def source_inputs(include_glyphs):
    paths = ['src/data/vocabulary/variant-glosses.json']
    if include_glyphs:
        paths += [f'public/data/{name}.json' for name in ('characters', 'components', 'radicals', 'strokes', 'catalog')]
    return {path: {'sha256Utf8CrlfToLf': sha(canonical((ROOT / path).read_bytes()))} for path in paths}


def prepare(include_glyphs=True):
    require(not PLAN.exists(), 'Preserve the frozen reference plan; use a separately reviewed extension for later additions')
    data = read_vocabulary()
    baseline = data['entries']
    lookup = word_forms(baseline)
    dictionary = cedict()
    texts = meaning_texts(data, include_glyphs)
    rows, absent, occurrences = dictionary_closure(texts, lookup, dictionary)
    prepared_at = datetime.now(timezone.utc).isoformat()
    added, selected_source_lines = [], []
    for row in rows:
        evidence = {'name': 'CC-CEDICT (MDBG); Paul Denisowski and community contributors',
                    'url': 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict',
                    'license': 'CC BY-SA 4.0', 'license_url': 'https://creativecommons.org/licenses/by-sa/4.0/',
                    'source_path': CEDICT.relative_to(ROOT).as_posix(), 'source_sha256': CEDICT_SHA,
                    'source_entry': row['sourceEntry'], 'source_numbered_pinyin': row['numberedPinyin'],
                    'adaptation': 'Exact dictionary tuple. Reference-only glosses retain their notes with separately scoped English context.'}
        identity = json.dumps([row['traditional'], row['simplified'], row['numberedPinyin']], ensure_ascii=False)
        try:
            reading = numbered_pinyin(row['numberedPinyin'])
        except ValueError:
            reading = ''  # Keep original numbered notation in provenance; no guessed pronunciation.
        added.append(new_entry('CC-CEDICT reference', identity, row['simplified'], row['traditional'], reading,
                               dictionary_meanings(row, dictionary), evidence, prepared_at))
        selected_source_lines.append(row['sourceEntry'])
    lookup = word_forms(baseline + added)
    wiki_manifest = extract_wiktionary(absent, INPUT / 'wiktionary-targets.jsonl.gz')
    wiki_raw = gzip.decompress((ROOT / wiki_manifest['path']).read_bytes())
    for number, line in enumerate(wiki_raw.splitlines(keepends=True)):
        row = json.loads(line)
        form = row.get('word', '')
        if form not in absent or form in lookup:
            continue
        source_hash = sha(line)
        evidence = {'name': 'English Wiktionary contributors; Kaikki / Wiktextract (Tatu Ylonen)',
                    'url': 'https://en.wiktionary.org/wiki/' + quote(form) + '#Chinese',
                    'license': 'CC BY-SA 4.0', 'license_url': 'https://creativecommons.org/licenses/by-sa/4.0/',
                    'source_path': wiki_manifest['path'], 'source_sha256': wiki_manifest['sha256'],
                    'source_entry_sha256': source_hash,
                    'source_archive_line': wiki_manifest['originalLineNumbers'][number],
                    'adaptation': 'Exact Chinese headword and recorded English glosses. Only explicitly tagged Mandarin Pinyin is used; other pronunciations remain in the source row.'}
        entry = new_entry('Wiktionary reference', source_hash, form, None, wiki_reading(row), wiki_meanings(row), evidence, prepared_at)
        added.append(entry)
        lookup[form].append(entry)
    # Resolve every additional word introduced by these exact source glosses too.
    current_texts = meaning_texts({'entries': added}, include_glyphs=False)
    more, _, more_occurrences = dictionary_closure(current_texts, lookup, dictionary)
    occurrences += more_occurrences
    selected = set(selected_source_lines)
    for row in more:
        if row['sourceEntry'] in selected:
            continue
        evidence = {'name': 'CC-CEDICT (MDBG); Paul Denisowski and community contributors',
                    'url': 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict',
                    'license': 'CC BY-SA 4.0', 'license_url': 'https://creativecommons.org/licenses/by-sa/4.0/',
                    'source_path': CEDICT.relative_to(ROOT).as_posix(), 'source_sha256': CEDICT_SHA,
                    'source_entry': row['sourceEntry'], 'source_numbered_pinyin': row['numberedPinyin']}
        identity = json.dumps([row['traditional'], row['simplified'], row['numberedPinyin']], ensure_ascii=False)
        try:
            reading = numbered_pinyin(row['numberedPinyin'])
        except ValueError:
            reading = ''
        added.append(new_entry('CC-CEDICT reference', identity, row['simplified'], row['traditional'], reading,
                               dictionary_meanings(row, dictionary), evidence, prepared_at))
        selected.add(row['sourceEntry'])
    INPUT.mkdir(parents=True, exist_ok=True)
    plan = {'schemaVersion': 1, 'preparedAt': prepared_at, 'includeGlyphs': include_glyphs,
            'dictionary': {'path': CEDICT.relative_to(ROOT).as_posix(), 'sha256': CEDICT_SHA},
            'repositoryInputs': source_inputs(include_glyphs), 'wiktionary': wiki_manifest,
            'baselineIds': [e['id'] for e in baseline], 'entries': added}
    # The remaining exact expressions need a reviewed source-context decision, not
    # guessed word readings or meanings. Freeze the queue before any data mutation.
    final_lookup = word_forms(baseline + added)
    unresolved = []
    for owner in meaning_texts({'entries': baseline + added}, include_glyphs):
        for reference in references(owner['text']):
            for form in reference['forms']:
                if len(form) > 1 and form not in final_lookup:
                    unresolved.append({**owner, **reference, 'sourceText': owner['text'], 'form': form})
    (INPUT / 'pending-context-review.json').write_bytes(encoded(unresolved))
    PLAN.write_bytes(encoded(plan))
    print(f'Prepared {len(added)} sourced word records; {len({r["form"] for r in unresolved})} expressions need context review', flush=True)


def contextual_reading(reference, source_text):
    if reference.get('reading'):
        value = re.sub(r'\s*:\s*', ':', reference['reading'])
        value = re.sub(r'([A-Za-z:]+)\s+([1-5])', r'\1\2', value)
        try:
            return numbered_pinyin(value)
        except ValueError:
            return ''
    tail = source_text[reference['end']:]
    match = re.match(r"\s*\(([A-Za-züÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹ'’\s-]+)[,)]", tail)
    if match and re.search('[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹ]', match[1], re.I):
        return match[1]
    return ''


def context_meaning(form, references_for_form, practical_reviews):
    """Use quoted compound English or an explicitly scoped prior review, never its character reading."""
    for reference in references_for_form:
        tail = reference['sourceText'][reference['end']:]
        match = re.match(r'\s*(?:\([^“"\n]*?)?[“"]([^”"\n]+)[”"]', tail)
        if match:
            return '(source context) ' + match[1], 'quoted-compound-English'
        # A labelled scope belongs to the immediately preceding English unit,
        # not to unrelated earlier senses on a polyphonic character record.
        for scope in re.finditer(r'\(in ([^()]*)\)', reference['sourceText']):
            scoped_forms = {f for r in references(scope[1]) for f in r['forms']}
            scoped_forms.update(part.strip() for part in re.split(r'[/|／,;]| and ', scope[1]))
            if form in scoped_forms:
                lead = reference['sourceText'][:scope.start()].rsplit(';', 1)[-1].strip()
                if lead and not HAN_RUN.search(lead):
                    return '(source context) ' + lead, 'explicit-compound-scope'
        abbreviation = re.match(r'(.+?)\s*\(abbr\. for\s+', reference['sourceText'])
        if abbreviation and reference['start'] >= abbreviation.end():
            return '(source context) ' + abbreviation[1], 'explicit-expanded-abbreviation'
    for reference in references_for_form:
        glyph = reference['owner'].partition(':')[2]
        for review in practical_reviews:
            row = review['entries'].get(glyph)
            if not row:
                continue
            for reading, change in row.get('changes', {}).items():
                prefix = change['prefix']
                prefix_forms = {f for r in references(prefix) for f in r['forms']}
                original = row.get('recordedReadings', {}).get(reading, '')
                original_forms = {f for r in references(original) for f in r['forms']}
                linked_forms = set(reference['forms'])
                if (prefix_forms & linked_forms) or (not prefix_forms and original_forms and original_forms <= linked_forms):
                    # Preserve the prior review's qualification; a source-context lead
                    # does not promote a character-only gloss to a verified word sense.
                    return '(source context) ' + prefix, 'prior-scoped-compound-review'
    return 'Cited expression; the supplied evidence does not record an independent English definition.', 'definition-unrecorded'


def complete_review():
    """Finalize this initial, unpublished preparation with exact supplemental evidence."""
    plan = json.loads(PLAN.read_bytes())
    require(not plan.get('reviewComplete'), 'The initial reference plan is already frozen')
    current = read_vocabulary()
    require([e['id'] for e in current['entries']] == plan['baselineIds'], 'Vocabulary changed during preparation')
    entries = current['entries'] + plan['entries']
    lookup = word_forms(entries)
    texts = meaning_texts({'entries': entries}, plan['includeGlyphs'])
    pending = defaultdict(list)
    for owner in texts:
        for reference in references(owner['text']):
            for form in reference['forms']:
                if len(form) > 1 and form not in lookup:
                    pending[form].append({**reference, 'owner': owner['owner'], 'field': owner['field'], 'sourceText': owner['text']})
    # Reuse newer, already pinned compound responses captured for the earlier glyph
    # review. Full original rows and their exact wrapper/response hashes stay intact.
    supplemental = []
    practical = ROOT / 'importer/data/character-meanings/practical-glosses'
    for manifest_name in ('manifest.json', 'followup-manifest.json'):
        manifest_path = practical / manifest_name
        manifest = json.loads(manifest_path.read_bytes())
        for source in manifest['sources'].values():
            if source.get('format') != 'wiktextract-jsonl-gzip':
                continue
            path = ROOT / source['path']
            raw = path.read_bytes()
            require(sha(raw) == source['sha256'], 'Changed pinned supplemental Wiktionary response')
            original = gzip.decompress(raw)
            require(sha(original) == source['sourceBytesSha256'], 'Changed exact original Wiktionary response bytes')
            for line in original.splitlines(keepends=True):
                row = json.loads(line)
                form = row.get('word', '')
                if form not in pending or form in lookup:
                    continue
                evidence = {'name': source['name'], 'url': source.get('wiktionaryUrl', source['url']),
                    'license': source['license'], 'license_url': source['licenseUrl'],
                    'source_path': source['path'], 'source_sha256': source['sha256'],
                    'source_entry_sha256': sha(line), 'adaptation': 'Exact word from the independently pinned compound response; only explicitly recorded Mandarin Pinyin is used.'}
                entry = new_entry('Wiktionary reference', sha(line), form, None, wiki_reading(row), wiki_meanings(row), evidence, plan['preparedAt'])
                plan['entries'].append(entry)
                entries.append(entry)
                lookup[form].append(entry)
                supplemental.append(source)
    # Bind context-only decisions to exact, reviewed source strings. An incidental
    # list or quoted Chinese gloss is not made into a vocabulary word.
    exclusions = {'鼻目口舌耳': 'Enumeration of five separate sense organs, not a word reference.',
                  '鮮白皃': 'Quoted original Chinese definition (fresh/vivid white appearance), not a referenced headword.'}
    practical_reviews = [json.loads((practical / name).read_bytes()) for name in ('review.json', 'followup-review.json')]
    decisions = []
    for form, occurrences in pending.items():
        if form in lookup:
            continue
        if form in exclusions:
            decisions.append({'form': form, 'disposition': 'not-a-word-reference', 'reason': exclusions[form], 'occurrences': occurrences})
            continue
        # A CC-CEDICT pipe is an explicit recorded form pair. A spelling already
        # attested as a word supplies lexical data only through that exact pair.
        paired = next((r for r in occurrences if '|' in r['text'] and any(f in lookup for f in r['forms'])), None)
        if paired:
            target = next(lookup[f][0] for f in paired['forms'] if f in lookup)
            reading = contextual_reading(paired, paired['sourceText']) or target['pinyinDisplay']
            meanings = target['meanings']
            status = 'explicit-recorded-form-pair'
        else:
            reading = next((r for r in (contextual_reading(o, o['sourceText']) for o in occurrences) if r), '')
            meaning, status = context_meaning(form, occurrences, practical_reviews)
            meanings = [meaning]
        evidence = {'name': 'Recorded dictionary reference; source-context review',
            'license': 'Original source licences retained per exact occurrence; editorial context is an AI draft',
            'source_sha256': sha(encoded(occurrences)), 'reference_occurrences': occurrences,
            'definition_status': status,
            'adaptation': 'Cited word/expression record. Source-context English is qualified; an unattested independent definition or Mandarin reading is left explicitly unrecorded.'}
        entry = new_entry('Meaning reference context', form, form, None, reading, meanings, evidence, plan['preparedAt'])
        plan['entries'].append(entry)
        entries.append(entry)
        lookup[form].append(entry)
        decisions.append({'form': form, 'disposition': status, 'entryId': entry['id'], 'occurrences': occurrences})
    # A source gloss may itself introduce another exact referenced term. Repeat
    # the same dictionary closure, then require zero uncovered lexical references.
    dictionary = cedict()
    more, _, _ = dictionary_closure(meaning_texts({'entries': plan['entries']}, False), lookup, dictionary)
    selected = {e['studyMetadata']['meaningSource'].get('source_entry') for e in plan['entries']}
    for row in more:
        if row['sourceEntry'] in selected:
            continue
        evidence = {'name': 'CC-CEDICT (MDBG); Paul Denisowski and community contributors',
            'url': 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict', 'license': 'CC BY-SA 4.0',
            'license_url': 'https://creativecommons.org/licenses/by-sa/4.0/',
            'source_path': CEDICT.relative_to(ROOT).as_posix(), 'source_sha256': CEDICT_SHA,
            'source_entry': row['sourceEntry'], 'source_numbered_pinyin': row['numberedPinyin']}
        identity = json.dumps([row['traditional'], row['simplified'], row['numberedPinyin']], ensure_ascii=False)
        try:
            reading = numbered_pinyin(row['numberedPinyin'])
        except ValueError:
            reading = ''
        entry = new_entry('CC-CEDICT reference', identity, row['simplified'], row['traditional'], reading,
                          dictionary_meanings(row, dictionary), evidence, plan['preparedAt'])
        plan['entries'].append(entry)
        selected.add(row['sourceEntry'])
    plan['supplementalWiktionary'] = supplemental
    plan['contextReview'] = decisions
    plan['reviewComplete'] = True
    plan['reviewStatus'] = 'AI source-bound selection requested by owner; context-only records are not independently verified dictionary words'
    PLAN.write_bytes(encoded(plan))
    print(f'Completed initial review: {len(plan["entries"])} additions; {sum(d["disposition"] == "definition-unrecorded" for d in decisions)} independent definitions unrecorded', flush=True)


def load_plan(path=PLAN):
    plan = json.loads(Path(path).read_bytes())
    require(plan['schemaVersion'] == 1 and plan.get('reviewComplete'), 'Reference plan needs a completed source review')
    require(sha(CEDICT.read_bytes()) == plan['dictionary']['sha256'] == CEDICT_SHA, 'Changed exact-byte dictionary source')
    for name, fingerprint in plan['repositoryInputs'].items():
        raw = (ROOT / name).read_bytes()
        if sha(canonical(raw)) != fingerprint['sha256Utf8CrlfToLf'] and name in ('public/data/characters.json', 'public/data/catalog.json'):
            # The separately source-bound character-card follow-up adds records;
            # it must reconstruct the exact frozen input, never waive its hash.
            spec = importlib.util.spec_from_file_location('reference_character_followup', ROOT / 'scripts/import-word-reference-characters.py')
            followup = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(followup)
            raw = followup.baseline_meaning_input(name)
        require(sha(canonical(raw)) == fingerprint['sha256Utf8CrlfToLf'], 'Changed repository meaning input: ' + name)
    evidence = plan['wiktionary']
    raw = (ROOT / evidence['path']).read_bytes()
    require(sha(raw) == evidence['sha256'], 'Changed exact-byte Wiktionary subset')
    require(sha(gzip.decompress(raw)) == evidence['decompressedSha256'], 'Changed exact original Wiktionary JSONL bytes')
    source_lines = set(gzip.decompress(CEDICT.read_bytes()).decode('utf-8').splitlines())
    wiki_rows = {sha(line): json.loads(line) for line in gzip.decompress(raw).splitlines(keepends=True)}
    for source in plan['supplementalWiktionary']:
        raw = (ROOT / source['path']).read_bytes()
        require(sha(raw) == source['sha256'], 'Changed supplemental exact-byte evidence')
        require(sha(gzip.decompress(raw)) == source['sourceBytesSha256'], 'Changed supplemental original response')
        wiki_rows.update((sha(line), json.loads(line)) for line in gzip.decompress(raw).splitlines(keepends=True))
    require(len({e['id'] for e in plan['entries']}) == len(plan['entries']), 'Duplicate reference entry ID')
    current = read_vocabulary()
    current_ids = {e['id'] for e in current['entries']}
    current['entries'] += [e for e in plan['entries'] if e['id'] not in current_ids]
    contexts = {(r['owner'], r['field']): r['text'] for r in meaning_texts(current, plan['includeGlyphs'])}
    for entry in plan['entries']:
        source = entry['studyMetadata']['meaningSource']
        require(entry['entryKind'] == 'word' and entry['hskLevel'] is None and entry['audio'] is None, 'Reference import must not invent HSK/audio')
        if entry['sourceName'] == 'CC-CEDICT reference':
            line = source['source_entry']
            require(line in source_lines, 'Changed referenced dictionary tuple')
            match = LINE.fullmatch(line)
            require((entry['traditional'], entry['simplified'], source['source_numbered_pinyin']) == (match[1], match[2], match[3]), 'Substituted reference form/reading')
            try:
                reading = numbered_pinyin(match[3])
            except ValueError:
                reading = ''
            require(entry['pinyinDisplay'] == reading, 'Changed source-attested word reading')
        elif entry['sourceName'] == 'Wiktionary reference':
            row = wiki_rows.get(source['source_entry_sha256'])
            require(row is not None and row['word'] == entry['simplified'], 'Substituted exact Wiktionary headword')
            require(entry['pinyinDisplay'] == wiki_reading(row) and entry['meanings'] == wiki_meanings(row), 'Changed recorded Wiktionary meanings/readings')
        else:
            require(entry['sourceName'] == 'Meaning reference context', 'Unknown reference source kind')
            require(sha(encoded(source['reference_occurrences'])) == source['source_sha256'], 'Changed reviewed source context')
            for occurrence in source['reference_occurrences']:
                text = contexts.get((occurrence['owner'], occurrence['field']))
                require(text == occurrence['sourceText'], 'Changed exact meaning-reference context')
                require(text[occurrence['start']:occurrence['end']] == occurrence['text'], 'Changed exact reference span')
    return plan


FONT_START = '/* Meaning-reference fallback fonts: begin */'
FONT_END = '/* Meaning-reference fallback fonts: end */'


def font_assets(prepare=False, verify_cmaps=False):
    """Reuse pinned original fonts and the established renamed, exact-cmap subsetter."""
    spec = importlib.util.spec_from_file_location('reference_fonts', ROOT / 'scripts/import-wiktionary-character-fonts.py')
    builder = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(builder)
    path = INPUT / 'font-sources.json'
    output = ROOT / 'public/fonts/vocabulary-references'
    plan = load_plan()
    wanted = {ord(c) for e in plan['entries'] for form in (e['simplified'], e.get('traditional') or '') for c in form if re.fullmatch(HAN, c)}
    css_path = ROOT / 'src/styles.css'
    css_raw = css_path.read_bytes()
    css = css_raw.decode('utf-8').replace('\r\n', '\n')
    if prepare:
        require(not path.exists(), 'Preserve the frozen font selection')
        covered = set()
        for ranges in re.findall(r'unicode-range:\s*([^;]+);', css, re.I):
            for part in ranges.split(','):
                ends = part.strip()[2:].split('-')
                if '?' not in ends[0]:
                    covered.update(range(int(ends[0], 16), int(ends[-1], 16) + 1))
        remaining = wanted - covered
        manifest = {'schemaVersion': 1, 'planSha256Utf8CrlfToLf': sha(canonical(PLAN.read_bytes())),
                    'sources': builder.SOURCES, 'fontFamily': 'Tutor Rare Han', 'chunks': []}
        output.mkdir(parents=True, exist_ok=True)
        for source_index, (raw, cmap) in enumerate(builder.originals()):
            chosen = sorted(remaining & cmap)
            remaining -= set(chosen)
            for offset in range(0, len(chosen), 100):
                points = chosen[offset:offset + 100]
                index = len(manifest['chunks']) + 1
                data = builder.subset_font(raw, points, f'MeaningReference{index:02}')
                name = f'reference-{index:02}.woff2'
                (output / name).write_bytes(data)
                manifest['chunks'].append({'file': name, 'source': source_index, 'codepoints': points,
                                           'bytes': len(data), 'sha256': sha(data)})
        require(not remaining, 'No exact glyph in recorded font sources: ' + repr(sorted(remaining)))
        path.write_bytes(encoded(manifest))
    manifest = json.loads(path.read_bytes())
    require(manifest['planSha256Utf8CrlfToLf'] == sha(canonical(PLAN.read_bytes())), 'Changed word/font selection')
    require(manifest['sources'] == builder.SOURCES, 'Changed original font provenance')
    rules = [FONT_START]
    points = []
    for chunk in manifest['chunks']:
        raw = (output / chunk['file']).read_bytes()
        require(sha(raw) == chunk['sha256'] and len(raw) == chunk['bytes'], 'Changed exact font subset bytes')
        if verify_cmaps:
            from fontTools.ttLib import TTFont
            require(set(TTFont(io.BytesIO(raw)).getBestCmap()) == set(chunk['codepoints']), 'Changed exact font cmap')
        points += chunk['codepoints']
        ranges = ', '.join(f'U+{p:X}' for p in chunk['codepoints'])
        rules.append(f"@font-face {{ font-family: 'Tutor Rare Han'; src: url('/fonts/vocabulary-references/{chunk['file']}') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; unicode-range: {ranges}; }}")
    require(len(points) == len(set(points)) and set(points) <= wanted, 'Font selection changes source glyph identity')
    rules.append(FONT_END)
    block = '\n'.join(rules)
    if prepare:
        require(FONT_START not in css, 'Duplicate reference font block')
        newline = '\r\n' if b'\r\n' in css_raw else '\n'
        css_path.write_bytes((css.rstrip('\n') + '\n\n' + block + '\n').replace('\n', newline).encode('utf-8'))
    else:
        require(block in css, 'Missing recorded reference-font declarations')
    return manifest


def align_entries(entries):
    """Use recorded word pinyin only; missing/ambiguous readings retain empty tokens."""
    payload = [{'id': e['id'], 'text': e['simplified'], 'pinyin': e['pinyinDisplay'], 'reviewed': False}
               for e in entries if e['pinyinDisplay'] and ' / ' not in e['pinyinDisplay']]
    result = subprocess.run(['node', str(ROOT / 'scripts/align-tatoeba-word-examples.mjs'), '--allow-unpaired'],
        input=json.dumps(payload, ensure_ascii=False).encode(), capture_output=True, cwd=ROOT, check=False)
    require(result.returncode == 0, 'Recorded-word alignment failed: ' + result.stderr.decode('utf-8'))
    return json.loads(result.stdout)


def apply(data, plan, tokens=None):
    updated = copy.deepcopy(data)
    by_id = {e['id']: e for e in updated['entries']}
    tokens = align_entries(plan['entries']) if tokens is None else tokens
    for prepared in plan['entries']:
        expected = copy.deepcopy(prepared)
        expected['tokens'] = tokens.get(expected['id'], [])
        old = by_id.get(expected['id'])
        if old is not None:
            require(all(old.get(k) == v for k, v in expected.items() if k not in ('examples', 'audio', 'updatedAt')),
                    'Changed imported reference word; refusing to overwrite: ' + expected['id'])
        else:
            updated['entries'].append(expected)
            by_id[expected['id']] = expected
    return updated


def audit(data, plan):
    lookup = word_forms(data['entries'])
    exclusions = {d['form']: d for d in plan['contextReview'] if d['disposition'] == 'not-a-word-reference'}
    hits, missing, excluded = [], [], []
    texts = meaning_texts(data, plan['includeGlyphs'])
    for owner in texts:
        for reference in references(owner['text']):
            for form in reference['forms']:
                if len(form) < 2:
                    continue
                row = {**reference, 'form': form, 'owner': owner['owner'], 'field': owner['field'], 'sourceText': owner['text']}
                if form in lookup:
                    row['entryIds'] = [e['id'] for e in lookup[form]]
                    if reference.get('reading'):
                        wanted = contextual_reading(reference, owner['text'])
                        if wanted:
                            row['readingEntryIds'] = [e['id'] for e in lookup[form]
                                if any(compact_reading(p) == compact_reading(wanted) for p in e['pinyinDisplay'].split('/'))]
                            require(row['readingEntryIds'], 'Uncovered source-attested word reading: ' + form + ' [' + reference['reading'] + ']')
                    hits.append(row)
                elif form in exclusions:
                    decision = exclusions[form]
                    require(any(o['owner'] == owner['owner'] and o['field'] == owner['field']
                                and o['sourceText'] == owner['text'] for o in decision['occurrences']), 'Changed non-reference context')
                    excluded.append({**row, 'reason': decision['reason']})
                else:
                    missing.append(row)
    require(not missing, 'Uncovered multi-character meaning references: ' + ', '.join(dict.fromkeys(r['form'] for r in missing)))
    return {'schemaVersion': 1, 'planSha256Utf8CrlfToLf': sha(canonical(PLAN.read_bytes())),
            'scope': 'All Vocabulary meanings, rendered variant glosses, Characters/Components/Radicals/Strokes meanings, per-reading meanings and definition supplements; recursively includes imported targets.',
            'wordRecords': sum(e.get('entryKind') == 'word' for e in data['entries']), 'addedWordRecords': len(plan['entries']),
            'resolvedOccurrences': len(hits), 'resolvedWrittenForms': len({r['form'] for r in hits}), 'missingReferences': [],
            'unrecordedMandarinReadings': [e['id'] for e in plan['entries'] if not e['pinyinDisplay']],
            'unrecordedIndependentDefinitions': [e['id'] for e in plan['entries'] if e['studyMetadata']['meaningSource'].get('definition_status') == 'definition-unrecorded'],
            'excludedNonReferences': excluded, 'references': hits}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--inventory', action='store_true')
    parser.add_argument('--prepare', action='store_true')
    parser.add_argument('--complete-review', action='store_true')
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--prepare-fonts', action='store_true')
    parser.add_argument('--check-fonts', action='store_true')
    parser.add_argument('--verify-cmaps', action='store_true')
    parser.add_argument('--fonttools', type=Path)
    args = parser.parse_args()
    if args.fonttools:
        sys.path.insert(0, str(args.fonttools))
    if args.prepare_fonts or args.check_fonts:
        fonts = font_assets(args.prepare_fonts, args.verify_cmaps)
        print(f'Verified {len(fonts["chunks"])} exact font subsets for {sum(len(c["codepoints"]) for c in fonts["chunks"])} word glyphs')
        return
    if args.prepare:
        prepare()
        return
    if args.complete_review:
        complete_review()
        return
    if args.write or args.check:
        plan = load_plan()
        current = read_vocabulary()
        updated = apply(current, plan)
        report = encoded(audit(updated, plan))
        if args.write:
            write_vocabulary(updated)
            REPORT.write_bytes(report)
        else:
            require(current == updated, 'Reference words have not been applied to the library')
            require(REPORT.exists() and canonical(REPORT.read_bytes()) == report, 'Stale reference coverage report')
        print(f'{"Imported" if args.write else "Verified"} {len(plan["entries"])} reference word records; zero uncovered references', flush=True)
        return
    if args.inventory:
        data = read_vocabulary()
        forms = {f for e in data['entries'] if e.get('entryKind') == 'word'
                 for f in (e['simplified'], e.get('traditional')) if f}
        rows, absent, occurrences = dictionary_closure(meaning_texts(data), forms, cedict())
        out = INPUT / 'wiktionary-targets.jsonl.gz'
        manifest = extract_wiktionary(absent, out)
        (INPUT / 'wiktionary-targets-manifest.json').write_bytes(encoded(manifest))
        print(json.dumps({'dictionaryTuples': len(rows), 'occurrences': len(occurrences),
                          'neededOtherSources': len(absent), 'wiktionaryRecords': manifest['records'],
                          'notFound': sorted(absent - set(manifest['found']))}, ensure_ascii=False), flush=True)


if __name__ == '__main__':
    main()
