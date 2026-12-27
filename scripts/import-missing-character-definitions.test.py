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
        practical = json.loads((module.ROOT / 'importer/data/character-meanings/practical-glosses/review.json').read_bytes())
        followup = json.loads((module.ROOT / 'importer/data/character-meanings/practical-glosses/followup-review.json').read_bytes())
        self.assertEqual(len(generated['definitionSupplements']['records']), 106 + len(practical['entries'].keys() | followup['entries'].keys()))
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
        cedict = Path('importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz')
        (root / cedict.parent).mkdir(parents=True, exist_ok=True)
        shutil.copyfile(module.ROOT / cedict, root / cedict)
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

    def test_practical_leads_preserve_original_usage_and_all_other_reading_meanings(self):
        outputs = module.build()
        records = json.loads(outputs[module.CATALOG])['definitionSupplements']['records']
        review = json.loads((module.ROOT / 'importer/data/character-meanings/practical-glosses/review.json').read_bytes())
        followup = json.loads((module.ROOT / 'importer/data/character-meanings/practical-glosses/followup-review.json').read_bytes())
        self.assertEqual(records['䖃']['meaning'], 'water rippling in the wind; only used in 䖃䖃')
        self.assertEqual(records['𥴒']['readings']['zhì'], 'lush or luxuriant bamboo (in 𥴒𥴒); only used in 𥴒𥴒')
        for glyph, item in review['entries'].items():
            record = records[glyph]
            self.assertEqual(record['recordedReadings'], item['recordedReadings'])
            if record.get('readings'):
                self.assertEqual(list(record['readings']), list(item['recordedReadings']))
                for reading, before in item['recordedReadings'].items():
                    change = followup['entries'].get(glyph, {}).get('changes', {}).get(reading) or item['changes'].get(reading)
                    expected = change['meaning'] if change else before
                    self.assertEqual(record['readings'][reading], expected)
        self.assertTrue(all(item['outcome'] == 'practical-lead-added' for item in review['inventory'] if item['meaning'].lower().startswith('only used in')))

    def test_changed_practical_source_bytes_are_rejected(self):
        root = self.fixture()
        path = root / 'importer/data/character-meanings/practical-glosses/4583-zdic.json'
        path.write_bytes(path.read_bytes() + b'\r\n')
        with self.assertRaisesRegex(ValueError, 'Practical gloss evidence bytes changed'):
            module.build(root)

    def test_followup_preserves_every_original_meaning_and_checks_context(self):
        records = json.loads(module.build()[module.CATALOG])['definitionSupplements']['records']
        followup = json.loads((module.ROOT / 'importer/data/character-meanings/practical-glosses/followup-review.json').read_bytes())
        for glyph, item in followup['entries'].items():
            for reading, change in item['changes'].items():
                self.assertEqual(records[glyph]['readings'][reading], change['prefix'] + '; ' + item['recordedReadings'][reading])
        self.assertEqual(records['薄']['readings']['bò'], 'mint (the plant) (in 薄荷); see 薄荷 (bò he)')
        self.assertTrue(records['垃']['readings']['lè'].startswith('garbage; trash (in 垃圾, Taiwan reading)'))
        root = self.fixture()
        path = root / 'importer/data/character-meanings/practical-glosses/followup-review.json'
        review = json.loads(path.read_bytes())
        review['entries']['垃']['changes']['lè']['recordedCompound']['qualifier'] = '(Guoyu reading)'
        path.write_bytes((json.dumps(review, ensure_ascii=False) + '\n').encode())
        with self.assertRaisesRegex(ValueError, 'Recorded regional compound context changed'):
            module.build(root)

    def test_followup_cannot_replace_an_earlier_reviewed_reading_or_a_variant_identity(self):
        root = self.fixture()
        path = root / 'importer/data/character-meanings/practical-glosses/followup-review.json'
        review = json.loads(path.read_bytes())
        review['entries']['尛']['changes']['mó']['linkedVariant']['target'] = '大'
        path.write_bytes((json.dumps(review, ensure_ascii=False) + '\n').encode())
        with self.assertRaisesRegex(ValueError, 'Explicit same-reading variant evidence changed'):
            module.build(root)
        review = json.loads((module.ROOT / 'importer/data/character-meanings/practical-glosses/followup-review.json').read_bytes())
        initial = json.loads((module.ROOT / 'importer/data/character-meanings/practical-glosses/review.json').read_bytes())
        review['entries']['䖃'] = initial['entries']['䖃']
        path.write_bytes((json.dumps(review, ensure_ascii=False) + '\n').encode())
        with self.assertRaisesRegex(ValueError, 'conflicts with the original review'):
            module.build(root)

    def test_practical_review_rejects_erasing_the_original_usage(self):
        root = self.fixture()
        # Isolate the original prefix guard. The follow-up's cross-review binding
        # would correctly reject this edited review before reaching that guard.
        (root / 'importer/data/character-meanings/practical-glosses/followup-review.json').unlink()
        path = root / 'importer/data/character-meanings/practical-glosses/review.json'
        review = json.loads(path.read_bytes())
        review['entries']['䖃']['changes']['yuè']['meaning'] = 'water rippling in the wind'
        path.write_bytes((json.dumps(review, ensure_ascii=False) + '\n').encode())
        with self.assertRaisesRegex(ValueError, 'prepend and preserve original usage'):
            module.build(root)

    def test_practical_inventory_and_recorded_reading_meanings_cannot_silently_change(self):
        root = self.fixture()
        path = root / 'public/data/catalog.json'
        data = json.loads(path.read_bytes())
        data['characterAdditions']['records']['䖃']['readings']['yuè'] = 'a changed source meaning'
        path.write_bytes(json.dumps(data, ensure_ascii=False).encode())
        with self.assertRaisesRegex(ValueError, 'usage inventory changed|original reading meanings changed'):
            module.build(root)

    def test_new_repository_text_fingerprints_are_portable_but_exact_source_bytes_are_not(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location('practical', Path(__file__).with_name('practical_character_glosses.py'))
        practical = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(practical)
        folder = module.ROOT / practical.FOLDER
        for name in ['review.json', 'manifest.json', 'followup-review.json', 'followup-manifest.json']:
            raw = (folder / name).read_bytes().replace(b'\r\n', b'\n')
            self.assertEqual(practical.fingerprint(raw), practical.fingerprint(raw.replace(b'\n', b'\r\n')))
        self.assertNotEqual(practical.fingerprint('䖃\n'.encode()), practical.fingerprint('䖃 \n'.encode()))


if __name__ == '__main__':
    unittest.main()
