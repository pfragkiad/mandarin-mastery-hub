"""Check supplement ownership, exact-source rejection and complete inventory coverage."""
import importlib.util
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('definitions', Path(__file__).with_name('import-missing-character-definitions.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class MissingDefinitionTests(unittest.TestCase):
    def test_complete_reproducible_output_preserves_all_existing_catalogue_fields(self):
        outputs = module.build()
        current = json.loads((module.ROOT / module.CATALOG).read_bytes())
        generated = json.loads(outputs[module.CATALOG])
        self.assertEqual(len(generated['definitionSupplements']['records']), 106)
        self.assertEqual(len(generated['readingMeanings']), len(current['readingMeanings']))
        self.assertEqual({k: v for k, v in generated.items() if k != 'definitionSupplements'},
                         {k: v for k, v in current.items() if k != 'definitionSupplements'})
        for path, content in outputs.items():
            self.assertEqual((module.ROOT / path).read_bytes(), content)

    def fixture(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        shutil.copytree(module.ROOT / module.INPUT, root / module.INPUT)
        definitions = Path('importer/data/character-expansion/definitions')
        shutil.copytree(module.ROOT / definitions, root / definitions)
        wikt_defs = Path('importer/data/wiktionary-character-expansion/definitions')
        shutil.copytree(module.ROOT / wikt_defs, root / wikt_defs)
        (root / 'public/data').mkdir(parents=True)
        for name in ['catalog.json', 'characters.json']:
            shutil.copyfile(module.ROOT / 'public/data' / name, root / 'public/data' / name)
        return root

    def test_changed_original_tuple_requires_review(self):
        root = self.fixture()
        path = root / 'public/data/characters.json'
        rows = json.loads(path.read_bytes())
        next(row for row in rows['characters'] if row[0] == '韰')[3] += ' changed'
        path.write_text(json.dumps(rows, ensure_ascii=False), encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'exact source tuple changed'):
            module.build(root)

    def test_changed_source_bytes_are_rejected(self):
        root = self.fixture()
        path = root / module.INPUT / 'sources/97f0.html.gz'
        path.write_bytes(path.read_bytes() + b'changed')
        with self.assertRaisesRegex(ValueError, 'changed evidence bytes'):
            module.build(root)

    def test_unmatched_evidence_and_unreviewed_inventory_fail_closed(self):
        root = self.fixture()
        path = root / module.INPUT / 'missing-definitions-review.json'
        review = json.loads(path.read_bytes())
        original = review['entries']['韰']['evidence']
        review['entries']['韰']['evidence'] = ['unsupported dictionary claim']
        path.write_text(json.dumps(review, ensure_ascii=False), encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'unsupported evidence excerpt'):
            module.build(root)
        review['entries']['韰']['evidence'] = original
        del review['entries']['韰']
        path.write_text(json.dumps(review, ensure_ascii=False), encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'inventory changed'):
            module.build(root)


if __name__ == '__main__':
    unittest.main()
