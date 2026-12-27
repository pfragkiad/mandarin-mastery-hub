"""Compile reviewed English leads for character usage and reference notes.

Original usage wording and complete reading maps remain intact. Compound glosses
are explicitly scoped to that compound; they do not establish free-standing senses.
Called by import-missing-character-definitions.py after its original supplements.
"""
import gzip
import hashlib
import json
import re
import unicodedata
from html.parser import HTMLParser

FOLDER = 'importer/data/character-meanings/practical-glosses'
USAGE_LEAD = re.compile(r'^(?:only |chiefly |usually |mainly )?used (?:in|as|for|to|with)\b', re.I)


class PageText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts, self.ignored = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style'):
            self.ignored += 1

    def handle_endtag(self, tag):
        if tag in ('script', 'style'):
            self.ignored -= 1

    def handle_data(self, data):
        if not self.ignored and data.strip():
            self.parts.append(data.strip())


def fingerprint(raw):
    return hashlib.sha256(raw.decode('utf8').replace('\r\n', '\n').encode()).hexdigest()


def numbered(reading):
    tone, base = '5', ''
    for char in unicodedata.normalize('NFD', reading.lower()):
        if char in '\u0304\u0301\u030c\u0300':
            tone = str('\u0304\u0301\u030c\u0300'.index(char) + 1)
        elif char == '\u0308':
            base = base[:-1] + 'u:'
        else:
            base += char
    return base + tone


def original_meanings(catalog, row, base_supplements):
    glyph = row[0]
    reviewed = catalog.get('readingMeanings', {}).get(glyph)
    if reviewed and reviewed['combined'] == row[2]:
        return reviewed['readings']
    supplement = base_supplements.get(glyph)
    if supplement:
        return supplement.get('readings') or {row[1]: supplement['meaning']}
    addition = catalog.get('characterAdditions', {}).get('records', {}).get(glyph)
    if addition and addition['recordedRow'] == row and addition['readings']:
        return addition['readings']
    return {row[1]: row[2]}


def build(root, catalog, rows, base_supplements):
    folder = root / FOLDER
    review_raw = (folder / 'review.json').read_bytes()
    review = json.loads(review_raw)
    manifest_raw = (folder / 'manifest.json').read_bytes()
    manifest = json.loads(manifest_raw)
    if review['schemaVersion'] != 1 or fingerprint(manifest_raw) != review['manifestSha256']:
        raise ValueError('Practical gloss source manifest changed')
    hashes = {'practicalReviewSha256': fingerprint(review_raw)}
    entries = json.loads(json.dumps(review['entries']))
    for item in entries.values():
        item['date'] = review['date']
    source_metadata = dict(manifest['sources'])
    # The follow-up is independently bound, so the first review and its original
    # source snapshots remain unchanged. Overlapping glyphs may add other readings
    # but must agree on every original meaning and cannot replace a reviewed lead.
    followup_path = folder / 'followup-review.json'
    if followup_path.exists():
        followup_raw = followup_path.read_bytes()
        followup = json.loads(followup_raw)
        followup_manifest_raw = (folder / 'followup-manifest.json').read_bytes()
        followup_manifest = json.loads(followup_manifest_raw)
        if followup['schemaVersion'] != 1 or fingerprint(followup_manifest_raw) != followup['manifestSha256'] or fingerprint(review_raw) != followup['baseReviewSha256']:
            raise ValueError('Practical follow-up source/review binding changed')
        hashes['practicalFollowupReviewSha256'] = fingerprint(followup_raw)
        for key, source in followup_manifest['sources'].items():
            if key in source_metadata:
                raise ValueError('Practical follow-up source ID collision: ' + key)
            source_metadata[key] = source
        for glyph, item in followup['entries'].items():
            previous = entries.get(glyph)
            if previous:
                if previous['recordedRow'] != item['recordedRow'] or previous['recordedReadings'] != item['recordedReadings'] or previous['changes'].keys() & item['changes'].keys():
                    raise ValueError('Practical follow-up conflicts with the original review: ' + glyph)
                previous['changes'].update(item['changes'])
                previous['note'] += ' Follow-up: ' + item['note']
                previous['date'] = followup['date']
            else:
                entries[glyph] = {**item, 'date': followup['date']}
    sources = {}
    for key, source in source_metadata.items():
        raw = (root / source['path']).read_bytes()
        if hashlib.sha256(raw).hexdigest() != source['sha256']:
            raise ValueError('Practical gloss evidence bytes changed: ' + key)
        original = gzip.decompress(raw) if source['path'].endswith('.gz') else raw
        if source.get('sourceBytesSha256') and hashlib.sha256(original).hexdigest() != source['sourceBytesSha256']:
            raise ValueError('Practical gloss original source bytes changed: ' + key)
        sources[key] = original.decode('utf8')
        if source.get('format') == 'excerpt-json':
            sources[key] = json.loads(sources[key])['text']
        elif source.get('format') == 'html-gzip':
            page = PageText()
            page.feed(sources[key])
            sources[key] = ' '.join(' '.join(page.parts).split())
    records, report = {}, []
    inventory = []
    for row in rows.values():
        for reading, meaning in original_meanings(catalog, row, base_supplements).items():
            if USAGE_LEAD.match(meaning.strip()):
                changed = reading in review['entries'].get(row[0], {}).get('changes', {})
                inventory.append({'glyph': row[0], 'reading': reading, 'meaning': meaning,
                    'outcome': 'practical-lead-added' if changed else 'existing-meaning-or-functional-use-retained'})
                if meaning.lower().startswith('only used in') and not changed:
                    raise ValueError('Unresolved only-used-in sense: ' + row[0])
    if inventory != review['inventory']:
        raise ValueError('Practical gloss usage inventory changed; review its exact scope')
    for glyph, item in entries.items():
        row = rows.get(glyph)
        if row != item['recordedRow']:
            raise ValueError('Practical gloss exact source tuple changed: ' + glyph)
        before = original_meanings(catalog, row, base_supplements)
        if before != item['recordedReadings'] or list(before) != list(item['recordedReadings']):
            raise ValueError('Practical gloss original reading meanings changed: ' + glyph)
        after = dict(before)
        for reading, change in item['changes'].items():
            if reading not in before or not change['prefix'].strip() or change['meaning'] != change['prefix'] + '; ' + before[reading]:
                raise ValueError('Practical gloss must prepend and preserve original usage: ' + glyph)
            if not change['evidence'] or any(not e['excerpt'].strip() for e in change['evidence']):
                raise ValueError('Practical gloss requires nonempty exact evidence: ' + glyph)
            if re.match(r'^(?:\([^)]*\)\s*)*(?:only used |used |see |synonym of |(?:erhua |alternative |archaic )?variant of )', change['prefix'], re.I):
                raise ValueError('Practical gloss still leads with a usage/reference note: ' + glyph)
            for evidence in change['evidence']:
                text = before[reading] if evidence['sourceId'] == 'original-meaning' else sources[evidence['sourceId']]
                if evidence['excerpt'] not in text:
                    raise ValueError('Unsupported practical gloss excerpt: ' + glyph)
            if change.get('cedict'):
                proof = change['cedict']
                match = re.fullmatch(r'(\S+) (\S+) \[([^]]+)\] /(.*)/', proof['rawLine'])
                if not match or proof['term'] not in match.group(1, 2) or proof['term'] not in before[reading]:
                    raise ValueError('Changed compound identity: ' + glyph)
                index = proof['occurrenceIndex']
                syllables = match[3].lower().split()
                if len(syllables) != len(proof['term']) or proof['term'][index] != glyph or syllables[index] != numbered(reading):
                    raise ValueError('Compound does not attest this exact character reading: ' + glyph)
            if change.get('recordedCompound'):
                proof = change['recordedCompound']
                match = re.fullmatch(r'(\S+) (\S+) \[([^]]+)\] /(.*)/', proof['rawLine'])
                index = proof['occurrenceIndex']
                if not match or proof['term'] not in match.group(1, 2) or proof['term'] not in before[reading] or proof['term'][index] != glyph or not before[reading].startswith(proof['qualifier']) or proof['qualifier'] not in ('(Taiwan reading)', '(Guoyu reading)', '(alternative reading)', '(Guoyu/basic-entry reading)'):
                    raise ValueError('Recorded regional compound context changed: ' + glyph)
                if proof['rawLine'] not in sources['cedict'] or len(match[3].split()) != len(proof['term']) or 'reading' not in change['prefix']:
                    raise ValueError('Regional compound requires its recorded qualifier and source: ' + glyph)
            if change.get('linkedVariant'):
                proof = change['linkedVariant']
                match = re.fullmatch(r'(\S+) (\S+) \[([^]]+)\] /(.*)/', proof['rawLine'])
                relationship = re.search(r'(?:variant of|form of|same as)\s+([^;()]+)', before[reading], re.I)
                if not match or not relationship or proof['target'] not in relationship[1] or proof['target'] not in match.group(1, 2) or match[3].lower() != numbered(reading) or proof['rawLine'] not in sources['cedict']:
                    raise ValueError('Explicit same-reading variant evidence changed: ' + glyph)
            if change.get('wiktionary'):
                proof = change['wiktionary']
                entry = json.loads(sources[proof['sourceId']].splitlines()[proof['entryIndex']])
                compact = lambda value: unicodedata.normalize('NFC', re.sub(r"[ '\-’]", '', value.lower().split(' (')[0]))
                index = proof['occurrenceIndex']
                if entry.get('word') != proof['term'] or entry.get('lang_code') != 'zh' or proof['term'] not in before[reading]:
                    raise ValueError('Changed Wiktionary compound identity: ' + glyph)
                if not any({'Mandarin', 'Pinyin'}.issubset(sound.get('tags', [])) and sound.get('zh_pron') == proof['pinyin'] for sound in entry.get('sounds', [])):
                    raise ValueError('Changed Wiktionary compound pronunciation: ' + glyph)
                if len(proof['syllables']) != len(proof['term']) or ''.join(proof['syllables']) != compact(proof['pinyin']) or proof['term'][index] != glyph or proof['syllables'][index] != reading:
                    raise ValueError('Wiktionary compound does not attest this recorded character reading: ' + glyph)
            after[reading] = change['meaning']
            report.append((glyph, reading, change['prefix'], before[reading]))
        primary = next(iter(after))
        sources_used = list(dict.fromkeys(e['sourceId'] for change in item['changes'].values() for e in change['evidence'] if e['sourceId'] != 'original-meaning'))
        primary_source = source_metadata[sources_used[-1]] if sources_used else None
        record = {'recordedRow': row, 'recordedReadings': before, 'practicalUsageLead': True,
            'meaning': after[primary], 'source': (primary_source['name'] if primary_source else 'Original recorded lexical source') + '; practical English lead, original usage retained. AI-assisted dictionary adaptation.',
            'sourceUrl': primary_source.get('pageUrl', primary_source['url']) if primary_source else
                (catalog.get('readingMeanings', {}).get(glyph, {}).get('sourceUrl') or 'https://en.wiktionary.org/wiki/' + glyph + '#Chinese'),
            'note': item['note'], 'date': item['date']}
        # A combined unpartitioned polyphone remains combined; no reading split is
        # inferred from a character-wide translation or a compound's sound.
        if all('/' not in reading for reading in before):
            record['readings'] = after
        records[glyph] = record
    return records, hashes, report
