#!/usr/bin/env python3
"""Validate and import the HSK Level 4 lesson package (60 lessons, 1,000 words).

Audit by default; --write applies only after the complete handoff passes.
"""
import argparse
import importlib.util
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
CORE = ROOT / 'src/data/study_lessons/core'
LESSONS = CORE.parent / 'lessons'
SOURCES = ROOT / 'importer/data/lessons'

spec_h = importlib.util.spec_from_file_location('release_helpers', Path(__file__).with_name('import-lessons-v3.4.0.py'))
h = importlib.util.module_from_spec(spec_h)
spec_h.loader.exec_module(h)

sys.path.insert(0, str(CORE))
import validate_core

LEVEL4_ZIP = 'Mandarin_HSK_Level4_Lessons_v3.6.1_taxonomy-v2.0.0_vocab-v1.1.2.zip'
LEVEL4_SHA = '5992b60e19cbbebc96f8818549f776dd1b26102a081bb7c34dc19a911460fb40'


def audit():
    zip_path = SOURCES / LEVEL4_ZIP
    raw = zip_path.read_bytes()
    h.require(h.sha(raw) == LEVEL4_SHA, f'{LEVEL4_ZIP}: source checksum mismatch')
    pkg = h.read_zip(raw)

    entries = h.read_vocabulary()['entries']
    by_id = {e['hsk_index']: e for e in entries if e.get('hsk_index')}
    catalog = json.loads((ROOT / 'public/data/catalog_ids.json').read_bytes())['characters']

    members = sorted(n for n in pkg if n.startswith('hsk3/level4/') and n.endswith('.zip'))
    h.require(len(members) == 60, f'Expected 60 Level 4 lesson ZIPs, found {len(members)}')

    writes = {}
    docs = {}
    bindings = 0
    pattern_total = 0
    introduced_ids = set()
    lesson_report = {}

    for member in members:
        stem = Path(member).stem
        directory = LESSONS / 'hsk3/level4' / stem
        files = h.read_zip(pkg[member])
        h.require(set(files) == {stem + '.json', stem + '.html', stem + '.md', 'report.md'}, f'{stem}: four-file contract failed')
        doc = json.loads(files[stem + '.json'])
        h.require(doc['schema_version'] == 'mandarin-topic-lesson/3.4.0', f'{stem}: expected mandarin-topic-lesson/3.4.0')

        for item in validate_core.each_dict(doc):
            for ref in item.get('syllabus_refs', []):
                current = by_id.get(ref['entry_id'])
                h.require(current and (current['simplified'], current['pinyinDisplay']) == (item['hanzi'], item['pinyin']),
                          f'{doc["lesson_id"]}: non-current or mismatched reference {ref["entry_id"]} ({item["hanzi"]})')

        validate_core.checks_lesson(doc, catalog)
        bindings += h.check_words(doc, entries, validate_core.each_dict)

        for item in doc['sections']['vocabulary']['items']:
            if item['learning_role'] == 'introduced':
                for ref in item['syllabus_refs']:
                    eid = ref['entry_id']
                    h.require(1001 <= eid <= 2000, f'{stem}: introduced entry_id {eid} not in HSK 4 (1001-2000)')
                    h.require(eid not in introduced_ids, f'{stem}: duplicate introduced entry_id {eid}')
                    introduced_ids.add(eid)

        rows = doc['sections']['teaching_plan']['patterns']
        h.require(all(p.get('pattern_hanzi') and p.get('pattern_pinyin') and p.get('pattern_pseudo_translation') for p in rows),
                  f'{stem}: incomplete three-line pattern')
        pattern_total += len(rows)
        h.require(doc['lesson_id'] not in docs, f'Duplicate lesson_id {doc["lesson_id"]}')
        docs[doc['lesson_id']] = doc
        writes.update({directory / name: data for name, data in files.items()})
        lesson_report[doc['lesson_id']] = {
            'directory': directory.relative_to(ROOT).as_posix(),
            'schema_version': doc['schema_version'],
            'nestedSha256': h.sha(pkg[member]),
            'files': {name: h.sha(data) for name, data in files.items()},
            'patterns': len(rows),
        }

    h.require(introduced_ids == set(range(1001, 2001)), f'Expected all 1000 HSK 4 IDs (1001-2000), got {len(introduced_ids)}')

    curr_raw = pkg['curricula/HSK3_2025_LEVEL1_TO_LEVEL4.json']
    curr_doc = json.loads(curr_raw)
    validate_core.checks_curriculum(curr_doc)
    l4_sections = [s for s in curr_doc['sections'] if s.get('section_id') == 'hsk3-level-4']
    h.require(len(l4_sections) == 1, 'Expected hsk3-level-4 section in curriculum')
    l4_placements = [p for u in l4_sections[0]['units'] for p in u['placements']]
    h.require({p['lesson_id'] for p in l4_placements} == set(docs), 'Curriculum Level 4 placements do not match 60 lessons')

    retained = {json.loads(p.read_bytes())['lesson_id']: json.loads(p.read_bytes())
                for p in LESSONS.rglob('*_LESSON_*/*.json') if 'legacy' not in p.relative_to(LESSONS).parts}
    retained.update(docs)
    for section in curr_doc['sections']:
        for unit in section['units']:
            for placement in unit['placements']:
                lesson = retained[placement['lesson_id']]
                items = lesson.get('sections', {}).get('vocabulary', {}).get('items', [])
                for role in ('introduced', 'reviewed'):
                    expected = {r['entry_id'] for item in items if item.get('learning_role') == role
                                for r in item.get('syllabus_refs', []) if r['curriculum_id'] == curr_doc['curriculum_id']}
                    key = f'{role}_syllabus_entry_ids'
                    h.require(set(placement[key]) == expected,
                              f'{placement["lesson_id"]}: non-current {role} curriculum IDs')

    writes[LESSONS / 'curricula/HSK3_2025_LEVEL1.json'] = (json.dumps(curr_doc, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    writes[LESSONS / 'hsk3/level4/PACKAGE_README.md'] = pkg['README.md']

    existing_cards = json.loads((LESSONS / 'lesson-cards.json').read_bytes())['lessons']
    for ident, doc in docs.items():
        existing_cards[ident] = h.counts_of(doc)
    writes[LESSONS / 'lesson-cards.json'] = h.cards_document(existing_cards)

    report = {
        'source': {'file': LEVEL4_ZIP, 'sha256': LEVEL4_SHA},
        'checks': {
            'level4LessonsValidated': len(docs),
            'introducedHsk4Entries': len(introduced_ids),
            'exactHskWordBindingsMatched': bindings,
            'threeLinePatterns': pattern_total,
            'curriculumValidated': True,
            'currentOfficialIdsOnly': True,
        },
        'lessons': lesson_report,
    }
    return report, writes


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--write', action='store_true', help='Write validated Level 4 files into src/data/study_lessons/')
    ap.add_argument('--report', type=Path, help='Write JSON audit report to this path')
    args = ap.parse_args()
    report, writes = audit()
    if args.write:
        for path, data in writes.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report['checks'], indent=2))


if __name__ == '__main__':
    main()
