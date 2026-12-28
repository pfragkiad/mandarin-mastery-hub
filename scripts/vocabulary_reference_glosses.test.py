"""Exact identity/source guards, real record application, replay and checkout portability."""
import copy
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import vocabulary_reference_glosses as module
from vocabulary_store import read_vocabulary


class ReferenceGlossTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.review = module.load_review()
        cls.current = read_vocabulary()
        cls.rows = {r['identity']['id']: r for r in cls.review['rows']}

    def original_data(self):
        original = copy.deepcopy(self.current)
        for entry in original['entries']:
            if entry['id'] in self.rows:
                entry['meanings'] = self.rows[entry['id']]['originalMeanings']
        return original

    def test_only_reviewed_meanings_change_and_replay_is_idempotent(self):
        original = self.original_data()
        updated = module.apply(original, self.review)
        self.assertEqual(updated, self.current)
        self.assertEqual(module.apply(updated, self.review), updated)
        self.assertEqual([e['id'] for e in original['entries']], [e['id'] for e in updated['entries']])
        for before, after in zip(original['entries'], updated['entries']):
            row = self.rows.get(before['id'])
            if row:
                self.assertEqual(after['meanings'], module.prefixed_meanings(row))
                self.assertEqual(after['meanings'][-len(before['meanings']):], before['meanings'])
            self.assertEqual({k: v for k, v in before.items() if k != 'meanings'},
                             {k: v for k, v in after.items() if k != 'meanings'})
        self.assertEqual(module.apply(original, self.review), updated)  # input not mutated

    def test_source_reference_and_reading_mismatches_fail_closed(self):
        star = next(e for e in self.current['entries'] if e['simplified'] == '星系')
        review = {'rows': [self.rows[star['id']]]}
        for field, value in [('pinyinDisplay', 'xīngjì'), ('traditional', '恒星系'), ('entryKind', 'phrase'),
                             ('meanings', ['some other translation'])]:
            data = {'entries': [copy.deepcopy(star)]}
            entry = data['entries'][0]
            entry[field] = value
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, 'Changed reviewed'):
                module.apply(data, review)
        data = {'entries': [copy.deepcopy(star)]}
        entry = data['entries'][0]
        entry['studyMetadata']['meaningSource']['source_entry'] += ' '
        with self.assertRaisesRegex(ValueError, 'Changed reviewed vocabulary identity'):
            module.apply(data, review)

    def test_known_bad_senses_and_compound_scopes(self):
        entries = self.current['entries']
        by_form = lambda form: next(e for e in entries if e['simplified'] == form)
        self.assertEqual(by_form('星系')['meanings'], ['galaxy', 'see 恆星系|恒星系[heng2 xing1 xi4]'])
        self.assertEqual(by_form('凤凰')['meanings'][0], 'phoenix')
        self.assertEqual(by_form('温泉')['meanings'][0], 'hot spring')
        self.assertEqual(by_form('运河')['meanings'][0], 'canal')
        self.assertTrue(by_form('亩')['meanings'][0].endswith('1/15 hectare (about 667 square meters)'))
        for row in self.review['rows']:
            if row['originalMeanings'][0].startswith('used in') and row['identity']['simplified'] not in {'恶', '倔', '遛'}:
                self.assertTrue(all(p['scope'].startswith('(in ') for p in row['prefixes']))
        for form, reading in [('乐', 'lào'), ('绿', 'lù')]:
            entry = next(e for e in entries if e['simplified'] == form and e['pinyinDisplay'] == reading)
            self.assertNotIn(entry['id'], self.rows)
            self.assertTrue(entry['meanings'][0].startswith('used in'))

    def test_base_import_replay_only_unwraps_the_exact_reviewed_prefix(self):
        entry = next(e for e in self.current['entries'] if e['simplified'] == '星系')
        original = self.rows[entry['id']]['originalMeanings']
        self.assertEqual(module.original_meanings(entry, self.rows), original)
        changed = copy.deepcopy(entry)
        changed['meanings'][0] = 'invented prefix'
        self.assertEqual(module.original_meanings(changed, self.rows), changed['meanings'])
        self.assertNotEqual(module.original_meanings(changed, self.rows), original)
        changed = copy.deepcopy(entry)
        changed['pinyinDisplay'] = 'another reading'
        self.assertEqual(module.original_meanings(changed, self.rows), changed['meanings'])

    def test_inventory_leaves_no_unaccounted_reference_only_words(self):
        report = module.audit(self.current, self.review)
        self.assertEqual(report['referenceOnlyRecordsReviewed'], 168)
        self.assertEqual(report['prependedRecords'], 73)
        extra = copy.deepcopy(self.current)
        entry = copy.deepcopy(next(e for e in extra['entries'] if e['simplified'] == '星系'))
        entry.update(id='unreviewed-record', meanings=['see 恆星系|恒星系[heng2 xing1 xi4]'])
        extra['entries'].append(entry)
        with self.assertRaisesRegex(ValueError, 'inventory changed'):
            module.audit(extra, self.review)

    def test_review_and_report_are_portable_across_lf_crlf(self):
        lf = module.canonical_bytes(module.REVIEW.read_bytes())
        original = {'entries': [e for e in self.current['entries'] if e['id'] in self.rows]}
        expected = module.apply(original, self.review)
        report = module.audit(self.current, self.review)
        with tempfile.TemporaryDirectory() as name:
            path = Path(name) / 'review.json'
            for raw in (lf, lf.replace(b'\n', b'\r\n')):
                path.write_bytes(raw)
                review = module.load_review(path)
                self.assertEqual(review, self.review)
                self.assertEqual(module.apply(original, review), expected)
                self.assertEqual(module.canonical_bytes(raw), lf)
                with patch.object(module, 'REVIEW', path):
                    self.assertEqual(module.audit(self.current, review), report)
        # Unicode identities, meaningful whitespace and ordering remain fingerprint-significant.
        for different in (lf.replace('星系'.encode(), '星係'.encode()), lf.replace(b'galaxy', b'galaxy ')):
            self.assertNotEqual(module.canonical_bytes(different), lf)
        self.assertEqual(module.canonical_bytes(module.REPORT.read_bytes()), module.encode(module.audit(self.current, self.review)))

    def test_dictionary_bytes_and_exact_glosses_cannot_be_substituted(self):
        with tempfile.TemporaryDirectory() as name:
            path = Path(name) / 'review.json'
            review = copy.deepcopy(self.review)
            review['rows'][0]['prefixes'][0]['text'] = 'invented meaning'
            path.write_bytes(module.encode(review))
            with self.assertRaisesRegex(ValueError, 'exact dictionary gloss span'):
                module.load_review(path)
            review = copy.deepcopy(self.review)
            review['rows'][0]['evidenceEntries'][0] += ' '
            path.write_bytes(module.encode(review))
            with self.assertRaisesRegex(ValueError, 'intermediate dictionary evidence'):
                module.load_review(path)
            review = copy.deepcopy(self.review)
            review['dictionary']['sha256'] = '0' * 64
            path.write_bytes(module.encode(review))
            with self.assertRaisesRegex(ValueError, 'exact-byte CC-CEDICT'):
                module.load_review(path)


if __name__ == '__main__':
    unittest.main()
