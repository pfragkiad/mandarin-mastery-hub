"""Compile explicitly selected, sense-scoped dictionary pronunciation notices.

The checksum-bound selection preserves prior reviews and original tuples. A note
inside a definition never makes every meaning of every headword apply to its new
reading: whole-entry and individually selected sense scopes remain separate.
Runtime output still uses the established readingMeanings/readingRevisions format.
"""
import argparse
import copy
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import sys
from urllib.parse import quote

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/character-readings'
PLAN = INPUT / 'pronunciation-note-selections.json'
spec = importlib.util.spec_from_file_location('headword_expansion', Path(__file__).with_name('prepare-catalogue-reading-expansion.py'))
headwords = importlib.util.module_from_spec(spec)
spec.loader.exec_module(headwords)
reading_importer = headwords.reading_importer
require = reading_importer.require
NOTICE = re.compile(r'\b(Taiwan pr\.|also pr\.|colloquial pr\.|commonly pr\.|old pr\.|ancient pr\.|(?:often|usually|sometimes|commonly) pronounced)\s*'
                    r'((?:\[[A-Za-z:]+[1-5]\](?:(?:,\s*|\s+or\s+))?)+)', re.I)


def note_senses(selection):
    """Return only meanings within this exact notice's reviewed source scope."""
    match = re.fullmatch(r'\S+ \S+ \[[^]]+\] /(.*)/', selection['entry'])
    require(match, 'Malformed selected dictionary entry')
    senses = match[1].split('/')
    index = selection['senseIndex']
    require(0 <= index < len(senses), 'Selected notice index changed')
    notice = senses[index]
    matches = list(NOTICE.finditer(notice))
    bound = [value for value in matches if selection['numbered'].lower() in
             [number.lower() for number in re.findall(r'\[([A-Za-z:]+[1-5])\]', value[2])]]
    require(bound, 'Selected note does not attest this exact reading')
    labels = {'Taiwan pr.': 'Taiwan reading', 'also pr.': 'alternative reading',
              'colloquial pr.': 'colloquial reading', 'ancient pr.': 'historical reading', 'old pr.': 'older reading'}
    qualifier = labels.get(bound[0][1], bound[0][1])
    if selection.get('qualifierLabel'):
        require(selection['qualifierLabel'] == 'common reading' and
                (bound[0][1].lower().endswith('pronounced') or bound[0][1].lower() == 'commonly pr.'),
                'Qualifier display alias must retain the explicit source pronunciation scope')
        qualifier = selection['qualifierLabel']
    embedded_context = selection.get('embeddedContext')
    if embedded_context:
        raw_context = embedded_context['text']
        require(raw_context.startswith('(') and raw_context.endswith(')') and raw_context in notice and
                NOTICE.sub('', raw_context).strip(' ();,') == embedded_context['context'],
                'Embedded pronunciation context must retain its exact source wording')
        require(any(value[0] in raw_context for value in bound), 'Embedded context does not contain the selected notice')
        qualifier += '; ' + embedded_context['context']
    context = selection.get('contextQualifier')
    if context:
        require(NOTICE.sub('', notice).strip(' ();,') == context,
                'Context qualifier must retain the exact conditional source wording')
        qualifier += '; ' + context
    if selection['scope'] == 'whole-headword-entry':
        require(not NOTICE.sub('', notice).strip(' ();,'), 'A scoped notice cannot apply to the entire headword')
        selected = [sense for sense in senses if not NOTICE.search(sense)]
    else:
        require(selection['scope'] == 'selected-senses', 'Unknown pronunciation-notice scope')
        indexes = selection['meaningSenseIndexes']
        require(index in indexes and all(0 <= value < len(senses) for value in indexes), 'Invalid selected sense scope')
        selected = [senses[value] for value in indexes]
    cleaned = []
    for sense in selected:
        if embedded_context:
            sense = sense.replace(embedded_context['text'], '')
        # Parentheses enclosing only a notice disappear; meaningful qualifiers stay.
        sense = re.sub(r'\((?:' + NOTICE.pattern + r')\)', '', sense, flags=re.I)
        sense = NOTICE.sub('', sense).strip(' ;,')
        if sense == context:
            continue
        if sense:
            cleaned.append(headwords.render_gloss(sense))
    require(cleaned, 'A pronunciation notice alone cannot supply an invented meaning')
    return qualifier, cleaned


def prioritize_readings(row, meanings, additions, priority):
    """Apply an explicit owner choice only with exact Traditional/Taiwan evidence."""
    if not priority:
        return meanings
    require(len(row) > 4 and row[4] == priority['recordedScript'] == 'Traditional' and
            priority['policy'] == 'taiwan-primary-for-recorded-traditional',
            'Taiwan primary priority requires recorded Traditional metadata')
    reading = priority['primary']
    require(reading in additions and additions[reading]['scopes'] and all(note_senses(scope)[0] == 'Taiwan reading'
                                       for scope in additions[reading]['scopes']),
            'Taiwan primary priority requires exact Taiwan pronunciation notices')
    return {reading: meanings[reading], **{key: value for key, value in meanings.items() if key != reading}}


def build(root=ROOT):
    input_dir = root / 'importer/data/character-readings'
    plan_raw = (input_dir / PLAN.name).read_bytes()
    plan = json.loads(plan_raw)
    manifest = json.loads((input_dir / 'manifest.json').read_bytes())
    require(hashlib.sha256(plan_raw).hexdigest() == manifest['sources']['pronunciation-note-selections']['sha256'],
            'Pronunciation-note selection changed; re-review its source scopes')
    source = manifest['sources']['cc-cedict']
    archive = (root / source['path']).read_bytes()
    require(hashlib.sha256(archive).hexdigest() == source['sha256'] == plan['sourceSha256'], 'Dictionary source changed')
    lines = set(gzip.decompress(archive).decode('utf8').splitlines())
    rows = {kind: json.loads((root / f'public/data/{kind}.json').read_bytes())[kind] for kind in ('characters', 'radicals', 'components')}
    catalog = json.loads((root / 'public/data/catalog.json').read_bytes())
    generated = {}
    for glyph, selected in plan['entries'].items():
        row = next((value for value in rows['characters'] if value[0] == glyph), None)
        require(row == selected['recordedRow'], f'{glyph}: imported tuple changed')
        prior = selected.get('priorReviewEntry')
        previous_record = selected.get('priorRuntimeRecord')
        meanings = copy.deepcopy(previous_record['readings']) if previous_record else {row[1]: row[2]}
        require(previous_record or '/' not in row[1], f'{glyph}: existing multi-reading decision must be preserved')
        empty_original_evidence = []
        if not previous_record and not row[2].strip():
            # A few imported rows have no English gloss. Preserve the empty raw
            # tuple while giving the original reading its own exact source senses.
            for line in sorted(lines):
                head = re.fullmatch(r'(\S+) (\S+) \[([A-Za-z:]+[1-5])\] /(.*)/', line)
                if head and glyph in head.group(1, 2) and head[3].lower() == reading_importer.numbered(row[1]):
                    empty_original_evidence.append(line)
            require(empty_original_evidence, f'{glyph}: empty original gloss lacks exact headword evidence')
            meanings[row[1]] = '; '.join(dict.fromkeys(headwords.render_gloss(sense)
                for line in empty_original_evidence for sense in re.fullmatch(r'\S+ \S+ \[[^]]+\] /(.*)/', line)[1].split('/')))
        item = copy.deepcopy(prior) if prior else {'recorded': row}
        item.pop('record', None)
        if prior and prior.get('additionalInformation'):
            individual = copy.deepcopy(prior['additionalInformation']['sourcesByReading'])
        elif previous_record:
            example = next(value for value in plan['examples'] if value['glyph'] == glyph)
            individual = {reading: [{'sourceId': 'pronunciation-note-selections', 'kind': 'source-reviewed-summary',
                          'exampleGlyph': glyph, **value}] for reading, value in example['readingsReviewed'].items()}
        elif empty_original_evidence:
            individual = {row[1]: [{'sourceId': 'cc-cedict', 'kind': 'exact-headword-or-explicit-alternate', 'entries': empty_original_evidence}]}
        else:
            individual = {row[1]: [{'sourceId': 'retained-original-import', 'kind': 'retained-imported-reading',
                          'summary': row[2], 'verification': 'original-import-retained-not-independently-reverified'}]}
        additions = {}
        existing_readings = set(meanings)
        for selection in selected['notes']:
            line = selection['entry']
            require(line in lines and glyph in line.split(' ', 2)[:2], f'{glyph}: selected note lacks exact headword evidence')
            qualifier, senses = note_senses(selection)
            reading = headwords.accented_pinyin(selection['numbered'])
            if reading in meanings:
                # The full-review continuation also reconciles senses of an
                # already present alternate. Never replace its previous gloss:
                # this path requires an explicit append decision and exact prior text.
                require(selection.get('existingReadingAction') == 'append-qualified-senses' and
                        selection.get('retainedMeaning') == meanings[reading],
                        f'{glyph} {reading}: an existing reading needs an exact-text append review')
            else:
                require(not selection.get('existingReadingAction'), f'{glyph} {reading}: append review does not bind an existing reading')
            addition = additions.setdefault(reading, {'senses': [], 'entries': [], 'scopes': []})
            addition['senses'] += [f'({qualifier}) {sense}' for sense in senses]
            addition['entries'].append(line)
            addition['scopes'].append(selection)
        require(additions, f'{glyph}: no additional pronunciation')
        for reading, addition in additions.items():
            added_meaning = '; '.join(dict.fromkeys(addition['senses']))
            meanings[reading] = meanings[reading] + '; ' + added_meaning if reading in existing_readings else added_meaning
            extra_source = {'sourceId': 'cc-cedict', 'kind': 'exact-headword-or-explicit-alternate',
                            'entries': list(dict.fromkeys(addition['entries'])), 'reviewedNoteScopes': addition['scopes']}
            individual[reading] = individual.get(reading, []) + [extra_source] if reading in existing_readings else [extra_source]
        meanings = prioritize_readings(row, meanings, additions, selected.get('readingPriority'))
        url = 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=' + quote(glyph)
        attribution = ((previous_record['source'] + ' ') if previous_record else
                       'Original imported reading and meaning retained without independent re-verification. ')
        attribution += 'Additional pronunciations: pinned CC-CEDICT (MDBG), 24 November 2026 release; exact, sense-scoped pronunciation notices, adapted under CC BY-SA 4.0. Source-derived verification, not independent linguistic certification.'
        note = ' '.join(filter(None, [item.get('note'), 'Added pronunciation notices retain their exact regional, historical, colloquial or compound scope. Existing meanings, imported tuples and historical sections remain preserved; no word reading or variant target supplies a character reading.']))
        if selected.get('readingPriority'):
            note += ' Owner reading priority: the explicitly sourced Taiwan reading leads this recorded Traditional character; its previous readings and meanings remain available.'
        siblings = selected['recordedSections']
        require(siblings == {kind: next(value for value in section if value[0] == glyph)
                             for kind, section in rows.items() if kind != 'characters' and
                             any(value[0] == glyph and value[1:3] == row[1:3] for value in section)}, f'{glyph}: sibling tuples changed')
        audio = copy.deepcopy((selected.get('priorReadingRevision') or {}).get('readingAudio', {}))
        for reading in additions:
            if reading in existing_readings:
                continue  # Meaning-only reconciliation never changes recording bindings.
            ids = {id for values in catalog['readingAudio'].values() for py, id in values.items() if py == reading and id in catalog['audio']}
            if reading_importer.numbered(reading)[-1] != '5' and len(ids) == 1 and 'cmn-syl-yan2' not in ids:
                audio[reading] = next(iter(ids))
        review_date = selected.get('date', plan['date'])
        item.update({'status': 'shared' if len(set(meanings.values())) == 1 else 'distinct', 'date': review_date,
                     'readings': meanings, 'note': note, 'source': attribution,
                     'approvedBy': 'project-owner-requested dictionary-source augmentation; sense scope retained',
                     'readingEvidence': {reading: list(dict.fromkeys(value['sourceId'] for value in evidence)) for reading, evidence in individual.items()},
                     'references': copy.deepcopy(selected.get('priorReferences', [])) + [{'label': 'CC-CEDICT exact pronunciation notices', 'url': url}],
                     'readingRevision': {'glyph': glyph, 'previous': row[1], 'reading': ' / '.join(meanings), 'recordedRow': row,
                                         'recordedSections': siblings, 'readingAudio': audio, 'source': attribution, 'sourceUrl': url,
                                         'date': review_date, 'approvedBy': 'project-owner-requested dictionary-source augmentation'}})
        if selected.get('priorReadingRevision'):
            item['supersedesReadingRevision'] = selected['priorReadingRevision']
        if selected.get('supersedesAppliedRevision'):
            item['supersedesReadingRevision'] = selected['supersedesAppliedRevision']
        if selected.get('supersedesHeadwordReview'):
            item['supersedesHeadwordReview'] = selected['supersedesHeadwordReview']
        addition = copy.deepcopy(item.get('additionalInformation', {}))
        addition.update({'batch': 'dictionary-pronunciation-notes', 'reviewMethod': 'explicit-source-notices-with-reviewed-sense-scope',
                         'sourcesByReading': individual})
        if selected.get('supersedesMeaningNormalization'):
            addition['supersedesMeaningNormalization'] = selected['supersedesMeaningNormalization']
        item['additionalInformation'] = addition
        generated[glyph] = item
    return generated


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--write', action='store_true')
    modes.add_argument('--check', action='store_true')
    args = parser.parse_args()
    generated = build()
    manifest = json.loads((INPUT / 'manifest.json').read_bytes())
    review_raw = (INPUT / 'review.json').read_bytes()
    require(hashlib.sha256(review_raw).hexdigest() == manifest['reviewSha256'], 'Existing review checksum changed')
    review = json.loads(review_raw)
    plan = json.loads(PLAN.read_bytes())
    for glyph, expected in generated.items():
        current = review['entries'].get(glyph)
        selected = plan['entries'][glyph]
        require(current == expected or args.write and (current == selected.get('priorReviewEntry') or
                                                       current == selected.get('appliedReviewSnapshot')),
                f'{glyph}: current review differs from its preserved baseline or selected augmentation')
        if args.write:
            review['entries'][glyph] = expected
    if args.write:
        review['updated'] = max(review.get('updated', review['date']), max(item['date'] for item in generated.values()))
        (INPUT / 'review.json').write_bytes((json.dumps(review, ensure_ascii=False, indent=2) + '\n').replace('\n', '\r\n').encode('utf8'))
        manifest['reviewSha256'] = hashlib.sha256((INPUT / 'review.json').read_bytes()).hexdigest()
        (INPUT / 'manifest.json').write_bytes((json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').replace('\n', '\r\n').encode('utf8'))
    print(f'Verified {len(generated)} explicitly scoped pronunciation-note augmentations.')


if __name__ == '__main__':
    main()
