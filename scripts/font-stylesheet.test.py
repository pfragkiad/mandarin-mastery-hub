"""Exercise font installers against disposable LF/CRLF checkouts, without network access.

Only repository-owned CSS is canonicalized (UTF-8 CRLF to LF); pinned font/source
bytes are read unchanged by the real installers and retain their checksum checks.
Run with the documented fonttools/brotli installation on PYTHONPATH.
"""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from vocabulary_font_css import candidate_order, group_vocabulary_faces, vocabulary_faces

ROOT = Path(__file__).resolve().parents[1]


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / (name + '.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def canonical(raw):
    return raw.decode('utf8').replace('\r\n', '\n')


def face(url, ranges, weight=400):
    return ("@font-face { font-family: 'Tutor Vocabulary Kai'; "
            f"src: url('{url}') format('woff2'); font-weight: {weight}; "
            f"font-style: normal; font-display: swap; unicode-range: {ranges}; }}\n")


class VocabularyGroupingTests(unittest.TestCase):
    def test_grouping_preserves_complete_fallback_order_and_other_faces_in_both_checkouts(self):
        unrelated = "/* source marker */\n@font-face { font-family: 'Other'; src: url('other.woff2'); }\n"
        original = (unrelated + face('a.woff2', 'U+4E02, U+4E00') + face('b.woff2', 'U+4E03')
                    + face('a.woff2', 'U+4E01') + face('c.woff2', 'U+4E00-4E03'))
        for newline in ['\n', '\r\n']:
            css = original.replace('\n', newline)
            grouped = group_vocabulary_faces(css)
            self.assertEqual(candidate_order(vocabulary_faces(css)), candidate_order(vocabulary_faces(grouped)))
            self.assertEqual(len(vocabulary_faces(grouped)), 3)
            self.assertIn('unicode-range: U+4E00-4E02;', grouped)
            self.assertTrue(grouped.startswith(unrelated.replace('\n', newline)))
            self.assertEqual(group_vocabulary_faces(grouped), grouped)
            self.assertEqual(grouped.count('\r\n'), grouped.count('\n') if newline == '\r\n' else 0)

    def test_intervening_overlap_cannot_silently_change_the_winner(self):
        css = face('a.woff2', 'U+4E00') + face('b.woff2', 'U+4E00') + face('a.woff2', 'U+4E00')
        with self.assertRaisesRegex(ValueError, 'candidate order'):
            group_vocabulary_faces(css)

    def test_same_url_with_different_descriptors_is_rejected(self):
        css = face('a.woff2', 'U+4E00') + face('a.woff2', 'U+4E01', weight=500)
        with self.assertRaisesRegex(ValueError, 'different descriptors'):
            group_vocabulary_faces(css)


class FontStylesheetTests(unittest.TestCase):
    def test_vocabulary_extension_reads_grouped_ranges_without_re_requesting_existing_glyphs(self):
        module = load('extend-vocabulary-fonts')
        with tempfile.TemporaryDirectory() as directory, tempfile.TemporaryDirectory() as cache:
            root = Path(directory)
            (root / 'src/data/vocabulary').mkdir(parents=True)
            (root / 'src/data/vocabulary/level-1.json').write_text('["学"]', encoding='utf8')
            (root / 'src/fonts.css').write_bytes((ROOT / 'src/fonts.css').read_bytes())
            with patch.object(module, 'ROOT', root), patch.object(module, 'fetch', side_effect=AssertionError('Unexpected font request')):
                self.assertEqual(module.extend(Path(cache), 'Existing covered glyph'), [])

    def test_vocabulary_extension_groups_a_new_range_for_an_existing_url(self):
        from fontTools.ttLib import TTFont
        import io
        module = load('extend-vocabulary-fonts')
        font_raw = (ROOT / 'public/fonts/pinyin-character-coverage/kai.woff2').read_bytes()
        source_font = TTFont(io.BytesIO(font_raw))
        first, second = sorted(source_font.getBestCmap())[:2]
        source_font.close()
        url = 'https://fonts.gstatic.com/recorded-test.woff2'
        sheet = f"@font-face {{ src: url({url}); unicode-range: U+{first:X}, U+{second:X}; }}".encode()
        with tempfile.TemporaryDirectory() as directory, tempfile.TemporaryDirectory() as cache:
            root = Path(directory)
            (root / 'src/data/vocabulary').mkdir(parents=True)
            (root / 'src/data/vocabulary/level-1.json').write_text(chr(second), encoding='utf8')
            css = face(url, f'U+{first:X}')
            css += css.replace('Tutor Vocabulary Kai', 'Tutor Vocabulary Serif')
            (root / 'src/fonts.css').write_text(css, encoding='utf8')
            with patch.object(module, 'ROOT', root), patch.object(module, 'fetch', side_effect=lambda requested: font_raw if requested == url else sheet):
                self.assertEqual(len(module.extend(Path(cache), 'New exact range')), 2)
            grouped = vocabulary_faces((root / 'src/fonts.css').read_text(encoding='utf8'))
            self.assertEqual(len(grouped), 2)
            for record in grouped:
                self.assertEqual(record.points, {first, second})
                self.assertEqual(record.url, url)

    def test_self_host_install_preserves_faces_and_layout_in_both_checkouts(self):
        module = load('self-host-google-fonts')
        fonts = canonical((ROOT / 'src/fonts.css').read_bytes())
        layout = (ROOT / 'src/styles.css').read_bytes()
        for newline in ['\n', '\r\n']:
            with self.subTest(newline=repr(newline)), tempfile.TemporaryDirectory() as directory:
                root = Path(directory)
                (root / 'src/routes').mkdir(parents=True)
                (root / 'src/fonts.css').write_bytes(fonts.replace('\n', newline).encode('utf8'))
                (root / 'src/styles.css').write_bytes(layout)
                (root / 'src/routes/__root.tsx').write_bytes(b'// root fixture\n')
                with patch.object(module, 'ROOT', root):
                    module.install()
                    module.check(None)
                    module.install()
                self.assertEqual(canonical((root / 'src/fonts.css').read_bytes()), fonts)
                self.assertEqual((root / 'src/styles.css').read_bytes(), layout)

    def test_rare_font_installer_keeps_stack_updates_in_layout(self):
        module = load('import-wiktionary-character-fonts')
        fonts = canonical((ROOT / 'src/fonts.css').read_bytes())
        layout = canonical((ROOT / 'src/styles.css').read_bytes())
        for font_newline, layout_newline in [('\n', '\r\n'), ('\r\n', '\n')]:
            with self.subTest(font_newline=repr(font_newline)), tempfile.TemporaryDirectory() as directory:
                root = Path(directory)
                (root / 'src').mkdir()
                font_raw = fonts.replace('\n', font_newline).encode('utf8')
                (root / 'src/fonts.css').write_bytes(font_raw)
                # Exercise installing the fallback into every stack, rather than only a no-op.
                uninstalled = layout.replace("'Tutor Serif Extras', 'Tutor Rare Han',", "'Tutor Serif Extras',")
                (root / 'src/styles.css').write_bytes(uninstalled.replace('\n', layout_newline).encode('utf8'))
                with patch.object(module, 'ROOT', root):
                    outputs, _ = module.build()
                self.assertEqual(outputs[root / 'src/fonts.css'], font_raw)
                self.assertEqual(outputs[root / 'src/styles.css'], layout.replace('\n', layout_newline).encode('utf8'))

    def test_pinyin_replay_preserves_either_checkout_style(self):
        module = load('import-pinyin-coverage-fonts')
        mirror = load('self-host-google-fonts')
        sources = mirror.load_json(mirror.FONT_DIR / 'sources.json')
        uploaded = mirror.pointers(sources)
        fonts = canonical((ROOT / 'src/fonts.css').read_bytes())
        # Reuse unchanged pinned assets; only the CSS read is redirected to a fixture.
        original_read = Path.read_bytes
        for newline in ['\n', '\r\n']:
            raw = fonts.replace('\n', newline).encode('utf8')

            def read(path):
                return raw if path == ROOT / 'src/fonts.css' else original_read(path)

            with self.subTest(newline=repr(newline)), patch.object(Path, 'read_bytes', read):
                # This builder retains recorded upstream URLs; the existing mirror
                # install step resolves them to their original uploaded pointers.
                generated = module.build()[ROOT / 'src/fonts.css'].decode('utf8')
                self.assertEqual(mirror.replace_urls(generated, sources, uploaded).encode('utf8'), raw)


if __name__ == '__main__':
    unittest.main()
