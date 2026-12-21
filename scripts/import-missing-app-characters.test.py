"""Verify scope, exact source guards and reproducibility of the 571-row import."""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('missing_app_characters', Path(__file__).with_name('import-missing-app-characters.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class MissingAppCharactersTests(unittest.TestCase):
    def test_exact_import_is_reproducible_and_preserves_every_base_row(self):
        outputs, summary = module.build()
        self.assertEqual(summary['selected'], 571)
        self.assertEqual(summary['englishAvailable'], 571)
        self.assertEqual(summary['englishMissing'], 0)
        self.assertEqual(summary['sourceBoundSupplements'], 46)
        for path, raw in outputs.items():
            self.assertEqual(path.read_bytes(), raw, str(path))

    def test_script_identity_uses_source_columns_not_shape_or_absence(self):
        variants = {'groups': {}}
        self.assertEqual(module.script_for('気', {}, [], variants)[0], None)
        self.assertEqual(module.script_for('囧', {}, [{'traditional': '囧', 'simplified': '囧'}], variants)[0], 'Common')
        fields = {'kSimplifiedVariant': 'U+4E3A'}
        self.assertEqual(module.script_for('爲', fields, [], variants)[0], 'Traditional')
        fields['kTraditionalVariant'] = 'U+70BA'
        self.assertEqual(module.script_for('爲', fields, [], variants)[0], None)

    def test_changed_existing_tuple_fails_closed(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'public/data').mkdir(parents=True)
            rows = json.loads((module.ROOT / 'public/data/characters.json').read_bytes())
            rows['characters'][0][2] = 'changed original meaning'
            (root / 'public/data/characters.json').write_text(json.dumps(rows), encoding='utf8')
            with patch.object(module, 'ROOT', root):
                with self.assertRaisesRegex(ValueError, 'Existing Characters rows/order changed'):
                    module.build()

    def test_corrupted_frozen_evidence_is_rejected_before_writing(self):
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder)
            selection = json.loads((module.INPUT / 'selection.json').read_bytes())
            sources = json.loads((module.INPUT / 'sources.json').read_bytes())
            sources['records']['囧']['unihan']['kMandarin']['value'] = 'wrong'
            (target / 'selection.json').write_text(json.dumps(selection), encoding='utf8')
            (target / 'sources.json').write_text(json.dumps(sources), encoding='utf8')
            with patch.object(module, 'INPUT', target):
                with self.assertRaisesRegex(ValueError, 'Frozen source evidence changed'):
                    module.build()


if __name__ == '__main__':
    unittest.main()
