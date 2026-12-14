"""Regression checks for owner-requested complexity and geometry arbitration."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('stroke_policy', Path(__file__).with_name('import-stroke-name-supplements.py'))
policy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policy)


class StrokeNameBaselineTests(unittest.TestCase):
    def test_frozen_hash_accepts_lf_and_crlf_checkouts_in_both_directions(self):
        lf = '{"glyph":"魚","names":["横撇"]}\n'.encode()
        crlf = lf.replace(b'\n', b'\r\n')
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            for frozen in (lf, crlf):
                baseline = {'inputs': [{'path': 'catalog.json', 'sha256': policy.source.sha(frozen)}]}
                for checkout in (lf, crlf):
                    with self.subTest(frozen=frozen, checkout=checkout):
                        (root / 'catalog.json').write_bytes(checkout)
                        policy.verify_baseline_inputs(baseline, root)

    def test_all_real_baseline_json_inputs_accept_lf_checkout(self):
        baseline = policy.load(policy.BASELINE)
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            for row in baseline['inputs']:
                if row['path'].endswith('.json'):
                    target = root / row['path']
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes((policy.ROOT / row['path']).read_bytes().replace(b'\r\n', b'\n'))
            policy.verify_baseline_inputs(baseline, root)

    def test_changed_name_or_exact_glyph_still_fails(self):
        frozen = '{"glyph":"魚","names":["横撇"]}\r\n'.encode()
        baseline = {'inputs': [{'path': 'catalog.json', 'sha256': policy.source.sha(frozen)}]}
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            for changed in ('{"glyph":"魚","names":["横"]}\n',
                            '{"glyph":"鱼","names":["横撇"]}\n'):
                with self.subTest(changed=changed):
                    (root / 'catalog.json').write_bytes(changed.encode())
                    with self.assertRaisesRegex(AssertionError, 'catalog.json: frozen baseline content changed'):
                        policy.verify_baseline_inputs(baseline, root)


class StrokeNamePolicyTests(unittest.TestCase):
    def test_longer_name_only_orders_estimated_fallback_alternatives(self):
        result = policy.choose_disputed_name(['横', '横提'])
        self.assertEqual(result['displayNames'], ['横提', '横'])
        self.assertEqual(result['resolution'], 'fallback-source-alternatives')
        self.assertTrue(result['ambiguous'])
        self.assertTrue(result['estimated'])

    def test_equal_names_keep_both_alternatives(self):
        result = policy.choose_disputed_name(['横', '提'])
        self.assertEqual(result['displayNames'], ['横', '提'])
        self.assertTrue(result['ambiguous'])

    def test_longest_tied_names_remain_slash_candidates(self):
        result = policy.choose_disputed_name(['横', '横钩|横撇'])
        self.assertEqual(result['displayNames'], ['横钩', '横撇', '横'])
        self.assertIn('横', result['alternatives'])

    def test_full_straight_median_arbitrates_clear_direction(self):
        names, evidence = policy.arbitrate_by_median(['横', '竖'], [[0, 0], [100, 5], [500, 0]])
        self.assertEqual(names, ['横'])
        self.assertEqual(evidence['rejectedNames'], ['竖'])

    def test_curved_or_compound_path_does_not_get_a_straight_direction_verdict(self):
        names, evidence = policy.arbitrate_by_median(['横', '竖'], [[0, 0], [500, 0], [500, -500]])
        self.assertEqual(names, ['横', '竖'])
        self.assertIsNone(evidence)

    def test_dot_versus_right_falling_is_contextual_not_a_length_threshold(self):
        names, evidence = policy.arbitrate_by_median(['点', '捺'], [[0, 0], [300, -300]])
        self.assertEqual(names, ['点', '捺'])
        self.assertIsNone(evidence)

    def test_frozen_whole_character_disagreement_counts(self):
        result = policy.complexity_summary(policy.load(policy.INPUT))
        self.assertEqual(result['disputedPositions'], 2129)
        self.assertEqual(result['resolvedPositions'], 1131)
        self.assertEqual(result['tiedPositions'], 998)
        self.assertEqual(result['fullyResolvedGlyphs'], 348)


if __name__ == '__main__':
    unittest.main()
