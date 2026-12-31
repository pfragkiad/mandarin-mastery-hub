#!/usr/bin/env python3
"""Validate and import the independent Measure Words lesson package.

Audit by default; --write copies the exact package bytes only after every check passes,
then regenerates the lesson cards, summaries, character references and public copies.
Build the package with build-measure-words-lesson.py. Requires jsonschema.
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
PACKAGE = 'Mandarin_Grammar_Lesson_Measure_Words_v1.0.0_taxonomy-v2.0.0.zip'
PACKAGE_SHA = '27e50118f7e24887b67aa3b2ba88e2961ba28d13999f078236d7ddc7f8d36a39'
STEM = 'GRAMMAR_LESSON_MEASURE_WORDS'
DIRECTORY = LESSONS / 'independent' / STEM

sys.path[:0] = [str(CORE), str(ROOT / 'scripts')]
import lesson_cards
import validate_core


def load_script(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_').replace('.', '_'), ROOT / 'scripts' / f'{name}.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


h = load_script('import-lessons-v3.4.0')


def audit():
    raw = (ROOT / 'importer/data/lessons' / PACKAGE).read_bytes()
    h.require(h.sha(raw) == PACKAGE_SHA, f'{PACKAGE}: source checksum mismatch')
    package = h.read_zip(raw)
    member = f'independent/{STEM}.zip'
    h.require(set(package) == {'README.md', member}, 'unexpected package members')
    files = h.read_zip(package[member])
    h.require(set(files) == {f'{STEM}.json', f'{STEM}.html', f'{STEM}.md', 'report.md'}, f'{STEM}: four-file contract failed')

    doc = json.loads(files[f'{STEM}.json'])
    h.require((doc['lesson_id'], doc['schema_version']) == ('grammar-measure-words', 'mandarin-general-lesson/3.4.0'),
              f'{STEM}: unexpected lesson identity or format')
    catalog = json.loads((ROOT / 'public/data/catalog_ids.json').read_bytes())['characters']
    validate_core.checks_lesson(doc, catalog)

    blocks = doc['sections']['blocks']
    sets = [b for b in blocks if b['kind'] == 'review_set']
    entry_ids = [item['expression_id'] for b in sets for item in b['items']]
    h.require(len(entry_ids) == len(set(entry_ids)), f'{STEM}: duplicate expression_id')
    labels = [{item.get('usage_label') for item in b['items']} for b in sets]
    h.require(all(len(found) == 1 and all(found) for found in labels), f'{STEM}: an entry group has no single recorded name')

    current = DIRECTORY / f'{STEM}.json'
    if current.exists():
        # Learner progress is saved against these identities.
        h.require(h.progress_identity(doc) == h.progress_identity(json.loads(current.read_bytes())), f'{STEM}: checkpoint identities changed')

    report = {
        'source': {'file': PACKAGE, 'sha256': PACKAGE_SHA},
        'checks': {
            'schemaAndCatalogueReferencesValidated': True,
            'entries': len(entry_ids),
            'namedEntryGroups': len(sets),
            'threeLinePatterns': sum(b['kind'] == 'grammar_pattern' for b in blocks),
            'practiceQuestions': len(doc['sections']['practice']['questions']),
            'checkpointIdentitiesPreserved': True,
        },
        'lesson': {
            'lesson_id': doc['lesson_id'],
            'directory': DIRECTORY.relative_to(ROOT).as_posix(),
            'schema_version': doc['schema_version'],
            'nestedSha256': h.sha(package[member]),
            'files': {name: h.sha(data) for name, data in files.items()},
        },
    }
    return report, {DIRECTORY / name: data for name, data in files.items()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='install the validated files and regenerate derived lesson data')
    parser.add_argument('--report', type=Path, help='write the JSON audit report to this path')
    args = parser.parse_args()
    report, writes = audit()
    if args.write:
        DIRECTORY.mkdir(parents=True, exist_ok=True)
        for path, data in writes.items():
            path.write_bytes(data)
        (LESSONS / 'lesson-cards.json').write_bytes(lesson_cards.cards_document(lesson_cards.card_counts(LESSONS)))
        sys.argv = sys.argv[:1]  # the summaries generator parses its own arguments
        load_script('generate-lesson-summaries').main()
        load_script('sync-public-data').sync_lessons()
    if args.report:
        args.report.write_bytes((json.dumps(report, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
    print(json.dumps(report['checks'], indent=2))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError) as err:
        print(f'INVALID: {err}', file=sys.stderr)
        sys.exit(1)
