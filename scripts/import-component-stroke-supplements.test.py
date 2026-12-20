"""Exercise exact identity/count/equivalence gates against the actual recorded sources."""
import copy
import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('component_strokes', ROOT / 'scripts/import-component-stroke-supplements.py')
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)


class ComponentSourceGates(unittest.TestCase):
    def review(self):
        return copy.deepcopy(source.load(source.DIRECTORY / 'review.json'))

    def entry(self, review, point):
        return next(row for row in review['entries'] if ord(row['glyph']) == point)

    def test_another_glyph_outline_cannot_be_borrowed(self):
        review = self.review()
        self.entry(review, 0x24D14)['geometrySource'] = self.entry(review, 0x2634C)['geometrySource']
        with self.assertRaisesRegex(AssertionError, 'borrow another glyph outline'):
            source.build(review)

    def test_a_wrong_catalogue_count_cannot_shift_names(self):
        review = self.review()
        self.entry(review, 0x27FB7)['strokeCount'] = 8
        with self.assertRaisesRegex(AssertionError, 'Changed component count'):
            source.build(review)

    def test_unicode_cross_references_are_not_unconditional_name_aliases(self):
        review = self.review()
        self.entry(review, 0x24D14)['nameSource']['radicalSymbol'] = chr(0x2ECA)
        with self.assertRaisesRegex(AssertionError, 'names another glyph'):
            source.build(review)

    def test_regional_names_cannot_be_applied_to_another_style(self):
        review = self.review()
        self.entry(review, 0x24D14)['nameSource'] = {'kind': 'kanjivg-regional-reference'}
        with self.assertRaisesRegex(AssertionError, 'do not match the outline style'):
            source.build(review)


if __name__ == '__main__':
    unittest.main()
