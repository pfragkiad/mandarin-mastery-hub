"""Portable output/source-binding checks for the derived browse index."""
import importlib.util
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('browse', Path(__file__).with_name('generate-vocabulary-browse.py'))
browse = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browse)


class BrowseIndexTests(unittest.TestCase):
    def test_search_derivation_keeps_exact_sentence_keys_and_stable_nonconversation_order(self):
        summary_spec = importlib.util.spec_from_file_location('summary', Path(__file__).with_name('generate-vocabulary-summary.py'))
        summary = importlib.util.module_from_spec(summary_spec)
        summary_spec.loader.exec_module(summary)
        examples = [
            {'id': 'first', 'simplified': ' 中国 ', 'pinyinDisplay': 'zhōng guó', 'english': 'First'},
            {'id': 'second', 'simplified': '中国', 'pinyinDisplay': 'zhōng guó', 'english': 'Second', 'style': 'written'},
        ]
        self.assertEqual(summary.order_examples(examples), examples)
        entry = {'id': 'word', 'simplified': '中国', 'pinyinDisplay': 'zhōng guó', 'meanings': ['China'], 'entryKind': 'word', 'examples': examples}
        rows = summary.build_search_rows([entry], {})
        self.assertEqual([(row[0], row[1]) for row in rows[1:]], [('sentence-first', ' 中国 '), ('sentence-second', '中国')])
        self.assertEqual(rows[0][4], 'First')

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
