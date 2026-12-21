"""Exercise exact identity, count, and source gates for added Mainland character strokes."""
import copy
import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('character_strokes', ROOT / 'scripts/import-character-stroke-supplements.py')
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)


class CharacterStrokeSourceGates(unittest.TestCase):
    def review(self):
        return copy.deepcopy(source.load(source.DIRECTORY / 'review.json'))

    def entry(self, review, glyph):
        return next(row for row in review['entries'] if row['glyph'] == glyph)

    def test_another_character_outline_cannot_be_borrowed(self):
        review = self.review()
        self.entry(review, '齉')['geometrySource'] = self.entry(review, '齁')['geometrySource']
        with self.assertRaisesRegex(AssertionError, 'borrow another glyph outline'):
            source.build(review)

    def test_a_wrong_catalogue_count_cannot_shift_names(self):
        review = self.review()
        self.entry(review, '齉')['strokeCount'] = 35
        with self.assertRaisesRegex(AssertionError, 'Changed character count'):
            source.build(review)

    def test_existing_hanzi_writer_outline_cannot_be_overwritten(self):
        review = self.review()
        row = self.entry(review, '齉')
        row['glyph'] = '一'
        row['recordId'] = 'Characters:一'
        row['strokeCount'] = 1
        row['recordedRow'] = ['一', 'yī', 'one; a, an; alone', '1 stroke · 一 radical', 'Common']
        with self.assertRaisesRegex(AssertionError, 'Changed exact character tuple|already exists'):
            source.build(review)

    def test_supported_counts_match_all_64_selected_entries(self):
        outputs, decisions = source.build()
        self.assertEqual(len(decisions), 64)
        self.assertEqual(len(outputs), 66)


if __name__ == '__main__':
    unittest.main()
