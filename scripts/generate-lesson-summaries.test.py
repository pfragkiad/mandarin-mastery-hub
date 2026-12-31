"""Lesson metadata keeps exact source content in separate loading boundaries."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location('lesson_metadata', Path(__file__).with_name('generate-lesson-summaries.py'))
module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)


class LessonMetadataTests(unittest.TestCase):
    def test_summary_fields_and_exact_references_survive_either_checkout_style(self):
        document = {'lesson_id': 'exact-id', 'schema_version': 'mandarin-character-lesson/3.2.0',
                    'lesson_type': 'character_usage', 'lesson': {'title': '學  学', 'description': 'Meaningful  spacing'},
                    'classification': {'tags': ['𠂆', '厂']}, 'learning_objectives': ['first', 'second'],
                    'metadata': {'catalog_character_id': 'Characters:學'}, 'headword': {'hanzi': '學'},
                    'catalog_character_refs': {'學': 'Characters:學', '𠂆': 'Components:𠂆'}}
        encoded = (json.dumps(document, ensure_ascii=False, indent=2) + '\n').encode('utf8')
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            path = root / 'independent/CHARACTER_LESSON_TEST/lesson.json'
            path.parent.mkdir(parents=True)
            legacy = root / 'legacy/CHARACTER_LESSON_OLD/lesson.json'
            legacy.parent.mkdir(parents=True)
            legacy.write_bytes(encoded)
            expected = None
            for newline in (b'\n', b'\r\n'):
                source_bytes = encoded.replace(b'\n', newline)
                path.write_bytes(source_bytes)
                summary, references = module.build_runtime_payloads(root)
                self.assertEqual(len(summary['lessons']), 1)
                key = next(iter(summary['lessons']))
                self.assertNotIn('legacy', key)
                self.assertEqual(references['lessons'][key]['catalog_character_refs'], document['catalog_character_refs'])
                self.assertEqual(references['lessons'][key]['lesson_id'], document['lesson_id'])
                self.assertEqual(summary['lessons'][key], {k: v for k, v in document.items() if k != 'catalog_character_refs'})
                self.assertEqual(path.read_bytes(), source_bytes)
                if expected is not None:
                    self.assertEqual((summary, references), expected)
                expected = summary, references

    def test_committed_outputs_replay_from_sources_without_rewriting_them(self):
        summary, references = module.build_runtime_payloads()
        self.assertEqual(json.loads(module.OUT_PATH.read_bytes()), summary)
        self.assertEqual(json.loads(module.REFS_OUT_PATH.read_bytes()), references)
        for key, entry in references['lessons'].items():
            source = json.loads((module.ROOT / key.removeprefix('/')).read_bytes())
            self.assertEqual(entry['catalog_character_refs'], source.get('catalog_character_refs', {}))


if __name__ == '__main__':
    unittest.main()
