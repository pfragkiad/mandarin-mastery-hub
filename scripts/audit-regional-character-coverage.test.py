"""Regression checks for portable audit fingerprints without weakening source bindings."""
import importlib.util
from pathlib import Path
import unittest


spec = importlib.util.spec_from_file_location('regional_audit', Path(__file__).with_name('audit-regional-character-coverage.py'))
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class InputChecksumTests(unittest.TestCase):
    def test_git_checkout_line_endings_do_not_change_repository_fingerprint(self):
        self.assertEqual(audit.input_checksum(b'a\nb\n', 'repository-text-lf'),
                         audit.input_checksum(b'a\r\nb\r\n', 'repository-text-lf'))

    def test_source_bytes_remain_exact_including_line_endings(self):
        self.assertNotEqual(audit.input_checksum(b'a\nb\n', 'source-bytes'),
                            audit.input_checksum(b'a\r\nb\r\n', 'source-bytes'))

    def test_repository_changes_and_exact_glyph_identities_remain_detectable(self):
        for left, right in [('說\n', '説\n'), ('兌\n', '兑\n'), ('a b\n', 'ab\n')]:
            self.assertNotEqual(audit.input_checksum(left.encode(), 'repository-text-lf'),
                                audit.input_checksum(right.encode(), 'repository-text-lf'))


if __name__ == '__main__':
    unittest.main()
