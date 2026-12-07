"""Final study fidelity, complete inclusion and importer failure boundaries."""
import importlib.util
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('final_import', Path(__file__).with_name('import-conversational-final.py'))
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)


class FinalStudyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.writes, cls.report = release.audit()

    def test_all_entries_keep_exact_source_type_text_notes_and_identity(self):
        _, rows = release.source_entries()
        actual = {}
        for path, raw in self.writes.items():
            if path.suffix != '.json' or not path.name.startswith('CONVERSATIONAL_LESSON_'):
                continue
            doc = json.loads(raw)
            for block in doc['sections']['blocks']:
                if block['kind'] != 'review_set':
                    continue
                for item in block['items']:
                    ident = item['expression_id']
                    self.assertNotIn(ident, actual)
                    self.assertEqual(item, release.study_item(rows[ident]))
                    self.assertEqual(rows[ident]['kind'], 'new_vocabulary' if block['id'] == 'study-vocabulary' else 'new_expressions')
                    actual[ident] = doc['lesson_id']
        self.assertEqual(set(actual), set(rows))
        self.assertEqual(len(actual), 817)
        coverage = self.report['vocabularyLibraryCoverage']
        self.assertGreater(coverage['withoutExactFormWord'], 0)
        self.assertTrue(set(coverage['missingEntryIds']) <= actual.keys())
        # Homographs in different source categories and split passages remain independent.
        self.assertIn('L01-E001', actual)
        self.assertIn('L01-E022', actual)
        self.assertIn('L15-E073-P3', actual)

    def test_outputs_are_current_and_reproducible(self):
        for path, raw in self.writes.items():
            self.assertEqual(path.read_bytes(), raw, str(path))

    def check_bad_assignments(self, mutate, message):
        with tempfile.TemporaryDirectory() as temporary:
            source = Path(temporary)
            shutil.copytree(release.SOURCE / 'final_json', source / 'final_json')
            manifest = json.loads((release.SOURCE / 'final-study-topics.json').read_bytes())
            mutate(manifest)
            (source / 'final-study-topics.json').write_bytes(release.encoded(manifest))
            with patch.object(release, 'SOURCE', source), self.assertRaisesRegex(ValueError, message):
                release.source_entries()

    def test_missing_entry_is_rejected(self):
        self.check_bad_assignments(lambda doc: next(iter(doc['assignments'].values())).pop(), 'assigned exactly once')

    def test_duplicate_entry_is_rejected(self):
        def duplicate(doc):
            ids = next(iter(doc['assignments'].values()))
            ids.append(ids[0])
        self.check_bad_assignments(duplicate, 'assigned exactly once')

    def test_changed_source_bytes_are_rejected(self):
        self.check_bad_assignments(lambda doc: doc['source_files'].update({'lesson_01.json': 'unreviewed'}), 'source checksum changed')

    def test_companion_replacement_preserves_surrounding_teaching_material(self):
        before = '<h2>Patterns</h2>authored<h2>Key expressions and vocabulary</h2>old<h2>Study guidance</h2>unchanged'
        replacement = '<h2>Vocabulary</h2>new words<h2>Key expressions</h2>new expressions'
        updated = release.replace_bank(before, replacement, True)
        self.assertEqual(updated, '<h2>Patterns</h2>authored' + replacement + '<h2>Study guidance</h2>unchanged')
        self.assertEqual(release.replace_bank(updated, replacement, True), updated)


if __name__ == '__main__':
    unittest.main()
