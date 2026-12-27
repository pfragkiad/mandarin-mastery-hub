"""Check source-bound constructions, contextual identities and every affine vertex."""
import importlib.util
import json
from pathlib import Path
import unittest

HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location('audit', HERE / 'audit-babelstone-stroke-candidates.py')
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class SourceConstructionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.runtime = json.loads(audit.RUNTIME.read_bytes())
        cls.records = {k: v for k, v in cls.runtime['records'].items() if v.get('sourceDerivation')}
        cls.report = json.loads((audit.ROOT / 'reports/source-derived-strokes/audit.json').read_bytes())

    def test_exact_counts_and_enabled_practice(self):
        self.assertEqual(len(self.records), 70)
        self.assertEqual(sum(r['sourceDerivation']['kind'] == 'source-attested-repetition' for r in self.records.values()), 69)
        self.assertEqual(self.runtime['drawableGlyphCount'], 123)
        for key, record in self.records.items():
            self.assertEqual(key, 'Characters:' + record['glyph'])
            self.assertTrue(all(record['practice'][k] for k in ('drawAllowed', 'traceAllowed', 'recallAllowed', 'scoringAllowed')))
            self.assertTrue(all(not p['directG'] for p in record['parentOccurrences']))
            self.assertEqual(record['sourceDerivation']['partCount'], len(record['sourceParts']))

    def test_removal_is_exactly_the_four_outer_strokes_of_you(self):
        row = self.records['Characters:冇']
        self.assertEqual(row['strokeCount'], 4)
        self.assertEqual(row['sourceParts'][0]['parent'], '有')
        self.assertEqual(row['sourceParts'][0]['strokeIndices'], [0, 1, 2, 3])
        self.assertEqual([s['name'] for s in row['sequence']], ['横', '撇', '竖', '横折钩'])
        self.assertIn('removal of the two inner strokes from 有', row['sourceDerivation']['evidenceText'])

    def test_source_pins_and_both_checkout_styles(self):
        for path, binding in self.report['inputs'].items():
            raw = (audit.ROOT / path).read_bytes()
            self.assertEqual(audit.fingerprint(raw, binding['mode']), binding['sha256'], path)
            if binding['mode'] == 'repository-text-lf':
                lf = raw.replace(b'\r\n', b'\n')
                self.assertEqual(audit.fingerprint(lf), binding['sha256'])
                self.assertEqual(audit.fingerprint(lf.replace(b'\n', b'\r\n')), binding['sha256'])

    def test_repeated_parts_are_ordered_by_rows_then_columns(self):
        for row in self.records.values():
            if row['sourceDerivation']['kind'] != 'source-attested-repetition':
                continue
            parts = row['sourceParts']
            positions = [(-p['transform']['layoutBox'][1], p['transform']['layoutBox'][0]) for p in parts]
            self.assertEqual(positions, sorted(positions), row['glyph'])
            for part in parts:
                self.assertEqual(part['strokeIndices'], list(range(part['strokeCount'])))
        self.assertEqual([p['parent'] for p in self.records['Characters:𣡾']['sourceParts']], ['果'] * 4)
        self.assertEqual([p['parent'] for p in self.records['Characters:𡦪']['sourceParts']], ['子'] * 6)
        self.assertEqual([p['parent'] for p in self.records['Characters:𩙡']['sourceParts']], ['風'] * 4)

    def test_contextual_form_retains_its_separate_exact_identity(self):
        parts = self.records['Characters:𠆧']['sourceParts']
        self.assertEqual([p['parent'] for p in parts], ['亻', '人'])
        self.assertEqual(parts[0]['contextualFamilyForm'], {'family': 9, 'formKey': '9-1', 'canonical': '人'})
        self.assertNotEqual(parts[0]['geometryChecksum'], parts[1]['geometryChecksum'])

    def test_transforms_preserve_every_original_curve_and_median(self):
        for row in self.records.values():
            raw = (audit.ROOT / ('public' + row['geometry']['file'])).read_bytes()
            self.assertEqual(audit.sha(raw), row['geometry']['sha256'])
            asset = json.loads(raw)
            self.assertEqual(asset['sourceDerivation'], row['sourceDerivation'])
            self.assertEqual(asset['parts'], row['sourceParts'])
            cursor = 0
            for part in asset['parts']:
                self.assertNotIn('inferred-stroke-outlines', part['geometryFile'])
                original_raw = (audit.ROOT / part['geometryFile']).read_bytes()
                self.assertEqual(audit.sha(original_raw), part['geometryChecksum'])
                original = json.loads(original_raw)
                scale, shift = part['transform']['scale'], part['transform']['translate']
                self.assertTrue(all(s > 0 for s in scale))
                for source_index in part['strokeIndices']:
                    before = audit.path_segments(original['strokes'][source_index])
                    after = audit.path_segments(asset['strokes'][cursor])
                    self.assertEqual([cmd for cmd, _ in before], [cmd for cmd, _ in after])
                    for (_, a), (_, b) in zip(before, after):
                        self.assertEqual(len(a), len(b))
                        for k, (x, y) in enumerate(zip(a, b)):
                            self.assertAlmostEqual(x * scale[k % 2] + shift[k % 2], y, places=5)
                    median = asset['medians'][cursor]
                    self.assertEqual(len(median), len(original['medians'][source_index]))
                    for a, b in zip(original['medians'][source_index], median):
                        for k in (0, 1):
                            self.assertAlmostEqual(a[k] * scale[k] + shift[k], b[k], places=5)
                    cursor += 1
            self.assertEqual(cursor, row['strokeCount'])

    def test_count_and_recorded_order_exceptions_stay_visible(self):
        differences = {row['glyph']: (row['strokeCount'], row['recordedStrokeCount']) for row in self.records.values() if row['countDifference']}
        self.assertEqual(differences, {'䖃': (24, 27), '𤆁': (36, 35)})
        self.assertEqual({row['glyph'] for row in self.records.values() if row['recordedAlternativeDiffers']}, {'燚', '犇'})
        for row in self.records.values():
            if row['countDifference']:
                self.assertIn(f"catalogue records {row['recordedStrokeCount']} strokes", row['inferenceNote'])
            if row['recordedAlternativeDiffers']:
                self.assertTrue(row['recordedAlternativeStrokeNames'])
                self.assertIn('cnchar-order sequence differs', row['inferenceNote'])


if __name__ == '__main__':
    unittest.main()
