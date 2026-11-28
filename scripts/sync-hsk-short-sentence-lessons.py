"""Sync revised vocabulary example triples into exact recorded lesson copies.

Only matching HSK ID/headword/style examples change. Local lesson/example IDs,
teaching content, questions and progress identities remain exact.
"""
import argparse
import copy
import html
import importlib.util
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
LESSONS = ROOT / 'src/data/study_lessons/lessons'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    audit = json.loads((ROOT / 'reports/hsk-short-sentence-release.json').read_bytes())
    patches = {(c['id'], c['style']): c for c in audit['changes']}
    spec = importlib.util.spec_from_file_location('lesson_renderer', LESSONS.parent / 'core/generate_lesson.py')
    renderer = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(renderer)
    results = []
    for path in sorted(LESSONS.rglob('*_LESSON_*/*.json')):
        if 'legacy' in path.relative_to(LESSONS).parts:
            continue
        raw = path.read_bytes()
        original = json.loads(raw)
        doc = copy.deepcopy(original)
        matches = []
        for item in doc.get('sections', {}).get('vocabulary', {}).get('items', []):
            for ref in item.get('syllabus_refs', []):
                if ref['curriculum_id'] != 'hsk3-2025':
                    continue
                for ex in item.get('examples', []):
                    patch = patches.get((ref['entry_id'], ex['style']))
                    if not patch:
                        continue
                    assert item['hanzi'] == patch['headword']
                    fields = ('hanzi', 'pinyin', 'english')
                    assert any(all(ex[k] == patch[state][k] for k in fields) for state in ('before', 'after')), path
                    ex.update({k: patch['after'][k] for k in fields})
                    matches.append(patch)
        if not matches:
            continue
        updated_json = (json.dumps(doc, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
        if raw.count(b'\r\n') and raw.count(b'\r\n') == raw.count(b'\n'):
            updated_json = updated_json.replace(b'\n', b'\r\n')
        outputs = {path: (updated_json if doc != original else raw)}
        refs = doc.get('catalog_character_refs', {})
        for suffix in ('.html', '.md'):
            companion = path.with_suffix(suffix)
            text = companion.read_bytes().decode('utf-8')
            for patch in matches:
                before, after = patch['before'], patch['after']
                if suffix == '.html':
                    text = text.replace(renderer.pair(before['hanzi'], before['pinyin'], refs), renderer.pair(after['hanzi'], after['pinyin'], refs))
                    text = text.replace(html.escape(before['english']), html.escape(after['english']))
                else:
                    for k in ('hanzi', 'pinyin', 'english'):
                        text = text.replace(before[k], after[k])
                visible = html.unescape(re.sub(r'<[^>]+>', '', text)) if suffix == '.html' else text
                assert before['hanzi'] not in visible, f'Old sentence remains in {companion}'
            outputs[companion] = text.encode('utf-8')
        for destination, updated in outputs.items():
            if args.write:
                destination.write_bytes(updated)
            else:
                assert destination.read_bytes() == updated, destination
        results.append({'lesson': doc['lesson_id'], 'path': path.relative_to(ROOT).as_posix(),
                        'examples': [{'id': p['id'], 'style': p['style']} for p in matches]})
    report = {'schema_version': 'hsk-short-sentence-lesson-sync/1.0.0',
              'copied_examples': sum(len(r['examples']) for r in results), 'lessons': results,
              'lesson_question_and_progress_ids_preserved': True}
    report_path = ROOT / 'reports/hsk-short-sentence-lessons.json'
    if args.write:
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    else:
        assert json.loads(report_path.read_bytes()) == report
    print(json.dumps(report, ensure_ascii=True))


if __name__ == '__main__':
    main()
