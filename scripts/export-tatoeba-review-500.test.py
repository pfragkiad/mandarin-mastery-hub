"""Check 500 novel source/target bindings, review blanks and complete split files."""
import copy
import csv
import importlib.util
import io
import json
from pathlib import Path
import unittest
from unittest.mock import patch

from vocabulary_store import read_vocabulary

spec = importlib.util.spec_from_file_location('review_500', Path(__file__).with_name('export-tatoeba-review-500.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def rows(raw, delimiter='\t'):
    return list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig')), delimiter=delimiter))


class Review500Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.outputs, cls.summary = module.generate()
        cls.rows = rows(cls.outputs[module.OUTPUT / 'review.tsv'])
        cls.current = read_vocabulary()

    def test_exact_500_new_distinct_examples_and_word_records(self):
        self.assertEqual(len(self.rows), 500)
        for key in ('id', 'entry_id', 'sentence', 'chinese_source_id'):
            self.assertEqual(len({r[key] for r in self.rows}), 500)
        current_texts = {x['simplified'] for e in self.current['entries'] for x in e['examples']}
        published = set(json.loads((module.OUTPUT / 'import.json').read_bytes())['acceptedIds'])
        self.assertEqual(current_texts & {r['sentence'] for r in self.rows}, {r['sentence'] for r in self.rows if r['id'] in published})
        current_ids = {x['id'] for e in self.current['entries'] for x in e['examples']}
        self.assertEqual(current_ids & {r['id'] for r in self.rows}, published)

    def test_new_shared_corpus_words_have_priority(self):
        ids = set(json.loads(module.EXPANSION.read_bytes())['wordRecordIds'])
        priority = [r['entry_id'] in ids for r in self.rows]
        self.assertEqual(sum(priority), 258)
        self.assertEqual(priority, sorted(priority, reverse=True))

    def test_source_reference_and_review_scope_preserved(self):
        pools, _ = module.load_pools()
        by_id = {r['candidate']['id']: r for r in pools}
        for row in self.rows:
            candidate = by_id[row['id']]['candidate']
            self.assertEqual(row['sentence'], candidate['chinese']['text'])
            self.assertEqual(row['translation'], candidate['english']['text'])
            self.assertEqual(row['entry_id'], candidate['entry_id'])
            self.assertEqual(row['binding_sha256'], module.sha(module.base.canonical(candidate)))
            self.assertEqual(row['chinese_source_url'], candidate['chinese']['url'])
            self.assertEqual(row['english_source_url'], candidate['english']['url'])
            self.assertEqual(row['license'], 'CC BY 2.0 FR')
            self.assertEqual(row['spoken_origin_verified'], 'false')
            self.assertIn('not_fully_reviewed', row['ai_pinyin_review_scope'])
            self.assertEqual(row['ai_text_assessment'], 'needs_review')
            for key, value in row.items():
                if key.startswith('reviewer_'):
                    self.assertEqual(value, '')

    def test_csv_and_five_parts_reconstruct_the_same_rows(self):
        self.assertEqual(rows(self.outputs[module.OUTPUT / 'review.csv'], ','), self.rows)
        combined = []
        for i in range(1, 6):
            part = rows(self.outputs[module.OUTPUT / 'parts' / f'review-{i:02}.tsv'])
            self.assertEqual(len(part), 100)
            combined.extend(part)
        self.assertEqual(combined, self.rows)
        for path, raw in self.outputs.items():
            self.assertEqual(path.read_bytes(), raw)

    def test_changed_target_reading_fails_closed(self):
        changed = copy.deepcopy(self.current)
        identity = self.rows[0]['entry_id']
        next(e for e in changed['entries'] if e['id'] == identity)['pinyinDisplay'] = 'changed'
        with patch.object(module, 'read_vocabulary', return_value=changed):
            with self.assertRaisesRegex(ValueError, 'Changed current target context'):
                module.generate()


if __name__ == '__main__':
    unittest.main()
