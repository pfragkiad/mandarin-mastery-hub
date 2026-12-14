"""Checks that website alternatives and incompatible order cannot become choices."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('stroke_web', Path(__file__).with_name('review-stroke-name-web-evidence.py'))
web = importlib.util.module_from_spec(spec)
spec.loader.exec_module(web)


class WebEvidenceTests(unittest.TestCase):
    def test_explicit_slash_name_is_not_treated_as_its_first_label(self):
        result = web.adjudicate([{'name': '竖折/竖弯', 'eligible': True}, {'name': '竖折', 'eligible': True}])
        self.assertEqual(result['status'], 'unresolved')
        self.assertIsNone(result['selectedName'])

    def test_matching_name_from_a_different_order_does_not_qualify(self):
        result = web.adjudicate([{'name': '提', 'eligible': True}, {'name': '提', 'eligible': False}])
        self.assertEqual(result['status'], 'unresolved')

    def test_two_matching_detailed_names_select_only_that_occurrence(self):
        self.assertEqual(web.adjudicate([{'name': '点', 'eligible': True}] * 2)['selectedName'], '点')
        self.assertEqual(web.adjudicate([{'name': '捺', 'eligible': True}] * 2)['selectedName'], '捺')

    def test_broad_codes_alone_cannot_distinguish_the_requested_names(self):
        self.assertEqual(web.categories(['点', '提', '竖弯']), web.categories(['捺', '横', '竖折']))
        self.assertNotEqual(web.categories(['横', '竖']), web.categories(['竖', '横']))

    def test_same_count_and_names_in_a_swapped_order_are_rejected_by_hanzi_writer(self):
        medians = [[[0, 500], [0, 200]], [[0, 200], [400, 200]]]
        rejected = web.median_order_check(['横', '竖'], medians)
        self.assertFalse(rejected['notContradicted'])
        self.assertEqual([item['strokeNumber'] for item in rejected['rejectedPositions']], [1, 2])
        self.assertTrue(web.median_order_check(['竖', '横'], medians)['notContradicted'])

    def test_compound_and_dot_conventions_are_not_certified_by_an_endpoint(self):
        checked = web.median_order_check(['横折', '点'], [[[0, 0], [300, 0], [300, -300]], [[0, 0], [300, -300]]])
        self.assertTrue(checked['notContradicted'])
        self.assertEqual(checked['assessedBasicStrokes'], 0)
        self.assertEqual(checked['unassessedStrokes'], 2)

    def test_committed_extracts_reproduce_ledger_without_raw_snapshots(self):
        with patch.object(web, 'verify_snapshot', side_effect=AssertionError('Raw files are not delivery inputs')):
            data = web.build()
        self.assertEqual(data, web.policy.load(web.REPORT))
        self.assertEqual(data['summary']['targetPositions'], 531)
        self.assertEqual(data['summary']['targetGlyphs'], 396)
        for entry in data['entries']:
            if entry['status'] == 'website-supported':
                eligible = [e for e in entry['evidence'] if e['eligible']]
                self.assertEqual(len(eligible), 2)
                self.assertTrue(all(e['name'] == entry['selectedName'] for e in eligible))

    def test_raw_audit_requires_missing_snapshots_instead_of_skipping_them(self):
        with tempfile.TemporaryDirectory() as temporary, patch.object(web, 'ROOT', Path(temporary)):
            with self.assertRaisesRegex(FileNotFoundError, 'Raw-source verification needs'):
                web.verify_snapshot({'path': 'missing.html', 'sha256': '0' * 64})

    def test_raw_audit_rejects_changed_bytes_and_wrong_extracted_names(self):
        raw = '<title>木_</title><th>笔顺名称</th><td>横 竖 撇 捺</td>'.encode()
        page = {'path': 'page.html', 'source': 'gushiju', 'glyph': '木',
                'sha256': web.sha(raw), 'bytes': len(raw), 'names': ['横', '竖', '撇', '捺']}
        with tempfile.TemporaryDirectory() as temporary, patch.object(web, 'ROOT', Path(temporary)):
            path = Path(temporary) / 'page.html'
            path.write_bytes(raw)
            web.verify_page(page)
            with self.assertRaises(AssertionError):
                web.verify_page({**page, 'names': ['横', '竖', '撇', '点']})
            path.write_bytes(raw + b'\n')
            with self.assertRaises(AssertionError):
                web.verify_page(page)


if __name__ == '__main__':
    unittest.main()
