#!/usr/bin/env python3
"""Import every final study entry into the existing Conversational Mandarin topics.

Audit by default; --write updates JSON and the review banks in its HTML/Markdown
companions. Topic assignments are explicit source-ID lists, never runtime word
matching. Source bytes, duplicate headwords and passage IDs remain independent.
"""
import argparse
import copy
import hashlib
import html
import importlib.util
import json
from pathlib import Path
import re
import sys

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'importer/data/lessons/conversational-mandarin'
LESSONS = ROOT / 'src/data/study_lessons/lessons'
REPORT = ROOT / 'reports/conversational-final-import.json'
VOCABULARY_REPORT = ROOT / 'reports/conversational-final-vocabulary.md'
sys.path.insert(0, str(Path(__file__).resolve().parent))
from lesson_cards import card_counts, cards_document
from vocabulary_store import read_vocabulary


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def source_entries():
    manifest = json.loads((SOURCE / 'final-study-topics.json').read_bytes())
    expected_files = {'summary.json', *(f'lesson_{n:02}.json' for n in range(1, 17))}
    require(set(manifest['source_files']) == expected_files, 'Incomplete source manifest')
    require({p.name for p in (SOURCE / 'final_json').glob('*.json')} == expected_files,
            'Unexpected final JSON source files')
    for name, checksum in manifest['source_files'].items():
        require(hashlib.sha256((SOURCE / 'final_json' / name).read_bytes()).hexdigest() == checksum,
                f'{name}: source checksum changed; review the new handoff before importing')
    summary = json.loads((SOURCE / 'final_json/summary.json').read_bytes())
    rows = {}
    totals = {'new_vocabulary': 0, 'new_expressions': 0, 'total': 0}
    require(summary['lesson_count'] == len(summary['lessons']) == 16, 'Expected 16 source lessons')
    for number, item in enumerate(summary['lessons'], 1):
        name = f'lesson_{number:02}.json'
        doc = json.loads((SOURCE / 'final_json' / name).read_bytes())
        require(item['file'] == name and item['lesson'] == doc['lesson'] == number,
                f'{name}: source lesson identity mismatch')
        counts = {kind: len(doc[kind]) for kind in ('new_vocabulary', 'new_expressions')}
        counts['total'] = sum(counts.values())
        require(counts == doc['counts'] == {key: item[key] for key in counts}, f'{name}: count mismatch')
        for key in totals:
            totals[key] += counts[key]
        for kind in ('new_vocabulary', 'new_expressions'):
            for row in doc[kind]:
                ident = row['entry_id']
                require(ident not in rows and ident.startswith(f'L{number:02}-E'), f'Duplicate/invalid ID: {ident}')
                require(all(isinstance(row[k], str) and row[k] for k in ('hanzi', 'pinyin', 'meaning')),
                        f'{ident}: missing study text')
                minutes, seconds = map(int, row['first_heard'].split(':'))
                require(row['time_seconds'] == minutes * 60 + seconds and 0 <= seconds < 60,
                        f'{ident}: inconsistent time anchor')
                require(row['timestamp_precision'] in ('approximate', 'passage'), f'{ident}: invalid precision')
                require(all(isinstance(note, str) and note for note in row.get('notes', [])), f'{ident}: invalid notes')
                rows[ident] = {'file': name, 'kind': kind, **row}
    require(totals == summary['totals'] == {'new_vocabulary': 207, 'new_expressions': 610, 'total': 817},
            'Final study counts changed')
    assigned = [ident for ids in manifest['assignments'].values() for ident in ids]
    require(len(assigned) == len(set(assigned)) == len(rows) and set(assigned) == rows.keys(),
            'Every final source ID must be assigned exactly once, with no extras')
    return manifest, rows


def study_item(row):
    item = {'hanzi': row['hanzi'], 'pinyin': row['pinyin'], 'meaning_en': row['meaning'],
            'expression_id': row['entry_id']}
    if row.get('notes'):
        item.update(usage_label='Study note', usage_note='\n\n'.join(row['notes']))
    return item


def update_lesson(current, ids, rows, catalog):
    doc = copy.deepcopy(current)
    blocks = doc['sections']['blocks']
    banks = [block for block in blocks if block['kind'] == 'review_set' and block['id'] == 'key-expressions']
    require(len(banks) == 1, f'{doc["lesson_id"]}: expected one expression bank')
    vocabulary = [study_item(row) for ident, row in rows.items() if ident in ids and row['kind'] == 'new_vocabulary']
    expressions = [study_item(row) for ident, row in rows.items() if ident in ids and row['kind'] == 'new_expressions']
    require(expressions, f'{doc["lesson_id"]}: empty expression bank')
    banks[0]['items'] = expressions
    blocks[:] = [block for block in blocks if block['id'] != 'study-vocabulary']
    if vocabulary:
        blocks.insert(blocks.index(banks[0]), {'id': 'study-vocabulary', 'kind': 'review_set', 'items': vocabulary})
    # Catalogue IDs come only from the actual exact-character index. Unknown
    # characters still keep their own study text; no synthetic bindings are made.
    visible = json.dumps({key: value for key, value in doc.items() if key != 'catalog_character_refs'}, ensure_ascii=False)
    doc['catalog_character_refs'].update({char: catalog[char] for char in sorted(set(visible)) if char in catalog})
    require(doc['progress'] == current['progress'], 'Existing checkpoint identities changed')
    return doc


def review_companions(doc):
    """Regenerate just the review banks, retaining all authored teaching material."""
    md, rendered = [], []
    for block in doc['sections']['blocks']:
        if block['kind'] != 'review_set':
            continue
        title = 'Vocabulary' if block['id'] == 'study-vocabulary' else 'Key expressions'
        md.extend(['## ' + title, ''])
        rendered.append('<h2>' + title + '</h2><section class="bank">')
        for item in block['items']:
            md.append(f'- {item["hanzi"]} ({item["pinyin"]}) — {item["meaning_en"]}')
            rendered.append('<div class="term"><span class="hanzi">' + html.escape(item['hanzi']) +
                            '</span> <span class="pinyin">(' + html.escape(item['pinyin']) +
                            ')</span> — ' + html.escape(item['meaning_en']))
            if item.get('usage_note'):
                md.append('  Study note: ' + item['usage_note'].replace('\n', ' '))
                rendered.append('<p class="muted">Study note: ' + html.escape(item['usage_note']) + '</p>')
            rendered.append('</div>')
        md.append('')
        rendered.append('</section>')
    return '\n'.join(md) + '\n', ''.join(rendered)


def replace_bank(text, replacement, markup):
    start = r'<h2>(?:Key expressions and vocabulary|Vocabulary|Key expressions)</h2>' if markup else r'^## (?:Key expressions and vocabulary|Vocabulary|Key expressions)\n'
    match = re.search(start, text, re.MULTILINE)
    require(match is not None, 'Missing companion review-bank heading')
    tail = r'<h2>(?!Vocabulary</h2>|Key expressions</h2>)' if markup else r'^## (?!Vocabulary\n|Key expressions\n)'
    end = re.search(tail, text[match.end():], re.MULTILINE)
    require(end is not None, 'Missing section after companion review bank')
    return text[:match.start()] + replacement + text[match.end() + end.start():]


def audit():
    manifest, rows = source_entries()
    catalog = json.loads((ROOT / 'public/data/catalog_ids.json').read_bytes())['characters']
    validator = load_module('conversational_validator', LESSONS.parent / 'core/validate_core.py')
    paths = {json.loads(p.read_bytes())['lesson_id']: p for p in (LESSONS / 'conversational').glob('*_LESSON_*/*.json')}
    require(set(paths) == set(manifest['assignments']) and len(paths) == 17, 'Topic lesson identities changed')
    curriculum = json.loads((LESSONS / 'curricula/CONVERSATIONAL_MANDARIN.json').read_bytes())
    validator.checks_curriculum(curriculum)
    placements = [p['lesson_id'] for s in curriculum['sections'] for u in s['units'] for p in u['placements']]
    require(set(placements) == set(paths), 'Every updated lesson must remain in the course')
    owners = {ident: lesson for lesson, ids in manifest['assignments'].items() for ident in ids}
    report = {'sourceFiles': manifest['source_files'], 'totals': {'vocabulary': 207, 'expressions': 610, 'entries': 817},
              'lessons': {}, 'entries': [], 'vocabularyLibraryCoverage': {}}
    writes = {}
    included = {}
    for lesson_id, path in sorted(paths.items()):
        current = json.loads(path.read_bytes())
        doc = update_lesson(current, set(manifest['assignments'][lesson_id]), rows, catalog)
        validator.checks_lesson(doc, catalog)
        for block in doc['sections']['blocks']:
            if block['kind'] == 'review_set':
                for item in block['items']:
                    ident = item['expression_id']
                    require(ident not in included, f'{ident}: duplicated course entry')
                    require(item == study_item(rows[ident]), f'{ident}: supplied study text changed')
                    expected_kind = 'new_vocabulary' if block['id'] == 'study-vocabulary' else 'new_expressions'
                    require(rows[ident]['kind'] == expected_kind, f'{ident}: source entry type changed')
                    included[ident] = lesson_id
        writes[path] = encoded(doc)
        md, rendered = review_companions(doc)
        for suffix, replacement, markup in (('.md', md, False), ('.html', rendered, True)):
            companion = path.with_suffix(suffix)
            writes[companion] = replace_bank(companion.read_text(encoding='utf-8'), replacement, markup).encode('utf-8')
        report['lessons'][lesson_id] = {'vocabulary': sum(rows[i]['kind'] == 'new_vocabulary' for i in manifest['assignments'][lesson_id]),
                                      'expressions': sum(rows[i]['kind'] == 'new_expressions' for i in manifest['assignments'][lesson_id]),
                                      'checkpointIdentitiesPreserved': True}
        editorial = path.parent / 'report.md'
        original = editorial.read_text(encoding='utf-8').split('\n## Final study edition', 1)[0].rstrip()
        counts = report['lessons'][lesson_id]
        writes[editorial] = (original + '\n\n## Final study edition — 2026-12-07\n\n'
            f'The review banks now contain {counts["vocabulary"]} vocabulary entries and '
            f'{counts["expressions"]} expressions from the owner-supplied final study JSONs. '
            'Source IDs, pinyin, meanings and notes are retained exactly, including entries without '
            'Vocabulary library records. The earlier coverage counts and CMX inventories above '
            'describe the historical editorial package, not the current study banks.\n\n'
            'Authored dialogues, grammar, practice questions, existing progress checkpoints and course '
            'placement are unchanged. Generated/checked by `scripts/import-conversational-final.py`; '
            'see `reports/conversational-final-import.json` for the complete checksum-bound source '
            'crosswalk and `reports/conversational-final-vocabulary.md` for missing-library coverage. '
            'Final study status is the source designation, not an independent linguistic certification.\n').encode('utf-8')
    require(included == owners, 'Course coverage does not match the complete final source inventory')
    # This is an exact-form inventory only. A matching spelling is not proof of
    # the same reading/sense, and library absence never excludes a course entry.
    words = [entry for entry in read_vocabulary()['entries'] if entry.get('entryKind') == 'word']
    word_index = {}
    for word in words:
        for form in {word.get('simplified'), word.get('traditional')} - {None, ''}:
            word_index.setdefault(form, []).append(word)
    missing = []
    for ident, row in rows.items():
        entry = {'entry_id': ident, 'source_file': row['file'], 'source_kind': row['kind'], 'lesson_id': owners[ident],
                 **{key: row[key] for key in ('hanzi', 'pinyin', 'meaning', 'first_heard', 'time_seconds', 'timestamp_precision')}}
        if row.get('notes'):
            entry['notes'] = row['notes']
        if row['kind'] == 'new_vocabulary':
            entry['exact_form_word_ids'] = [word['id'] for word in word_index.get(row['hanzi'], [])]
            if not entry['exact_form_word_ids']:
                missing.append(ident)
        report['entries'].append(entry)
    report['vocabularyLibraryCoverage'] = {'policy': 'Exact written-form word inventory only; no reading or sense equivalence claim.',
        'sourceVocabularyEntries': 207, 'withExactFormWord': 207 - len(missing),
        'withoutExactFormWord': len(missing), 'missingEntryIds': missing,
        'allMissingEntriesIncludedInCourse': True}
    report['checks'] = {'all817SourceIdsIncludedExactlyOnce': True, 'suppliedStudyTextAndNotesPreserved': True,
        'schemaAndCatalogValidationPassed': True, 'curriculumAndExistingProgressUnchanged': True,
        'runtimeVocabularyUntouched': True}
    lines = ['# Final Conversational Mandarin vocabulary coverage', '',
        'The course includes all 817 final entries: 207 source vocabulary entries and 610 expressions, '
        'distributed across the existing 17 topic lessons. Every source entry ID appears exactly once.', '',
        f'Of the 207 vocabulary entries, {207 - len(missing)} have an exact written-form word record in the '
        f'Vocabulary library and {len(missing)} do not. Every entry without a library word is included in '
        'its topic lesson’s **Vocabulary** section with the supplied pinyin and meaning. The source vocabulary '
        'category includes names, number/currency combinations and short constructions as well as words.', '',
        'This is a spelling inventory, not a reading or sense equivalence review. Library records, audio, '
        'HSK identities and meanings are unchanged. Existing topic dialogues, patterns, quizzes, course '
        'placements and progress checkpoints remain unchanged; their editorial wording is separate from '
        'the final study banks.', '',
        'Generated by `python scripts/import-conversational-final.py --write`. '
        'The [JSON audit](conversational-final-import.json) lists all 817 source tuples, lesson assignments, '
        'time anchors, notes, exact-form word IDs and source SHA-256 checksums. '
        'The [source guide](../importer/data/lessons/conversational-mandarin/README.md) explains regeneration.', '',
        '## Source vocabulary entries without an exact library word', '',
        '| Source ID | Hanzi | Supplied pinyin | Supplied meaning | Course lesson |',
        '| --- | --- | --- | --- | --- |']
    for ident in missing:
        row = rows[ident]
        cells = [ident, row['hanzi'], row['pinyin'], row['meaning'], owners[ident]]
        lines.append('| ' + ' | '.join(cell.replace('|', '\\|').replace('\n', ' ') for cell in cells) + ' |')
    writes[VOCABULARY_REPORT] = ('\n'.join(lines) + '\n').encode('utf-8')
    writes[LESSONS / 'lesson-cards.json'] = cards_document(card_counts(LESSONS))
    writes[REPORT] = encoded(report)
    return writes, report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    require(not (args.write and args.check), 'Choose --write or --check')
    writes, report = audit()
    changed = [path for path, raw in writes.items() if not path.exists() or path.read_bytes() != raw]
    if args.check:
        require(not changed, 'Stale outputs: ' + ', '.join(str(path.relative_to(ROOT)) for path in changed))
    if args.write:
        for path in changed:
            path.write_bytes(writes[path])
    print(f'17 topic lessons; 207 vocabulary + 610 expressions = 817 entries; '
          f'{report["vocabularyLibraryCoverage"]["withoutExactFormWord"]} vocabulary entries without an exact library word; '
          f'{len(changed)} files {"written" if args.write else "would change"}')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError) as error:
        sys.exit(f'INVALID: {error}')
