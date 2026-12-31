"""F1 exact-byte, effective coverage, outline and checkout-priority regressions."""
import hashlib
import importlib.util
import json
from pathlib import Path
import unittest
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

spec = importlib.util.spec_from_file_location('renewal', Path(__file__).with_name('renew-vocabulary-fonts.py'))
renewal = importlib.util.module_from_spec(spec)
spec.loader.exec_module(renewal)


class RenewalTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = json.loads(renewal.MANIFEST.read_bytes())
        cls.css = (renewal.ROOT / 'src/fonts.css').read_text(encoding='utf-8')

    def test_replay_both_checkout_styles_and_preserve_candidate_priority(self):
        for newline in ('\n', '\r\n'):
            css = self.css.replace('\r\n', '\n').replace('\n', newline)
            self.assertEqual(renewal.install(css, self.manifest), css)
            renewal.verify(css, self.manifest)

    def test_exact_derivative_curves_advances_and_notice(self):
        row = next(font for font in self.manifest['fonts'] if font['url'] == '/fonts/vocabulary-renewal/kai.woff2')
        path = renewal.ROOT / row['pointer']
        self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), row['sha256'])
        font = TTFont(path)
        self.assertEqual(set(font.getBestCmap()), renewal.points(row['cmapRange']))
        self.assertEqual(font['name'].getDebugName(1), 'Tutor Vocabulary Kai Renewal')
        for cp, glyph in font.getBestCmap().items():
            glyphs = font.getGlyphSet()
            pen = DecomposingRecordingPen(glyphs)
            glyphs[glyph].draw(pen)
            digest = renewal.sha(json.dumps((pen.value, font['hmtx'][glyph]), ensure_ascii=False, separators=(',', ':')).encode())
            self.assertEqual(digest, row['outlines'][f'U+{cp:X}'])

    def test_fallback_is_exactly_the_approved_50_and_absent_from_both_sources(self):
        fallback = set(self.manifest['approvedKaiFallback']['codepoints'])
        self.assertEqual(len(fallback), 50)
        original = json.loads((renewal.ROOT / 'public/fonts/wenkai-coverage/manifest.json').read_bytes())
        self.assertFalse(fallback & renewal.points(original['sourceUnicodeRange']))
        self.assertFalse(fallback & renewal.points(self.manifest['checkedTcSource']['cmapRange']))


if __name__ == '__main__':
    unittest.main()
