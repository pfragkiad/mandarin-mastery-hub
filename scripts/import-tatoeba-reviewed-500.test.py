"""Check returned Pass membership, source preservation and annotation corrections."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

from vocabulary_store import read_vocabulary

spec = importlib.util.spec_from_file_location('publish_500', Path(__file__).with_name('import-tatoeba-reviewed-500.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ReviewedPassTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.reviewed, cls.application, cls.candidates = module.load_inputs()
        cls.examples = module.examples(cls.reviewed, cls.application, cls.candidates)
        cls.current = read_vocabulary()
        cls.before = copy.deepcopy(cls.current)
        for entry in cls.before['entries']:
            entry['examples'] = [x for x in entry['examples'] if x['id'] not in cls.examples]

    def test_exact_445_passes_and_55_holds(self):
        self.assertEqual(len(self.examples), 445)
        ids = {x['id'] for e in self.current['entries'] for x in e['examples']}
        self.assertEqual(len(self.reviewed), 500)
        for row in self.reviewed:
            self.assertEqual(row['id'] in ids, row['reviewer_status'] == 'Pass')
        self.assertEqual(module.apply(self.before, self.examples, self.reviewed, self.candidates), self.current)
        self.assertEqual(module.apply(self.current, self.examples, self.reviewed, self.candidates), self.current)

    def test_original_chinese_english_and_target_identity_unchanged(self):
        for row in self.reviewed:
            if row['id'] not in self.examples:
                continue
            example = self.examples[row['id']]
            self.assertEqual(example['simplified'], row['sentence'])
            self.assertEqual(example['english'], row['translation'])
            self.assertEqual(example['pinyinDisplay'], self.application['decisions'][row['id']]['pinyin'])
            self.assertEqual(example['sourceReference']['chinese']['id'], int(row['chinese_source_id']))
            self.assertEqual(example['sourceReference']['english']['id'], int(row['english_source_id']))
            self.assertEqual(example['sourceReference']['review']['bindingSha256'], row['binding_sha256'])
            self.assertIsNone(example['audio'])
            if example['tokens']:
                self.assertEqual(''.join(t['text'] for t in example['tokens']), example['simplified'])

    def test_lexical_fields_other_examples_and_recordings_preserved(self):
        updated = module.apply(self.before, self.examples, self.reviewed, self.candidates)
        for before, after in zip(self.before['entries'], updated['entries']):
            self.assertEqual({k: v for k, v in before.items() if k != 'examples'}, {k: v for k, v in after.items() if k != 'examples'})
            self.assertEqual(before['examples'], [x for x in after['examples'] if x['id'] not in self.examples])
        enriched = copy.deepcopy(updated)
        example = next(x for e in enriched['entries'] for x in e['examples'] if x['id'] in self.examples)
        example['audio'] = {'url': 'https://example.test/later-recording.mp3'}
        self.assertEqual(module.apply(enriched, self.examples, self.reviewed, self.candidates), enriched)

    def test_remaining_polyphone_is_corrected_without_rewriting_source(self):
        stay = next(row for row in self.reviewed if '一整天待在床上' in row['sentence'])
        self.assertIn('dài', stay['reviewer_proposed_pinyin'])
        self.assertIn('dāi', self.examples[stay['id']]['pinyinDisplay'])
        corrections = [d for d in self.application['decisions'].values() if d['pinyin'] != d['returned_pinyin']]
        self.assertEqual(len(corrections), 2)

    def test_publication_audit_and_source_mirrors_are_current(self):
        updated, raw, audit = module.generate(self.current)
        self.assertEqual(updated, self.current)
        self.assertEqual(module.REPORT.read_bytes(), raw)
        self.assertEqual(audit['runtimeTatoebaExamples'], 1079)
        self.assertEqual(len(audit['unpairedTokenIds']), 6)
        index = json.loads((module.ROOT / 'src/data/vocabulary/index.json').read_bytes())
        for name in index['parts']:
            self.assertEqual((module.ROOT / 'src/data/vocabulary' / name).read_bytes(), (module.ROOT / 'public/data/vocabulary' / name).read_bytes())


if __name__ == '__main__':
    unittest.main()
