"""Checks complete mixed-length scope, exact previews and review-only behavior."""
import importlib.util
import json
from pathlib import Path
import re
import unittest

spec = importlib.util.spec_from_file_location('longer_review', Path(__file__).with_name('gather-longer-stroke-name-review.py'))
review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)


class LongerPriorityReviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.runtime_before = review.web.sha(review.RUNTIME.read_bytes())
        cls.data = review.build()

    def test_complete_rule_scope_is_separate_from_tied_longest_positions(self):
        s = self.data['summary']
        self.assertEqual((s['positions'], s['glyphs']), (1151, 658))
        self.assertEqual((s['originalSingleWinnerPositions'], s['originalSingleWinnerGlyphs']), (1131, 657))
        self.assertEqual(s['currentlyAppliedSingleWinnerPositions'], 1130)
        self.assertEqual(s['heldNativePositions'], 1)
        self.assertEqual(s['additionalTiedLongestPositions'], 20)
        positions = [(row['glyph'], row['strokeNumber']) for group in self.data['groups'] for row in group['entries']]
        self.assertEqual(len(set(positions)), len(positions))

    def test_held_heart_record_is_not_reported_as_an_applied_choice(self):
        row = next(row for group in self.data['groups'] for row in group['entries']
                   if row['glyph'] == '心' and row['strokeNumber'] == 2)
        self.assertIsNone(row['currentRuntimeName'])
        self.assertEqual(row['lengthRuleChoice'], ['扁斜钩'])
        self.assertEqual(row['originalDisposition'], 'existing-recorded-alternatives')

    def test_inventory_contains_every_current_longer_priority_application(self):
        runtime = review.policy.load(review.RUNTIME_SNAPSHOT)['records']
        actual = {(glyph, i + 1) for glyph, record in runtime.items() for i, stroke in enumerate(record['strokes'])
                  if stroke.get('resolution') == 'more-complex-name'}
        inventory = {(row['glyph'], row['strokeNumber']) for group in self.data['groups'] for row in group['entries']
                     if row['currentRuntimeResolution'] == 'more-complex-name'}
        self.assertEqual(actual, inventory)

    def test_reference_findings_never_apply_or_approve_changes(self):
        for group in self.data['groups']:
            for row in group['entries']:
                self.assertFalse(row['approved'])
                self.assertEqual(row['reviewState'], 'pending')
                self.assertFalse(row['referenceComparison']['appliedToRuntime'])
        self.assertEqual(self.data['summary']['runtimeChanges'], 0)
        self.assertEqual(self.runtime_before, review.web.sha(review.RUNTIME.read_bytes()))

    def test_html_retains_exact_evidence_json_including_source_kind(self):
        html = review.html(self.data)
        payload = re.search(r'<script id="data" type="application/json">(.*?)</script>', html, re.S)[1]
        self.assertEqual(json.loads(payload), self.data)
        self.assertIn('value="longer-single-winner"', html)
        self.assertIn('value="longer-tied-winners"', html)


if __name__ == '__main__':
    unittest.main()
