"""Check tone conversion and exact dictionary scopes in the batch compiler."""
import importlib.util
import json
from pathlib import Path
import sys
import unittest

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('expansion', Path(__file__).with_name('prepare-catalogue-reading-expansion.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ExpansionTests(unittest.TestCase):
    def test_explicit_tones_roundtrip_including_neutral_and_umlaut(self):
        for numbered, display in [('gen3', 'gěn'), ('gen4', 'gèn'), ('nu:3', 'nǚ'), ('liu2', 'liú'), ('de5', 'de'), ('qiang1', 'qiāng')]:
            self.assertEqual(module.accented_pinyin(numbered), display)
            self.assertEqual(module.reading_importer.numbered(display), numbered)

    def test_word_reference_is_context_and_keeps_its_own_syllables(self):
        self.assertEqual(module.render_gloss('used in 上聲|上声[shang3 sheng1]'), 'used in 上聲 / 上声 (shǎng shēng)')
        self.assertEqual(module.render_gloss('(archaic) variant of 汝[ru3]'), '(archaic) variant of 汝 (rǔ)')

    def test_unsupported_notation_is_not_guessed(self):
        self.assertEqual(module.render_gloss('B超[B1 chao1]'), 'B超[B1 chao1]')
        with self.assertRaisesRegex(ValueError, 'Non-syllabic'):
            module.accented_pinyin('r5')

    def test_original_and_new_readings_use_their_own_exact_source_entries(self):
        generated = module.build()
        self.assertIn('shàng', generated['上']['readings'])
        self.assertIn('shǎng', generated['上']['readings'])
        self.assertNotIn('shēng', generated['上']['readings'])
        self.assertIn('used in 上聲', generated['上']['readings']['shǎng'])
        self.assertIn('because of', generated['为']['readings']['wèi'])
        self.assertIn('to do', generated['为']['readings']['wéi'])
        self.assertNotIn('to do', generated['为']['readings']['wèi'])
        for item in generated.values():
            self.assertTrue(item['additionalInformation']['sourcesByReading'])
            for reading, values in item['additionalInformation']['sourcesByReading'].items():
                number = module.reading_importer.numbered(reading)
                self.assertTrue(all(f'[{number}]' in value['entries'][0].lower() for value in values))

    def test_neutral_or_quarantined_clips_are_not_proposed_as_added_audio(self):
        for item in module.build().values():
            for reading, recording in item['readingRevision']['readingAudio'].items():
                self.assertNotEqual(module.reading_importer.numbered(reading)[-1], '5')
                self.assertNotEqual(recording, 'cmn-syl-yan2')

    def test_source_batch_compiles_to_the_current_authored_review_without_replacing_curated_examples(self):
        review = json.loads((module.INPUT / 'review.json').read_bytes())
        for glyph, item in module.build().items():
            current = review['entries'][glyph]
            self.assertTrue(
                current == item or current.get('supersedesHeadwordReview') == item,
                f'{glyph}: authored review differs from compiled batch without preserving supersedesHeadwordReview',
            )
        self.assertNotEqual(review['entries']['骨']['additionalInformation']['batch'], 'common-source-001')


if __name__ == '__main__':
    unittest.main()
