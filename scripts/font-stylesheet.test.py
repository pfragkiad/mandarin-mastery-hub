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

ROOT = Path(__file__).resolve().parents[1]


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / (name + '.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def canonical(raw):
    return raw.decode('utf8').replace('\r\n', '\n')


class FontStylesheetTests(unittest.TestCase):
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
