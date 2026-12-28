"""Exact shared-corpus selection, dictionary identity, null HSK/audio and safe replay."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

from vocabulary_store import read_vocabulary

spec = importlib.util.spec_from_file_location('shared_words', Path(__file__).with_name('import-shared-spoken-words.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class SharedWordTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan = module.load_plan()
        cls.planned = module.planned_entries(cls.plan)
        cls.current = read_vocabulary()
        cls.ids = {e['id'] for e in cls.planned}
        # Reconstruct this frozen import's original baseline. Later reference-word
        # additions belong to a separate append-only import, tested by full replay below.
        cls.baseline_ids = set(cls.plan['baseline']['entryIds'])
        cls.before = copy.deepcopy(cls.current)
        cls.before['entries'] = [e for e in cls.before['entries'] if e['id'] in cls.baseline_ids]

    def test_exact_missing_selection_and_original_order(self):
        self.assertEqual(len(self.plan['forms']), 1176)
        self.assertEqual(len(self.planned), 1412)
        self.assertEqual(len(self.ids), 1412)
        self.assertEqual([e['id'] for e in self.before['entries']], self.plan['baseline']['entryIds'])
        previous = {f for e in self.before['entries'] if e.get('entryKind') == 'word' for f in (e['simplified'], e.get('traditional')) if f}
        for row in self.plan['forms']:
            self.assertNotIn(row['form'], previous)
            self.assertLessEqual(row['subtlex']['rank'], 10000)
            self.assertLessEqual(row['chipola']['rank'], 10000)

    def test_existing_records_preserved_and_replay_retains_enrichment(self):
        updated = module.apply(self.before, self.planned)
        self.assertEqual([e['id'] for e in updated['entries']], [e['id'] for e in self.current['entries'] if e['id'] in self.baseline_ids | self.ids])
        self.assertEqual(updated['entries'][:len(self.before['entries'])], self.before['entries'])
        self.assertEqual(module.apply(updated, self.planned), updated)
        self.assertEqual(module.apply(self.current, self.planned), self.current)
        enriched = copy.deepcopy(updated)
        entry = next(e for e in enriched['entries'] if e['id'] in self.ids)
        entry['examples'] = [{'id': 'later-example'}]
        entry['audio'] = {'url': 'https://example.test/recording.mp3'}
        self.assertEqual(module.apply(enriched, self.planned), enriched)

    def test_dictionary_glosses_readings_and_attribution_are_exact(self):
        source = {(d['traditional'], d['simplified'], d['numberedPinyin']): d for row in self.plan['forms'] for d in row['dictionary']}
        for entry in self.planned:
            evidence = entry['studyMetadata']['meaningSource']
            key = (entry['traditional'], entry['simplified'], evidence['source_numbered_pinyin'])
            original = source[key]
            self.assertEqual(entry['meanings'], original['meanings'])
            self.assertEqual(evidence['source_entry'], original['sourceEntry'])
            self.assertEqual(evidence['license'], 'CC BY-SA 4.0')
            self.assertEqual(entry['pinyinDisplay'], module.numbered_pinyin(original['numberedPinyin']))
            self.assertIsNone(entry['hskLevel'])
            self.assertIsNone(entry['hsk_index'])
            self.assertIsNone(entry['hskSource'])
            self.assertIsNone(entry['partOfSpeech'])
            self.assertIsNone(entry['audio'])
            self.assertEqual(entry['examples'], [])
            self.assertEqual(entry['entryKind'], 'word')
            self.assertEqual(entry['contentStatus'], 'draft')
            if entry['tokens']:
                self.assertEqual(''.join(t['text'] for t in entry['tokens']), entry['simplified'])
                self.assertTrue(all(not t['reviewed'] for t in entry['tokens']))

    def test_changed_lexical_content_is_not_overwritten(self):
        changed = copy.deepcopy(self.current)
        next(e for e in changed['entries'] if e['id'] in self.ids)['meanings'] = ['unreviewed replacement']
        with self.assertRaisesRegex(ValueError, 'Changed imported lexical record'):
            module.apply(changed, self.planned)

    def test_number_conversion_does_not_infer_sandhi_or_new_readings(self):
        self.assertEqual(module.numbered_pinyin('yi1 ge4'), 'yī gè')
        self.assertEqual(module.numbered_pinyin('nu:3 Lu:4 shui3'), 'nǚ Lǜ shuǐ')
        self.assertEqual(module.numbered_pinyin('shang4 hai3 de5'), 'shàng hǎi de')
        self.assertEqual(module.numbered_pinyin('shi4 r5'), 'shì r')
        self.assertEqual(module.numbered_pinyin('ng2'), 'ńg')
        with self.assertRaises(ValueError):
            module.numbered_pinyin('unknown')

    def test_published_audit_is_current(self):
        self.assertEqual(module.REPORT.read_bytes(), module.encoded(module.audit(self.plan, self.planned)))


if __name__ == '__main__':
    unittest.main()
