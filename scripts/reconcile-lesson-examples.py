"""Apply the separately frozen, source-bound lesson word-bank example review.

Original ZIPs/Core schemas remain exact. The local 3.4.1 runtime handoff allows
zero or additional selected examples and carries their original attribution.
No vocabulary, teaching-plan, quiz, course or saved-progress identity is edited.
"""
import argparse
from collections import Counter
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
LESSONS = ROOT / 'src/data/study_lessons/lessons'
REVIEW = ROOT / 'importer/data/lessons/example-reconciliation/review.json'
REPORT = ROOT / 'reports/lesson-example-reconciliation.json'
VERSION = 'mandarin-topic-lesson/3.4.1'
FIELDS = ('hanzi', 'pinyin', 'english', 'style', 'register')
VOCAB_FIELDS = ('simplified', 'pinyinDisplay', 'english', 'style', 'register')
SOURCE_FIELDS = ('source', 'sourceReference', 'linguisticSource', 'provenance', 'reviewStatus')
CONTEXT = ('id', 'simplified', 'traditional', 'pinyinDisplay', 'meanings', 'entryKind',
           'hsk_index', 'hskVersion', 'hskSource', 'studyMetadata')

from vocabulary_store import read_vocabulary


def module(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), ROOT / 'scripts' / (name + '.py'))
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def text_bytes(raw):
    """Repository text only: UTF-8, CRLF -> LF; no other normalization."""
    return raw.decode('utf-8').replace('\r\n', '\n').encode('utf-8')


def preserve_newlines(updated, previous):
    if previous.count(b'\r\n') and previous.count(b'\r\n') == previous.count(b'\n'):
        return updated.replace(b'\n', b'\r\n')
    return updated


def require(condition, message):
    if not condition:
        raise ValueError(message)


def tuples(examples, vocabulary=False):
    fields = VOCAB_FIELDS if vocabulary else FIELDS
    return [tuple(ex.get(k) for k in fields) for ex in examples]


def entry_binding(entry):
    # Audio/tokens are owned by Vocabulary; this pass binds the exact lexical
    # context and all copied example content/attribution, without owning audio.
    return sha(encoded({'context': {k: entry.get(k) for k in CONTEXT},
                        'examples': [{k: ex.get(k) for k in (*VOCAB_FIELDS, 'id', 'notes', *SOURCE_FIELDS)}
                                     for ex in entry['examples']]}))


def vocabulary_indexes(entries):
    by_id, by_ref = {}, {}
    for entry in entries:
        require(entry['id'] not in by_id, 'Duplicate Vocabulary record ID')
        by_id[entry['id']] = entry
        if entry.get('hskVersion') != '3.0' or not entry.get('hsk_index'):
            continue
        key = (entry['hsk_index'], entry['simplified'])
        require(key not in by_ref, f'Ambiguous HSK identity/headword: {key}')
        require(entry.get('hskSource', {}).get('sourceId') == str(entry['hsk_index']),
                f"Non-current HSK source identity: {entry['id']}")
        by_ref[key] = entry
    return by_id, by_ref


def load_evidence():
    """Verify frozen reviews/source pairs independently of later lexical overlays.

    The historical publishers also assert their old *whole-word* context. Some
    words now have separately reviewed pronunciation/meaning overlays. Here the
    review still binds its original target; the new review separately binds the
    current exact word context. Never rewrite historical targets to make it pass.
    """
    chains = module('verify-tatoeba-review-chains')
    chains.generate()
    publisher = module('import-tatoeba-word-examples')
    baseline, historical, batch, decisions = publisher.load_inputs()
    accepted, held = {}, {}
    by_row = {r['id']: r for r in historical}
    for entry in baseline:
        for original in entry['examples']:
            if original.get('linguisticSource') != 'tatoeba':
                continue
            row = by_row[original['id']]
            if row['reviewer_status'] != 'Pass':
                held[(entry['id'], original['id'])] = (original, row)
                continue
            ex = copy.deepcopy(original)
            ex['notes'] = 'Tatoeba contributors (CC BY 2.0 FR).'
            ex['reviewStatus'] = 'ai_review_pass'
            ex['sourceReference']['review'] = {
                'kind': 'ai', 'status': 'Pass', 'version': 'v2-secondary-review',
                'evidence': publisher.REVIEW.relative_to(ROOT).as_posix(),
                'evidenceSha256': sha(publisher.REVIEW.read_bytes()),
                'bindingSha256': row['binding_sha256'],
                'spokenSuitability': row['reviewer_spoken_suitability'], 'spokenOriginVerified': False}
            accepted[(entry['id'], ex['id'])] = ex
    batch_examples = publisher.make_new_examples(batch, decisions)
    for candidate in batch['candidates']:
        if candidate['id'] in batch_examples:
            accepted[(candidate['entry_id'], candidate['id'])] = batch_examples[candidate['id']]

    # Validate the frozen 500-row selection, returned source columns and explicit
    # application decisions, without regenerating the old target-context export.
    latest = module('import-tatoeba-reviewed-500')
    pools, hashes = latest.handoff.load_pools()
    selection = json.loads(latest.handoff.SELECTION.read_bytes())
    require(hashes == selection['inputsSha256'], 'Changed 500-row source selection')
    candidates = {r['candidate']['id']: r['candidate'] for r in pools}
    selected = {r['id']: r for r in selection['selected']}
    rows = chains.read_rows(latest.REVIEW)
    originals = {r['id']: r for r in chains.read_rows(latest.FOLDER / 'review.tsv')}
    application = json.loads(latest.APPLICATION.read_bytes())
    require(application['reviewPath'] == latest.REVIEW.relative_to(ROOT).as_posix()
            and application['reviewSha256'] == sha(latest.REVIEW.read_bytes()), 'Changed application review')
    require(len(rows) == 500 and len({r['id'] for r in rows}) == 500
            and {r['id'] for r in rows} == set(selected) == set(originals), 'Changed 500-row IDs')
    passes = {r['id']: r for r in rows if r['reviewer_status'] == 'Pass'}
    require(set(passes) == set(application['decisions']), 'Changed application Pass set')
    for row in rows:
        identity = row['id']
        candidate, choice = candidates[identity], selected[identity]
        require(all(row[k] == originals[identity][k] for k in row if not k.startswith('reviewer_')),
                'Changed returned source columns')
        require(choice['entry_id'] == row['entry_id'] == candidate['entry_id']
                and choice['binding_sha256'] == row['binding_sha256'] == sha(publisher.exporter.canonical(candidate)),
                'Changed source/target binding')
        require(row['sentence'] == candidate['chinese']['text'] and row['translation'] == candidate['english']['text'],
                'Changed direct source text')
        if identity not in passes:
            continue
        decision = application['decisions'][identity]
        require(decision['entry_id'] == row['entry_id'] and decision['binding_sha256'] == row['binding_sha256']
                and decision['status'] == 'Pass' and decision['returned_pinyin'] == row['reviewer_proposed_pinyin']
                and decision['pinyin'].strip(), 'Changed application target/pinyin')
        require(not any(row['reviewer_proposed_' + k] and row['reviewer_proposed_' + k] != row[source]
                        for k, source in [('sentence', 'sentence'), ('translation', 'translation')]), 'Pass proposes rewrite')
    for identity, example in latest.examples(rows, application, candidates).items():
        accepted[(candidates[identity]['entry_id'], identity)] = example
    require(len(accepted) == 1079 and len(held) == 277, 'Changed owner selection scope')
    return accepted, held


def validate_selected(entry, accepted):
    for ex in entry['examples']:
        if ex.get('linguisticSource') != 'tatoeba':
            continue
        expected = accepted.get((entry['id'], ex['id']))
        require(expected is not None, f"Unselected Tatoeba example: {entry['id']}/{ex['id']}")
        require(all(ex.get(k) == expected.get(k) for k in (*VOCAB_FIELDS, 'notes', *SOURCE_FIELDS)),
                f"Changed selected tuple/attribution: {entry['id']}/{ex['id']}")


def reconcile_item(item, entry, held):
    """Exact tuples retain local IDs/notes; new examples retain source identities."""
    require(len(item['syllabus_refs']) == 1 and item['syllabus_refs'][0] == {
        'curriculum_id': 'hsk3-2025', 'entry_id': entry['hsk_index']}
        and item['hanzi'] == entry['simplified']
        and (item['pinyin'] == entry['pinyinDisplay'] or item['pinyin'] in entry['pinyinDisplay'].split(' / ')),
        f"Changed lesson target: {item['id']}")
    before, wanted = tuples(item['examples']), tuples(entry['examples'], True)
    require(len(before) == len(set(before)) and len(wanted) == len(set(wanted)), 'Ambiguous duplicate example tuple')
    old = dict(zip(before, item['examples']))
    removed = []
    for value, ex in old.items():
        if value in wanted:
            continue
        matches = [(original, row) for (eid, _), (original, row) in held.items()
                   if eid == entry['id'] and tuples([original], True)[0] == value]
        require(len(matches) == 1, f"Unexplained removal: {entry['id']}/{ex['id']}")
        original, row = matches[0]
        removed.append({'lessonExampleId': ex['id'], 'vocabularyExampleId': original['id'],
                        'tuple': list(value), 'status': row['reviewer_status'],
                        'reviewBindingSha256': row['binding_sha256']})
    output, added = [], []
    for value, ex in zip(wanted, entry['examples']):
        if value in old:
            item_ex = copy.deepcopy(old[value])
        else:
            require(ex.get('linguisticSource') == 'tatoeba', 'Unexplained non-Tatoeba addition')
            item_ex = {'id': 'ex-tatoeba-' + ex['id'], **dict(zip(FIELDS, value)),
                       'teaching_note': ex.get('notes') or ''}
            added.append({'lessonExampleId': item_ex['id'], 'vocabularyExampleId': ex['id'],
                          'tuple': list(value), 'status': 'Pass',
                          'reviewBindingSha256': ex['sourceReference']['review']['bindingSha256']})
        item_ex['vocabulary_entry_id'] = entry['id']
        item_ex['vocabulary_example_id'] = ex['id']
        if ex.get('linguisticSource') == 'tatoeba':
            item_ex.update({k: copy.deepcopy(ex[k]) for k in SOURCE_FIELDS})
        output.append(item_ex)
    category = 'matching' if before == wanted else 'tatoeba_only_additions' if not removed else 'held_example_differences'
    return output, {'category': category, 'added': added, 'removed': removed}


def unavailable_references(doc, rows):
    """Clear only exact links to removed held examples; never retarget prose."""
    removed = {ex['lessonExampleId'] for row in rows for ex in row['removed']}
    grammar = []
    for index, point in enumerate(doc['sections'].get('grammar_points', [])):
        if point.get('example_id') in removed:
            after = copy.deepcopy(point)
            del after['example_id']
            grammar.append({'index': index, 'before': copy.deepcopy(point), 'after': after})
    before = doc['sections'].get('featured_example_ids', [])
    after = [identity for identity in before if identity not in removed]
    return {'grammar': grammar, 'featured': {'before': before, 'after': after} if before != after else None}


def apply_reference_changes(doc, changes, restore=False):
    state = 'before' if restore else 'after'
    for change in changes['grammar']:
        doc['sections']['grammar_points'][change['index']] = copy.deepcopy(change[state])
    if changes['featured'] is not None:
        doc['sections']['featured_example_ids'] = copy.deepcopy(changes['featured'][state])


def source_bindings():
    """New review pins do not replace any existing exact-byte provenance pins."""
    paths = sorted((ROOT / 'importer/data/lessons').glob('*.zip'))
    paths += [p for p in (ROOT / 'importer/data/tatoeba/word-review').glob('*.json')]
    paths += [ROOT / 'importer/data/tatoeba/manifest.json', ROOT / 'reports/spoken-frequency/word-expansion.json']
    for folder in (ROOT / 'reports/tatoeba-word-review', ROOT / 'reports/tatoeba-word-review/review-500'):
        paths += [folder / 'review.tsv', folder / 'reviews/chain.json', folder / 'reviews/v2-secondary-review/review.tsv']
    return {p.relative_to(ROOT).as_posix(): {'sha256': sha(p.read_bytes()), 'mode': 'exact-bytes'} for p in sorted(set(paths))}


def make_review():
    """One-off review preparation; never called by --write/--check or refreshed."""
    require(not REVIEW.exists(), 'Review already frozen; do not refresh its source fingerprints')
    entries = read_vocabulary()['entries']
    _, by_ref = vocabulary_indexes(entries)
    accepted, held = load_evidence()
    catalog = json.loads((ROOT / 'public/data/catalog_ids.json').read_bytes())['characters']
    lessons, inventory = [], []
    for path in sorted(LESSONS.rglob('*_LESSON_*/*.json')):
        if 'legacy' in path.relative_to(LESSONS).parts:
            continue
        raw = path.read_bytes()
        doc = json.loads(raw)
        if not doc['schema_version'].startswith('mandarin-topic-lesson/'):
            continue
        require(doc['schema_version'] == 'mandarin-topic-lesson/3.4.0', 'Unexpected source lesson version')
        require(text_bytes(raw) == encoded(doc), 'Nonstandard source layout; review serialization separately')
        rows, after = [], copy.deepcopy(doc)
        for index, item in enumerate(doc['sections']['vocabulary']['items']):
            entry = by_ref[(item['syllabus_refs'][0]['entry_id'], item['hanzi'])]
            validate_selected(entry, accepted)
            updated, change = reconcile_item(item, entry, held)
            inventory.append(change['category'])
            if change['category'] == 'matching' and not any(ex.get('linguisticSource') == 'tatoeba' for ex in entry['examples']):
                continue
            rows.append({'itemId': item['id'], 'index': index, 'vocabularyEntryId': entry['id'],
                         'entryBindingSha256': entry_binding(entry), 'beforeExamples': item['examples'], **change})
            after['sections']['vocabulary']['items'][index]['examples'] = updated
        if not rows:
            continue
        additions = {ch: catalog[ch] for ch in sorted(set(''.join(
            ex['hanzi'] for item in after['sections']['vocabulary']['items'] for ex in item['examples'])))
                     if ch in catalog and ch not in doc['catalog_character_refs']}
        lessons.append({'path': path.relative_to(ROOT).as_posix(), 'lessonId': doc['lesson_id'],
                        'beforeCanonicalSha256': sha(text_bytes(raw)), 'addedCatalogRefs': additions,
                        'companions': {suffix: sha(text_bytes(path.with_suffix(suffix).read_bytes())) for suffix in ('.md', '.html')},
                        'items': rows, 'unavailableReferences': unavailable_references(doc, rows)})
    counts = dict(Counter(inventory))
    require(counts == {'matching': 5475, 'tatoeba_only_additions': 287, 'held_example_differences': 249},
            f'Unexpected review baseline: {counts}')
    review = {'schemaVersion': 1, 'date': '2027-01-01',
              'scope': 'Exact topic word-bank examples and their directly dependent links; owner-selected Pass-only AI review, not new linguistic certification.',
              'repositoryTextFingerprint': 'UTF-8; CRLF converted to LF only; no Unicode/whitespace/order normalization.',
              'sourceBindings': source_bindings(), 'beforeCounts': counts, 'lessons': lessons}
    REVIEW.parent.mkdir(parents=True, exist_ok=True)
    REVIEW.write_bytes(encoded(review))
    return review


def restore_original(doc, record):
    original = copy.deepcopy(doc)
    require(original['lesson_id'] == record['lessonId'], 'Changed lesson identity')
    original['schema_version'] = 'mandarin-topic-lesson/3.4.0'
    for row in record['items']:
        item = original['sections']['vocabulary']['items'][row['index']]
        require(item['id'] == row['itemId'], 'Changed lesson item order/identity')
        item['examples'] = copy.deepcopy(row['beforeExamples'])
    for ch, ident in record['addedCatalogRefs'].items():
        if ch in original['catalog_character_refs']:
            require(original['catalog_character_refs'][ch] == ident, 'Changed added catalogue reference')
            del original['catalog_character_refs'][ch]
    if 'unavailableReferences' in record:
        apply_reference_changes(original, record['unavailableReferences'], restore=True)
    require(sha(encoded(original)) == record['beforeCanonicalSha256'], 'Changed source-bound lesson context')
    return original


def generate():
    review = json.loads(REVIEW.read_bytes())
    for name, binding in review['sourceBindings'].items():
        require(binding['mode'] == 'exact-bytes' and sha((ROOT / name).read_bytes()) == binding['sha256'],
                f'Changed exact-byte source: {name}')
    accepted, held = load_evidence()
    entries = read_vocabulary()['entries']
    by_id, by_ref = vocabulary_indexes(entries)
    catalog = json.loads((ROOT / 'public/data/catalog_ids.json').read_bytes())['characters']
    spec = importlib.util.spec_from_file_location('lesson_example_validator', ROOT / 'src/data/study_lessons/core/validate_core.py')
    validator = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(validator)
    records = {r['path']: r for r in review['lessons']}
    require(len(records) == len(review['lessons']), 'Duplicate review lesson path')
    writes, results, total, checked = {}, [], Counter(), 0
    for path in sorted(LESSONS.rglob('*_LESSON_*/*.json')):
        if 'legacy' in path.relative_to(LESSONS).parts:
            continue
        raw = path.read_bytes()
        current = json.loads(raw)
        if not current['schema_version'].startswith('mandarin-topic-lesson/'):
            continue
        name = path.relative_to(ROOT).as_posix()
        record = records.get(name)
        if record:
            require(current['schema_version'] in ('mandarin-topic-lesson/3.4.0', VERSION), 'Changed runtime version')
            original = restore_original(current, record)
            validator.checks_lesson(original, catalog)
            after = copy.deepcopy(original)
            changed_items = []
            for row in record['items']:
                entry = by_id[row['vocabularyEntryId']]
                require(entry_binding(entry) == row['entryBindingSha256'], f"Changed exact vocabulary context: {entry['id']}")
                validate_selected(entry, accepted)
                item = after['sections']['vocabulary']['items'][row['index']]
                updated, change = reconcile_item(item, entry, held)
                require(all(change[k] == row[k] for k in ('category', 'added', 'removed')), 'Changed reviewed decision')
                item['examples'] = updated
                changed_items.append({'itemId': item['id'], 'headword': item['hanzi'], 'vocabularyEntryId': entry['id'], **change})
                total['addedPassOccurrences'] += len(change['added'])
                total['removedHeldOccurrences'] += len(change['removed'])
            after['schema_version'] = VERSION
            references = unavailable_references(original, record['items'])
            require(references == record['unavailableReferences'], 'Changed source-bound unavailable references')
            apply_reference_changes(after, references)
            total['clearedGrammarExampleLinks'] += len(references['grammar'])
            if references['featured'] is not None:
                total['removedFeaturedExampleLinks'] += len(references['featured']['before']) - len(references['featured']['after'])
            require(all(catalog.get(ch) == ident for ch, ident in record['addedCatalogRefs'].items()), 'Changed catalogue identity')
            after['catalog_character_refs'].update(record['addedCatalogRefs'])
            validator.checks_lesson(after, catalog)
            # Only a complete baseline or a complete applied state is accepted;
            # restoring the baseline for comparison must not hide arbitrary edits.
            require(current == original or current == after, f'Partially changed/unreviewed lesson: {name}')
            for suffix, fingerprint in record['companions'].items():
                require(sha(text_bytes(path.with_suffix(suffix).read_bytes())) == fingerprint, 'Changed lesson companion')
            writes[path] = preserve_newlines(encoded(after), raw) if text_bytes(raw) != encoded(after) else raw
            results.append({'lessonId': after['lesson_id'], 'path': name, 'items': changed_items,
                            'addedCatalogRefs': record['addedCatalogRefs'], 'unavailableReferences': references,
                            'canonicalSha256': sha(encoded(after))})
        else:
            after = current
        for item in after['sections']['vocabulary']['items']:
            entry = by_ref[(item['syllabus_refs'][0]['entry_id'], item['hanzi'])]
            require(tuples(item['examples']) == tuples(entry['examples'], True), f"Unreconciled lesson: {after['lesson_id']}/{item['id']}")
            total['exampleOccurrences'] += len(item['examples'])
            total['itemsWithoutExamples'] += not item['examples']
            total['tatoebaOccurrences'] += sum(ex.get('linguisticSource') == 'tatoeba' for ex in entry['examples'])
            checked += 1
    require(len(results) == len(records), 'Missing reviewed lesson')
    require(checked == 6011 and total['removedHeldOccurrences'] == 277, 'Changed review coverage')
    audit = {'schemaVersion': 1, 'date': review['date'], 'review': REVIEW.relative_to(ROOT).as_posix(),
             'reviewCanonicalSha256': sha(text_bytes(REVIEW.read_bytes())), 'beforeCounts': review['beforeCounts'],
             'after': {'topicItemsChecked': checked, 'tupleDifferences': 0, 'derivedLessons': len(results), **dict(total)},
             'preserved': ['source ZIP/Core schema bytes', 'Vocabulary records/audio', 'exact source Chinese/English/pinyin',
                           'retained local example IDs/notes', 'lesson/item/question/checkpoint/course identities',
                           'teaching plans', 'HTML/Markdown companions'],
             'scope': review['scope'], 'lessons': results}
    writes[REPORT] = encoded(audit)
    return writes, audit


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    writes, audit = generate()  # Stage/validate the entire collection before writing.
    for path, raw in writes.items():
        if args.write:
            if not path.exists() or path.read_bytes() != raw:
                path.write_bytes(raw)
        else:
            require(path.exists() and text_bytes(path.read_bytes()) == text_bytes(raw), f'Stale lesson handoff: {path.relative_to(ROOT)}')
    print(json.dumps(audit['after']))


if __name__ == '__main__':
    main()
