"""Verify exact review scope and abstention on Hanzi Writer order conflicts."""
import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('small_review', Path(__file__).with_name('review-smaller-stroke-name-groups.py'))
review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)


class SmallerGroupsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = review.build()

    def test_complete_frozen_scope_and_source_decisions(self):
        summary = self.data['summary']
        self.assertEqual(summary['targetPositions'], 408)
        self.assertEqual(summary['targetGlyphs'], 186)
        self.assertEqual(len(summary['byBatch']), 17)
        self.assertEqual(summary['websiteSupportedPositions'], 333)
        self.assertEqual(summary['unresolvedReasons'], {'hanzi-writer-order-contradiction': 62, 'published-alternatives': 13})

    def test_each_selected_name_has_two_compatible_detailed_sources(self):
        for row in self.data['entries']:
            if row['status'] != 'website-supported':
                continue
            evidence = [source for source in row['evidence'] if source['eligible']]
            self.assertEqual(len(evidence), 2)
            self.assertTrue(all(source['name'] == row['selectedName'] for source in evidence))
            self.assertTrue(all(source['hanziWriterOrderCheck']['notContradicted'] for source in evidence))

    def test_same_count_different_drawing_order_is_not_imported(self):
        row = next(row for row in self.data['entries'] if row['glyph'] == '們' and row['strokeNumber'] == 6)
        self.assertEqual(row['status'], 'unresolved')
        self.assertEqual(row['reason'], 'hanzi-writer-order-contradiction')
        self.assertIsNone(row['selectedName'])
        self.assertTrue(all(not source['hanziWriterOrderCheck']['notContradicted'] for source in row['evidence']))


if __name__ == '__main__':
    unittest.main()
