#!/usr/bin/env python3
"""Measure Words package: installed files match it, and its builder still reproduces it."""
import importlib.util
import json
from pathlib import Path
import unittest


def load(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), Path(__file__).with_name(f'{name}.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


importer = load('import-lesson-measure-words')
builder = load('build-measure-words-lesson')


class MeasureWordsPackage(unittest.TestCase):
    def test_installed_files_are_the_exact_package_bytes(self):
        _, writes = importer.audit()
        for path, data in writes.items():
            self.assertEqual(path.read_bytes(), data, path.name)

    def test_builder_reproduces_the_packaged_files(self):
        _, writes = importer.audit()
        catalog = json.loads((builder.ROOT / 'public/data/catalog_ids.json').read_bytes())['characters']
        self.assertEqual(builder.lesson_files(builder.build_lesson(catalog)), {path.name: data for path, data in writes.items()})

    def test_changed_package_is_rejected(self):
        pinned, importer.PACKAGE_SHA = importer.PACKAGE_SHA, '0' * 64
        try:
            with self.assertRaisesRegex(ValueError, 'checksum mismatch'):
                importer.audit()
        finally:
            importer.PACKAGE_SHA = pinned


if __name__ == '__main__':
    unittest.main()
