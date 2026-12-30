"""Meaning-reference closure, exact provenance, unchanged records and portable checks."""
import copy
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import vocabulary_meaning_references as module
from vocabulary_store import read_vocabulary


class MeaningReferenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan = module.load_plan()
        cls.data = read_vocabulary()
        cls.ids = {e['id'] for e in cls.plan['entries']}
        cls.tokens = {e['id']: e['tokens'] for e in cls.data['entries'] if e['id'] in cls.ids}

    def test_explicit_form_pairs_keep_exact_unicode_and_source_reading(self):
        text = 'see 恆星系|恒星系[heng2 xing1 xi4]; used in 岇𡾻 (ángcáng)'
        refs = module.references(text)
        self.assertEqual(refs[0]['forms'], ['恆星系', '恒星系'])
        self.assertEqual(refs[0]['reading'], 'heng2 xing1 xi4')
        self.assertEqual(refs[1]['forms'], ['岇𡾻'])
        for ref in refs:
            self.assertEqual(text[ref['start']:ref['end']], ref['text'])
        self.assertEqual(module.references('used in T裇[T xu4]')[0]['forms'], ['T裇'])

    def test_dictionary_reference_discovery_reaches_a_fixed_point(self):
        dictionary = {
            '甲乙': [{'traditional': '甲乙', 'simplified': '甲乙', 'numberedPinyin': 'jia3 yi3',
                    'meanings': ['see 丙丁[bing3 ding1]'], 'sourceEntry': 'first'}],
            '丙丁': [{'traditional': '丙丁', 'simplified': '丙丁', 'numberedPinyin': 'bing3 ding1',
                    'meanings': ['see 甲乙[jia3 yi3]'], 'sourceEntry': 'second'}]}
        rows, absent, _ = module.dictionary_closure([{'owner': 'test', 'field': 'meaning', 'text': 'see 甲乙[jia3 yi3]'}], set(), dictionary)
        self.assertEqual([r['sourceEntry'] for r in rows], ['first', 'second'])
        self.assertEqual(absent, set())

    def test_example_is_an_actual_word_with_its_own_sourced_reading(self):
        entry = next(e for e in self.data['entries'] if e['id'] in self.ids and e['simplified'] == '恒星系')
        self.assertEqual(entry['traditional'], '恆星系')
        self.assertEqual(entry['pinyinDisplay'], 'héng xīng xì')
        self.assertEqual(entry['meanings'], ['stellar system', 'galaxy'])
        self.assertEqual(entry['entryKind'], 'word')
        self.assertEqual(''.join(t['text'] for t in entry['tokens']), '恒星系')
        self.assertIsNone(entry['hskLevel'])
        self.assertIsNone(entry['audio'])

    def test_import_only_appends_and_preserves_every_existing_field(self):
        # Replay the historical initial import independently of subsequent batches;
        # a replay over the current library must preserve later records in place.
        initial_ids = self.ids | set(self.plan['baselineIds'])
        initial = {**self.data, 'entries': [e for e in self.data['entries'] if e['id'] in initial_ids]}
        baseline = {**initial, 'entries': [e for e in initial['entries'] if e['id'] not in self.ids]}
        before = copy.deepcopy(baseline)
        updated = module.apply(baseline, self.plan, self.tokens)
        self.assertEqual(updated, initial)
        self.assertEqual(baseline, before)
        self.assertEqual(updated['entries'][:len(before['entries'])], before['entries'])
        self.assertEqual(module.apply(updated, self.plan, self.tokens), updated)
        self.assertEqual(module.apply(self.data, self.plan, self.tokens), self.data)
        one = next(e for e in self.data['entries'] if e['id'] in self.ids)
        changed = {'entries': [copy.deepcopy(one)]}
        changed['entries'][0]['meanings'] = ['unreviewed replacement']
        with self.assertRaisesRegex(ValueError, 'Changed imported reference word'):
            module.apply(changed, {'entries': [next(e for e in self.plan['entries'] if e['id'] == one['id'])]}, self.tokens)

    def test_full_runtime_coverage_and_no_new_unreviewed_target(self):
        report = module.audit(self.data, self.plan)
        self.assertEqual(report['missingReferences'], [])
        self.assertGreater(report['resolvedOccurrences'], 1000)
        changed = {'entries': self.data['entries'] + [{'id': 'new-source', 'entryKind': 'word',
                    'simplified': '测试', 'traditional': None, 'meanings': ['see 未收錄的測試詞[wei4 shou1 lu4 de5 ce4 shi4 ci2]']}]}
        with self.assertRaisesRegex(ValueError, 'Uncovered multi-character'):
            module.audit(changed, self.plan)
        changed['entries'][-1]['meanings'] = ['see 恒星系[heng3 xing1 xi4]']
        with self.assertRaisesRegex(ValueError, 'Uncovered source-attested word reading'):
            module.audit(changed, self.plan)

    def test_exact_fallback_font_bytes_and_declarations_are_bound_to_this_selection(self):
        manifest = module.font_assets()
        self.assertGreater(len(manifest['chunks']), 0)
        self.assertEqual(sum(len(chunk['codepoints']) for chunk in manifest['chunks']), 821)

    def test_unattested_readings_and_definitions_are_explicit_and_never_composed(self):
        entries = [e for e in self.data['entries'] if e['id'] in self.ids]
        missing = [e for e in entries if not e['pinyinDisplay']]
        self.assertGreater(len(missing), 0)
        for entry in missing:
            self.assertEqual(entry['tokens'], [])
            self.assertIsNone(entry['audio'])
        unknown = [e for e in entries if e['studyMetadata']['meaningSource'].get('definition_status') == 'definition-unrecorded']
        self.assertGreater(len(unknown), 0)
        for entry in unknown:
            self.assertIn('does not record an independent English definition', entry['meanings'][0])

    def test_review_and_report_have_the_same_fingerprint_in_both_checkout_styles(self):
        lf = module.canonical(module.PLAN.read_bytes())
        expected = module.audit(self.data, self.plan)
        with tempfile.TemporaryDirectory() as name:
            path = Path(name) / 'plan.json'
            for raw in (lf, lf.replace(b'\n', b'\r\n')):
                path.write_bytes(raw)
                plan = module.load_plan(path)
                self.assertEqual(plan, self.plan)
                with patch.object(module, 'PLAN', path):
                    self.assertEqual(module.audit(self.data, plan), expected)
            changed = copy.deepcopy(self.plan)
            changed['dictionary']['sha256'] = '0' * 64
            path.write_bytes(module.encoded(changed))
            with self.assertRaisesRegex(ValueError, 'exact-byte dictionary source'):
                module.load_plan(path)
        self.assertEqual(module.canonical(module.REPORT.read_bytes()), module.encoded(expected))
        self.assertNotEqual(module.canonical(lf.replace('恆星系'.encode(), '恒星系'.encode())), lf)


if __name__ == '__main__':
    unittest.main()
