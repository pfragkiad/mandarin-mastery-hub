"""Portable output/source-binding checks for the derived browse index."""
import importlib.util
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('browse', Path(__file__).with_name('generate-vocabulary-browse.py'))
browse = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browse)


class BrowseIndexTests(unittest.TestCase):
    def test_checked_in_output_and_checkout_styles(self):
        expected = browse.generate()
        self.assertEqual(browse.canonical(browse.OUTPUT.read_bytes()), expected)
        original = browse.SOURCE
        try:
            for newline in (b'\n', b'\r\n'):
                with tempfile.TemporaryDirectory() as temporary:
                    target = Path(temporary)
                    for source in original.glob('*.json'):
                        target.joinpath(source.name).write_bytes(browse.canonical(source.read_bytes()).replace(b'\n', newline))
                    browse.SOURCE = target
                    self.assertEqual(browse.generate(), expected)
        finally:
            browse.SOURCE = original


if __name__ == '__main__':
    unittest.main()
