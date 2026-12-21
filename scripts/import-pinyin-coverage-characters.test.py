"""Verify exact-source coverage imports coexist with the preserved earlier batch."""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('pinyin_characters', Path(__file__).with_name('import-pinyin-coverage-characters.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class PinyinCharacterImportTests(unittest.TestCase):
    def test_both_importers_reproduce_without_removing_later_rows_or_metadata(self):
        for path, raw in module.build().items():
            self.assertEqual(path.read_bytes(), raw)
        outputs, summary = module.source.build()
        self.assertEqual(summary['selected'], 571)
        for path, raw in outputs.items():
            self.assertEqual(path.read_bytes(), raw)

    def test_source_edit_fails_closed(self):
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder)
            (target / 'selection.json').write_bytes((module.INPUT / 'selection.json').read_bytes())
            data = json.loads((module.INPUT / 'sources.json').read_bytes())
            data['records']['齉']['unihan']['kMandarin']['value'] = 'nǎng'
            (target / 'sources.json').write_text(json.dumps(data), encoding='utf8')
            with patch.object(module, 'INPUT', target):
                with self.assertRaisesRegex(ValueError, 'source evidence changed'):
                    module.build()

    def test_original_prefix_edit_is_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder)
            (target / 'public/data').mkdir(parents=True)
            (target / 'src/data/pinyin').mkdir(parents=True)
            for name in ['inventory.json', 'audio.json']:
                (target / 'src/data/pinyin' / name).write_bytes((module.ROOT / 'src/data/pinyin' / name).read_bytes())
            rows = json.loads((module.ROOT / 'public/data/characters.json').read_bytes())
            rows['characters'][0][2] = 'changed'
            (target / 'public/data/characters.json').write_text(json.dumps(rows), encoding='utf8')
            with patch.object(module, 'ROOT', target):
                with self.assertRaisesRegex(ValueError, 'prefix changed'):
                    module.build()


if __name__ == '__main__':
    unittest.main()
