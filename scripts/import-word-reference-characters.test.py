"""Regression checks for exact expansion-word coverage and append-only imports."""
import copy
import gzip
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('reference_characters', Path(__file__).with_name('import-word-reference-characters.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ReferenceCharacterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.outputs, cls.report = module.build()
        cls.selection = json.loads((module.INPUT / 'selection.json').read_bytes())
        cls.evidence = json.loads(gzip.decompress((module.INPUT / 'sources.json.gz').read_bytes()))

    def test_complete_real_word_scope_and_exact_character_definition(self):
        self.assertEqual(self.report['selected'], 147)
        self.assertEqual(self.report['remainingCharacterCardGaps'], [])
        self.assertEqual(self.report['englishUnrecorded'], [])
        self.assertEqual(self.report['englishDefinitions'], 147)
        rows = {r['glyph']: r['recordedRow'] for r in self.report['records']}
        self.assertEqual(rows['㺝'][1], 'hàn')
        self.assertIn('dog', rows['㺝'][2])
        self.assertEqual(rows['㺝'][3], '17 strokes · 犬 radical')

    def test_replay_preserves_all_existing_rows_and_nonowned_metadata(self):
        original = json.loads((module.ROOT / 'public/data/characters.json').read_bytes())['characters']
        generated = json.loads(self.outputs[module.ROOT / 'public/data/characters.json'])['characters']
        self.assertEqual(original, generated)
        self.assertEqual(module.sha(module.compact(generated[:self.selection['baseCharacterCount']])), self.selection['baseRowsSha256'])
        old = json.loads((module.ROOT / 'public/data/catalog.json').read_bytes())
        new = json.loads(self.outputs[module.ROOT / 'public/data/catalog.json'])
        for key in old.keys() - {'characterAdditions', 'readingAudio'}:
            self.assertEqual(old[key], new[key], key)
        for glyph, bindings in old['readingAudio'].items():
            for reading, recording in bindings.items():
                self.assertEqual(recording, new['readingAudio'][glyph][reading])
        for glyph, record in old['characterAdditions']['records'].items():
            if glyph not in self.selection['glyphs']:
                self.assertEqual(record, new['characterAdditions']['records'][glyph])

    def test_original_dictionary_lines_and_glyph_identity_are_required(self):
        evidence = copy.deepcopy(self.evidence)
        evidence['records']['㺝']['unihan']['kMandarin']['rawLine'] = 'U+3E91\tkMandarin\thàn'
        with self.assertRaisesRegex(ValueError, 'Substituted Unihan identity'):
            module.validate_evidence(evidence)
        evidence = copy.deepcopy(self.evidence)
        glyph = next(g for g, e in evidence['records'].items() if e['cedict'])
        evidence['records'][glyph]['cedict'][0]['rawLine'] += ' changed'
        with self.assertRaisesRegex(ValueError, 'Substituted dictionary tuple'):
            module.validate_evidence(evidence)

    def test_corrupted_frozen_evidence_is_rejected_before_outputs(self):
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder)
            (target / 'selection.json').write_bytes((module.INPUT / 'selection.json').read_bytes())
            (target / 'sources.json.gz').write_bytes(b'changed source')
            with patch.object(module, 'INPUT', target):
                with self.assertRaisesRegex(ValueError, 'Frozen source evidence changed'):
                    module.build()

    def test_repository_text_is_portable_without_changing_original_bytes(self):
        raw = (module.INPUT / 'selection.json').read_bytes().replace(b'\r\n', b'\n')
        self.assertEqual(module.text_hash(raw), module.text_hash(raw.replace(b'\n', b'\r\n')))
        self.assertNotEqual(module.text_hash(raw), module.text_hash(raw + b' '))

    def test_variant_and_compound_drafts_do_not_inherit_other_lexical_data(self):
        review = json.loads((module.INPUT / 'definition-review.json').read_bytes())['records']
        self.assertEqual(review['𰁧']['meaning'], 'analogically simplified form of 傱')
        self.assertIn('(in 傝儑)', review['傝']['meaning'])
        catalog = json.loads(self.outputs[module.ROOT / 'public/data/catalog.json'])
        self.assertEqual(catalog['characterAdditions']['records']['嚈']['readings'], {})
        for glyph in self.selection['glyphs']:
            self.assertNotIn(glyph, catalog['trees'])


if __name__ == '__main__':
    unittest.main()
