"""Compile exact-text editorial sense decisions without changing dictionary glosses.

Each decision partitions recorded gloss units, not words guessed from synonyms.
Unreviewed records stay in the coverage inventory and never acquire an approval.
Original text and offsets retain punctuation, qualifiers and source order even
when the learner-facing sense order changes. Runtime data is loaded lazily.
"""
import argparse
from collections import Counter
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import sys
import unicodedata

sys.dont_write_bytecode = True

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/character-readings/senses'
RUNTIME = 'public/data/translation-senses.json'
# Compact, catalogue-loaded first-sense handoff for every card. The complete review
# stays lazy; this file retains only exact source text and rendered sense boundaries.
LEADS = 'public/data/translation-sense-leads.json'
AUDIT = 'reports/catalogue-translation-sense-review.json'
RANK = {'lexical': 0, 'domain': 1, 'grammar': 2, 'historical': 3, 'name': 4, 'reference': 5}
LABELS = {'literary', 'colloquial', 'coll.', 'formal', 'slang', 'archaic', 'dialect',
          'humorous', 'derogatory', 'bound form', 'joining two nouns', 'used after a verb',
          'onomatopoeia', 'onom.', 'modal particle', 'math.', 'sports', 'music',
          'medicine', 'chemistry', 'botany', 'Buddhism', 'linguistics', 'Taiwan reading',
          'pronoun', 'specifier', 'prefix', 'suffix', 'after a verb', 'directional complement',
          'noun suffix', 'particle used for emphasis', 'interjection', 'interj.', 'old',
          'arch.', 'historical', 'anatomy', 'military', 'loanword', 'fig.', 'Cantonese',
          'Sichuan dialect', 'Wu dialect', 'used in bird names', 'Tw', 'interjection expressing surprise',
          'Cant.', 'Chinese chess', 'Internet', 'Internet slang', 'TCM', 'after a numeral',
          'before an adjective', 'classical', 'classifier', 'computing', 'dialectal sentence particle',
          'discourse particle', 'drawing attention to', 'fandom slang', 'gaming', 'historical Guoyu sense',
          'historical dictionary sense', 'historical/component use', 'in classical novels',
          'in fixed expressions', 'in giving distances', 'indicating a source', 'indicating agreement',
          'indicating any indirect relation', 'intensifier', 'intensifier in a comparison',
          'interjection expressing disapproval, commiseration etc',
          'interjection expressing surprise, sorrow, regret, disappointment etc',
          'interjection showing disapproval', 'legal', 'metalwork', 'metonym',
          'negative prefix for verbs', 'old barbarian dialects', 'pastry', 'physics', 'polite',
          'printing', 'scoffing or dismissive interjection', 'sentence-final particle',
          'used in comparison', 'used in the passive voice', 'verb complement',
          'when used before a noun of location', 'Taiwan MOE dialectal use',
          'Han Dian historical entry', 'literary, Taiwan reading'}
LABEL_NAMES = {'coll.': 'colloquial', 'onom.': 'onomatopoeia', 'old': 'archaic',
               'arch.': 'archaic', 'interj.': 'interjection', 'fig.': 'figurative', 'Tw': 'Taiwan', 'Cant.': 'Cantonese'}
PINYIN_SPEC = importlib.util.spec_from_file_location('sense_pinyin', Path(__file__).with_name('prepare-catalogue-reading-expansion.py'))
PINYIN = importlib.util.module_from_spec(PINYIN_SPEC)
PINYIN_SPEC.loader.exec_module(PINYIN)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def reading_prefix(text):
    """Recognise explicit phonetic/source-reading tags, never any use of 'reading'."""
    match = re.match(r'^\(([^()]*)\)\s*', text)
    if not match:
        return None
    value = match[1]
    source_or_scope = re.match(r'^(?:Taiwan|Guoyu|alternative|common|colloquial|historical|older|recorded|retained Unihan dictionary|Han Dian|Chinese Text Project|Wiktionary|mainland|dialectal)\b', value, re.I)
    explicit = source_or_scope and re.search(r'\breading\b|variant entry', value)
    return match if explicit or re.fullmatch(r'(?:often|usually|sometimes|commonly) pronounced|commonly pr\.', value, re.I) else None


def gloss_units(text, additional_boundaries=()):
    """Record exact trimmed spans; delimiters remain recoverable from the source."""
    stack, spans, start, used = [], [], 0, set()
    additional_boundaries = set(additional_boundaries)
    require(all(type(index) is int and 0 <= index < len(text) and text[index] in ',/' for index in additional_boundaries), 'Additional boundaries require exact recorded punctuation')
    for index, char in enumerate(text):
        if char in '(（':
            stack.append(char)
        elif char in ')）':
            if not stack or stack.pop() != ( '(' if char == ')' else '（'):
                return [{'text': text, 'start': 0, 'end': len(text)}]
        elif (char == ';' or index in additional_boundaries) and not stack:
            spans.append((start, index))
            start = index + 1
            if index in additional_boundaries:
                used.add(index)
    if stack:
        return [{'text': text, 'start': 0, 'end': len(text)}]
    require(used == additional_boundaries, 'A contextual parenthesis cannot be split as a separate gloss')
    spans.append((start, len(text)))
    units = []
    for start, end in spans:
        while start < end and text[start].isspace():
            start += 1
        while end > start and text[end - 1].isspace():
            end -= 1
        require(start < end, 'Empty source gloss requires explicit source review')
        units.append({'text': text[start:end], 'start': start, 'end': end})
    return units


def sense_kind(text):
    # A recorded register tag never hides the special kind of the following text.
    tag_kind = None
    while True:
        label = re.match(r'^\(([^()]*)\)\s*', text)
        if not label or not (label[1] in LABELS or reading_prefix(text)):
            break
        if label[1] in ('interjection', 'interj.') or 'interjection' in label[1]:
            tag_kind = 'interjection'
        elif label[1] in ('onom.', 'onomatopoeia'):
            tag_kind = 'onomatopoeia'
        elif 'particle' in label[1]:
            tag_kind = 'particle'
        elif label[1] == 'classifier':
            tag_kind = 'classifier'
        elif label[1] == 'negative prefix for verbs':
            tag_kind = 'prefix'
        text = text[label.end():]
    if re.match(r'^surname\b', text, re.I):
        return 'surname'
    if re.match(r'^(?:[a-z]+\s+)*variant (?:form )?of\b', text, re.I):
        return 'variant'
    if re.match(r'^(?:see\b|also written\b)', text, re.I):
        return 'cross-reference'
    if re.match(r'^abbr\. for\b', text, re.I):
        return 'abbreviation'
    if re.match(r'^classifier\b', text, re.I):
        return 'classifier'
    if re.match(r'^(?:noun )?suffix\b', text, re.I):
        return 'suffix'
    if re.match(r'^prefix\b', text, re.I):
        return 'prefix'
    if re.match(r'^interjection\b', text, re.I):
        return 'interjection'
    return tag_kind or 'meaning'


def default_category(text, kind):
    while True:
        prefix = reading_prefix(text)
        if not prefix:
            break
        text = text[prefix.end():]
    if kind in ('variant', 'cross-reference'):
        return 'reference'
    if kind in ('surname', 'abbreviation'):
        return 'name'
    if re.match(r'^\((?:literary|classical|archaic|arch\.|historical|dialect|old|obsolete|Cantonese|Cant\.|Sichuan dialect|Wu dialect)', text, re.I):
        return 'historical'
    if kind in ('classifier', 'prefix', 'suffix', 'particle', 'interjection', 'onomatopoeia') or re.match(r'^\((?:bound form|joining two nouns|used after a verb|after a verb|onom\.|modal particle)', text, re.I):
        return 'grammar'
    if re.match(r'^\((?:math\.|sports|music|medicine|chemistry|botany|Buddhism|linguistics|TCM|physics|computing|metalwork|printing|Chinese chess|legal|gaming|Internet|fandom slang)', text):
        return 'domain'
    return 'lexical'


def extract_labels(text, region=None):
    """Only exact recognised tags move to metadata; contextual parentheses stay prose."""
    labels = []
    def label(match):
        value = match[1]
        # A standalone function description is the recorded gloss itself. It is
        # not a removable label that would leave an empty numbered sense.
        if match[0] == text.strip():
            return match[0]
        if value in ('Taiwan reading', 'Tw') and region == 'tw':
            return ''
        if value == 'literary, Taiwan reading' and region == 'tw':
            labels.append('literary')
            return ''
        if value not in LABELS or value == 'Taiwan reading':
            return match[0]
        labels.append(LABEL_NAMES.get(value, value))
        return ''
    rendered = re.sub(r'\(([^()]*)\)', label, text)
    return rendered.strip(), labels


def pronunciation_note(text, index):
    raw_text = text
    if re.fullmatch(r'\((?:[^()]|\([^()]*\))*\)', text):
        text = text[1:-1]
    readings = []
    for match in re.finditer(r'\[([A-Za-z:]+[1-5])\]', text):
        try:
            readings.append(PINYIN.accented_pinyin(match[1]))
        except ValueError:
            pass  # Exact raw notation stays recorded; never guess an unsupported syllable.
    return {'text': text, 'sourceText': raw_text, 'sourceUnit': index, 'readings': readings,
            'kind': 'non-mandarin-romanization' if 'Tai-lo' in text else 'pronunciation'}


def references(text, reading, kind=None):
    """Record explicit text references only; unknown/unsupported pinyin stays null."""
    han = r'[\u3400-\u9fff\U00020000-\U000323af]+'
    found = []
    for match in re.finditer(r'(' + han + r'(?: / ' + han + r')*)\s*(?:\(([^()]*)\)|\[([^]]*)\])', text):
        value = match[2] if match[2] is not None else match[3]
        pinyin = None
        if match[3] is not None:
            try:
                pinyin = PINYIN.accented_pinyin(value)
            except ValueError:
                pass
        elif value == reading or (re.fullmatch(r"[A-Za-z\u00c0-\u024f\u1e00-\u1eff\u0300-\u036f '\u2019-]+", value)
                                  and any(mark in unicodedata.normalize('NFD', value) for mark in '\u0304\u0301\u030c\u0300')):
            pinyin = value
        for glyph in match[1].split(' / '):
            item = {'char': glyph, 'pinyin': pinyin}
            if item not in found:
                found.append(item)
    if not found and (kind or sense_kind(text)) in ('variant', 'cross-reference', 'abbreviation'):
        target = re.search(han, text)
        if target:
            found.append({'char': target[0], 'pinyin': None})
    return found


def compile_reading(selection, units):
    """Validate complete, disjoint ownership before producing any display record."""
    text = selection['recordedMeaning']
    require(sha(text.encode('utf8')) == selection['meaningSha256'], 'Editorial meaning fingerprint changed')
    require(selection.get('region') in (None, 'tw'), 'Unknown reviewed reading region')
    if selection.get('region') == 'tw':
        require(text.startswith(('(Taiwan reading)', '(Guoyu/Taiwan reading)'))
                or (len(selection['groups']) == 1 and re.search(r'\([^()]*Taiwan reading\)$', text)),
                'A Taiwan dictionary or sense label does not establish a Taiwan-only reading')
    owned, senses, measure_words, catalogue_notes = [], [], [], []
    groups = selection['groups']
    for group_index, group in enumerate(groups):
        indexes = group['units']
        require(indexes and indexes == sorted(set(indexes)), 'Sense gloss order/identity changed')
        require(all(type(index) is int and 0 <= index < len(units) for index in indexes), 'Invalid source gloss index')
        owned.extend(indexes)
        glosses, labels, notes = [], [], []
        for index in indexes:
            value = units[index]['text']
            def inline_catalogue_note(match):
                catalogue_notes.append({'text': match[1], 'sourceUnit': index, 'inline': True})
                return ''
            value = re.sub(r'\((Kangxi radical\s+\d+)\)', inline_catalogue_note, value)
            def inline_measure_words(match):
                measure_words.append({'text': 'CL:' + match[1], 'sourceUnit': index, 'inline': True})
                return ''
            value = re.sub(r'\(CL:((?:[^()]|\([^()]*\))*)\)', inline_measure_words, value)
            # Source/reading qualifications are not English lexical meanings. Keep
            # their exact wording as notes rather than inventing a new sense.
            prefix = reading_prefix(value)
            if prefix:
                if not (prefix[1] == 'Taiwan reading' and selection.get('region') == 'tw'):
                    notes.append(pronunciation_note(prefix[1], index))
                value = value[prefix.end():]
            def inline_note(match):
                notes.append(pronunciation_note(match[1], index))
                return ''
            value = re.sub(r'\(([^()]*\b(?:pr\.|pronounced)\s*\[[^]]+\][^()]*)\)', inline_note, value)
            gloss, tags = extract_labels(value, selection.get('region'))
            require(gloss, 'A label alone is metadata, not an empty sense')
            glosses.append(gloss)
            labels.extend(tag for tag in tags if tag not in labels)
        original_first = units[indexes[0]]['text']
        for origin in group.get('labelsFrom', []):
            source_index, raw_label = origin['unit'], origin['label']
            require(type(source_index) is int and 0 <= source_index < len(units) and raw_label in LABELS
                    and f'({raw_label})' in units[source_index]['text'], 'Inherited qualifier requires its exact source label and unit')
            rendered_label = LABEL_NAMES.get(raw_label, raw_label)
            if rendered_label not in labels:
                labels.append(rendered_label)
        for origin in group.get('notesFrom', []):
            source_index = origin['unit']
            require(type(source_index) is int and 0 <= source_index < len(units), 'Inherited pronunciation context has no source unit')
            prefix = reading_prefix(units[source_index]['text'])
            require(prefix, 'Inherited pronunciation context requires an explicit source reading qualifier')
            notes.append({**pronunciation_note(prefix[1], source_index), 'inherited': True})
        kind = group.get('kind', sense_kind(original_first))
        require(kind in ('meaning', 'surname', 'abbreviation', 'variant', 'cross-reference', 'classifier', 'particle', 'prefix', 'suffix', 'interjection', 'onomatopoeia'), 'Unknown sense kind')
        category = group.get('category', default_category(original_first, kind))
        if group.get('labelsFrom') and 'category' not in group and kind == 'meaning':
            for origin in group['labelsFrom']:
                inherited_category = default_category(f"({origin['label']}) x", 'meaning')
                if inherited_category != 'lexical':
                    category = inherited_category
        require(category in RANK, 'Unknown ordering category')
        senses.append({'kind': kind, 'labels': labels, 'glosses': glosses,
                       'text': '; '.join(glosses), 'taiwan_pr': None,
                       'refs': [ref for index in indexes for ref in references(units[index]['text'], selection['pinyin'], kind)],
                       'notes': notes, 'sourceUnits': indexes, 'category': category,
                       'labelSources': group.get('labelsFrom', []),
                       'primary': group.get('primary', False), 'sourceGroup': group_index})
    reading_notes = []
    for metadata in selection.get('metadata', []):
        index = metadata['unit']
        require(type(index) is int and 0 <= index < len(units), 'Invalid metadata source index')
        owned.append(index)
        value = units[index]['text']
        if metadata['kind'] == 'measure_words':
            prefix = reading_prefix(value)
            require((value[prefix.end():] if prefix else value).startswith('CL:'), 'Measure words require an explicit CL: source line')
            measure_words.append({'text': value, 'sourceUnit': index})
        elif metadata['kind'] == 'catalogue':
            prefix = reading_prefix(value)
            identifier = value[prefix.end():] if prefix else value
            require(re.fullmatch(r'Kang\s*xi radical\s+\d+', identifier, re.I)
                    or re.fullmatch(r'(?:"bird" )?radical in Chinese characters \(Kangxi radical\s+\d+\)', identifier), 'Catalogue metadata requires an exact recorded identifier')
            catalogue_notes.append({'text': value, 'sourceUnit': index})
        else:
            require(metadata['kind'] in ('pronunciation', 'usage'), 'Unknown metadata kind')
            if metadata['kind'] == 'usage':
                require(re.fullmatch(r'\([^()]+\)', value), 'Usage metadata requires an explicit parenthesized qualifier, not a separate source definition')
                note = {'text': value[1:-1] if value.startswith('(') else value, 'sourceUnit': index, 'kind': 'usage'}
            else:
                require(re.search(r'\bpr\.|pronounced|pronunciation', value) or value == 'no independent tone', 'Pronunciation metadata requires explicit source wording')
                note = pronunciation_note(value, index)
            if metadata.get('scope') == 'reading':
                reading_notes.append(note)
            else:
                target = metadata['sense']
                require(type(target) is int and 0 <= target < len(senses), 'Unbound pronunciation note')
                senses[target]['notes'].append(note)
    require(sorted(owned) == list(range(len(units))), 'Every source gloss must belong exactly once to a sense or metadata')
    require(sum(sense['primary'] for sense in senses) <= 1, 'Conflicting primary senses')
    for sense in senses:
        taiwan = [reading for note in sense['notes'] if note['text'].startswith('Taiwan pr.') for reading in note['readings']]
        sense['taiwan_pr'] = ' / '.join(dict.fromkeys(taiwan)) or None
    senses.sort(key=lambda sense: (-1 if sense['primary'] else RANK[sense['category']], min(sense['sourceUnits'])))
    require(selection.get('confidence', 'high') in ('high', 'low'), 'Unknown editorial confidence')
    low = selection.get('confidence') == 'low' or len(senses) > 10 or any(len(sense['glosses']) > 5 and not sense['labels'] for sense in senses)
    return {'pinyin': selection['pinyin'], 'region': selection.get('region'),
            'originalText': text, 'sourceUnits': units, 'measure_words': measure_words,
            'pronunciationNotes': reading_notes, 'catalogueNotes': catalogue_notes, 'senses': senses,
            'confidence': 'low' if low else selection.get('confidence', 'high'),
            'review': low or selection.get('review', False),
            'editorialStatus': 'ai-editorially-reviewed-not-independent-certification',
            'rationale': selection['rationale']}


def build():
    source_path = ROOT / 'reports/catalogue-pronunciation-additions.json'
    source_bytes = source_path.read_bytes()
    source = json.loads(source_bytes)
    plan_bytes = (INPUT / 'review.json').read_bytes()
    plan = json.loads(plan_bytes)
    require(sha((INPUT / 'editorial-guidelines.txt').read_bytes()) == plan['guidelinesSha256'], 'Editorial guidelines changed')
    selected = {(entry['glyph'], entry['pinyin']): entry for entry in plan['entries']}
    require(len(selected) == len(plan['entries']), 'Duplicate editorial reading selection')
    pending_context = {(entry['glyph'], entry['pinyin']): entry for entry in plan.get('pendingContextReviews', [])}
    require(not set(selected) & set(pending_context), 'A changed reading cannot be both pending and published')
    records, inventory, used = {}, [], set()
    for entry in source['entries']:
        glyph = entry['glyph']
        for pinyin, meaning in entry['meaningsByReading'].items():
            key = (glyph, pinyin)
            decision = selected.get(key)
            units = gloss_units(meaning, decision.get('additionalBoundaries', ()) if decision else ())
            reviewed = None
            if decision:
                require(decision['recordedMeaning'] == meaning, f'{glyph} {pinyin}: source reading meaning changed; re-review required')
                require(decision['sourcesByReading'] == entry['sourcesByReading'][pinyin], f'{glyph} {pinyin}: per-reading evidence changed')
                reviewed = compile_reading(decision, units)
                records.setdefault(glyph, {})[pinyin] = reviewed
                used.add(key)
            inventory.append({'glyph': glyph, 'pinyin': pinyin, 'recordIds': entry['recordIds'],
                              'sourceMeaning': meaning, 'sourceUnits': units,
                              'status': 'reviewed' if reviewed else 'pending-added-context-review' if key in pending_context else 'pending-editorial-review',
                              **({'reviewed': reviewed, 'sourcesByReading': entry['sourcesByReading'][pinyin]} if reviewed else {})})
    require(used == set(selected), 'Selected reading is outside the added-entry audit')
    summary = {'glyphEntries': len(source['entries']), 'readingEntries': len(inventory),
               'reviewedReadings': len(used), 'pendingReadings': len(inventory) - len(used),
               'benchmarkReadings': len(json.loads((INPUT / 'benchmark-review.json').read_bytes())['entries']),
               'pendingAddedContextReviews': len(pending_context),
               'reviewedSenses': sum(len(reading['senses']) for readings in records.values() for reading in readings.values()),
               'lowConfidenceReviewedReadings': sum(reading['review'] for readings in records.values() for reading in readings.values())}
    runtime = {'schemaVersion': 1, 'reviewSha256': sha(plan_bytes), 'entries': records}
    # Cards need the authored first sense synchronously, without fetching the full
    # multi-megabyte review. Keep exact originalText for the browser's stale-row guard;
    # labels remain visible qualifier pills and synonym groups retain their semicolons.
    leads = {}
    for glyph, readings in records.items():
        leads[glyph] = {}
        for pinyin, reading in readings.items():
            rendered = []
            for sense in reading['senses']:
                labels = ' '.join(f'({label})' for label in sense['labels'])
                text = '; '.join(sense['glosses'])
                rendered.append(f'{labels} {text}'.strip())
            leads[glyph][pinyin] = {'originalText': reading['originalText'], 'senses': rendered}
    lead_runtime = {'schemaVersion': 1, 'reviewSha256': sha(plan_bytes), 'entries': leads}
    audit = {'schemaVersion': 1, 'date': plan['date'], 'scope': plan['scope'],
             'guidelinesSha256': plan['guidelinesSha256'], 'reviewSha256': sha(plan_bytes),
             'sourceAuditSha256': sha(source_bytes), 'summary': summary,
             'status': 'complete' if not summary['pendingReadings'] else 'in-progress', 'entries': inventory}
    return {RUNTIME: runtime, LEADS: lead_runtime, AUDIT: audit}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--write', action='store_true')
    modes.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, value in build().items():
        expected = (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf8')
        if args.write:
            (ROOT / name).write_bytes(expected)
        else:
            require((ROOT / name).read_bytes() == expected, f'{name}: stale generated output')
        if name == AUDIT:
            print(json.dumps(value['summary']))


if __name__ == '__main__':
    main()
