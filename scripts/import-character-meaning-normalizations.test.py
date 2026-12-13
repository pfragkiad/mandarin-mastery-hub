"""Reimport, provenance and changed-source checks for the reviewed gloss compiler."""
import importlib.util
import json
import shutil
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('normalizations', Path(__file__).with_name('import-character-meaning-normalizations.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class MeaningNormalizationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / 'public/data').mkdir(parents=True)
        for name in ['catalog', 'characters', 'components', 'radicals', 'character-variants-v1.4.0']:
            shutil.copyfile(module.ROOT / f'public/data/{name}.json', self.root / f'public/data/{name}.json')
        source_review = self.root / 'importer/data/character-readings'
        source_review.mkdir(parents=True)
        for name in ['review', 'manifest']:
            shutil.copyfile(module.ROOT / f'importer/data/character-readings/{name}.json', source_review / f'{name}.json')

    def change(self, name, edit):
        path = self.root / f'public/data/{name}.json'
        data = json.loads(path.read_text(encoding='utf8'))
        edit(data)
        path.write_text(json.dumps(data, ensure_ascii=False), encoding='utf8')

    def test_reimport_rebuilds_metadata_idempotently_without_changing_sources(self):
        sources = {path: path.read_bytes() for path in (self.root / 'public/data').glob('*.json')}
        first = module.outputs(self.root)
        for path, content in first.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding='utf8')
        self.assertEqual(module.outputs(self.root), first)
        for path, content in sources.items():
            self.assertEqual(path.read_bytes(), content)
        report = json.loads(first[self.root / 'reports/character-meaning-normalizations.json'])
        self.assertEqual((report['suppliedCandidates'], report['normalizedPairs'], len(report['deferred'])), (52, 74, 5))
        self.assertEqual(report['associationAudit']['hexagramAnnotationOnlyPairs'], 13)

    def test_changed_source_refuses_to_regenerate(self):
        for name in ['characters', 'components', 'radicals']:
            with self.subTest(section=name):
                original = (self.root / f'public/data/{name}.json').read_bytes()
                self.change(name, lambda data: next(row for row in data[name] if row[0] == '車').__setitem__(2, 'new upstream definition'))
                with self.assertRaisesRegex(AssertionError, 'Changed .* tuple'):
                    module.outputs(self.root)
                (self.root / f'public/data/{name}.json').write_bytes(original)

    def test_context_dependent_association_is_rejected(self):
        self.change('character-variants-v1.4.0', lambda data: data['associationNotes'].update({'争': {'爭': {'classification': 'context_dependent_not_error'}}}))
        with self.assertRaisesRegex(AssertionError, 'Contextual pair'):
            module.outputs(self.root)

    def test_per_reading_expansion_requires_its_exact_separate_review(self):
        self.change('catalog', lambda data: data['readingMeanings']['车']['readings'].__setitem__('jū', 'unsupported changed sense'))
        with self.assertRaisesRegex(AssertionError, 'Separate per-reading meanings differ'):
            module.outputs(self.root)


if __name__ == '__main__':
    unittest.main()
