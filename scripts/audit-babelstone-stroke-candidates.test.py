"""Keep exact identities, independent occurrences, and byte-bound reviews safe."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('candidate_audit', Path(__file__).with_name('audit-babelstone-stroke-candidates.py'))
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class AuditTests(unittest.TestCase):
    def test_only_checkout_newlines_are_canonicalized(self):
        self.assertEqual(audit.fingerprint('𠂆\n 厂\n'.encode()), audit.fingerprint('𠂆\r\n 厂\r\n'.encode()))
        for changed in ['厂\n 𠂆\n', '𠂆\n厂\n', '𠂆\n 厂 \n']:
            self.assertNotEqual(audit.fingerprint('𠂆\n 厂\n'.encode()), audit.fingerprint(changed.encode()))
        self.assertNotEqual(audit.fingerprint(b'x\n', 'source-bytes'), audit.fingerprint(b'x\r\n', 'source-bytes'))

    def test_repeated_occurrences_keep_exact_paths_and_opaque_tokens(self):
        tree = audit.parse_ids('⿱𠂆⿰{50}𠂆')
        self.assertEqual(list(audit.leaves(tree)), [('𠂆', [0]), ('{50}', [1, 0]), ('𠂆', [1, 1])])
        self.assertTrue(audit.opaque('{50}'))
        self.assertTrue(audit.opaque('\ue000'))
        self.assertIsNone(audit.parse_ids('⿸𠂆'))
        self.assertIsNone(audit.parse_ids('〾⿸𠂆又'))

    def test_suggestion_does_not_transfer_another_glyphs_mapping(self):
        g = audit.parse_ids('⿸𠂆又')
        tree = audit.parse_ids('⿸厂又')
        mapping = {'bindings': {'strokeCount': 4}, 'mapping': {'groups': [
            {'glyph': '厂', 'path': [0], 'strokeIndices': [0, 1]},
            {'glyph': '又', 'path': [1], 'strokeIndices': [2, 3]}]}}
        before = copy.deepcopy(mapping)
        self.assertEqual(audit.suggestion('𠂆', [0], g, tree, mapping), [0, 1])
        self.assertEqual(mapping, before)
        # If another component lacks a partition, even a plausible complement is held.
        mapping['mapping']['groups'].pop()
        self.assertIsNone(audit.suggestion('𠂆', [0], g, tree, mapping))

    def test_stale_geometry_never_gets_newline_forgiveness(self):
        geometry = {'strokes': ['M0 0L1 1'], 'medians': [[[0, 0], [1, 1]]]}
        raw = json.dumps(geometry).encode() + b'\n'
        tree = {'glyph': '𠂆'}
        record = {'bindings': {'treeChecksum': audit.tree_checksum(tree), 'geometryChecksum': audit.sha(raw), 'strokeCount': 1},
                  'mapping': {'groups': [], 'unknownStrokeIndices': [0]}}
        self.assertIsNone(audit.bound_mapping(record, tree, geometry, raw))
        self.assertEqual(audit.bound_mapping(record, tree, geometry, raw.replace(b'\n', b'\r\n')), 'original-geometry-byte-checksum-mismatch')
        self.assertEqual(audit.bound_mapping(record, {'glyph': '厂'}, geometry, raw), 'current-tree-checksum-mismatch')

    def evidence(self, parent, names=('撇', '撇'), indices=(0, 1)):
        medians = [[[90, 90], [20, 70]], [[30, 70], [5, 0]], [[0, 90], [90, 0]]]
        return {'parent': parent, 'boundaryStatus': 'exact-boundary', 'usableGeometry': True,
                'strokeIndices': list(indices), 'sequence': audit.normalized_sequence(medians, indices, list(names) + ['捺'])}

    def test_distinct_parent_votes_and_exceptions(self):
        first, second = self.evidence('反'), self.evidence('斤')
        self.assertEqual(audit.classify([first, second])[0], 'derived-candidate-unanimous')
        self.assertEqual(audit.classify([first, copy.deepcopy(first)])[0], 'derived-candidate-single-parent')
        ambiguous = {'parent': '戶', 'boundaryStatus': 'ambiguous-boundary', 'usableGeometry': True}
        self.assertEqual(audit.classify([first, second, ambiguous])[0], 'derived-candidate-with-exceptions')
        disagreement = self.evidence('盾', names=('竖撇', '撇'))
        self.assertEqual(audit.classify([first, disagreement])[0], 'conflict')
        self.assertEqual(audit.classify([first, second, disagreement])[0], 'derived-candidate-with-exceptions')
        self.assertEqual(audit.classify([ambiguous])[0], 'ambiguous-boundary')
        self.assertEqual(audit.classify([{'parent': 'X', 'boundaryStatus': 'unavailable', 'usableGeometry': False}])[0], 'insufficient-evidence')

    def test_missing_names_are_not_fabricated_or_unanimous(self):
        a, b = self.evidence('反'), self.evidence('斤')
        b['sequence'][0]['name'] = None
        self.assertEqual(audit.classify([a, b])[0], 'derived-candidate-with-exceptions')
        self.assertIsNone(b['sequence'][0]['name'])

    def test_stale_review_and_unaccounted_neighbor_fail_closed(self):
        occurrence = {'parent': '反', 'expression': '⿸𠂆又', 'qualifiers': 'GHPV',
                      'treeChecksum': 'tree', 'geometryChecksum': 'geometry', 'strokeCount': 4, 'usableGeometry': True}
        reviewed = {**occurrence, 'strokeIndices': [0, 1], 'boundaryStatus': 'exact-boundary',
                    'otherPartsAccounting': [{'remainingStrokeIndices': [2, 3]}]}
        audit.validate_review(reviewed, occurrence)
        for field in ('expression', 'qualifiers', 'treeChecksum', 'geometryChecksum', 'strokeCount'):
            stale = {**occurrence, field: 'changed'}
            with self.assertRaisesRegex(ValueError, 'Stale occurrence review'):
                audit.validate_review(reviewed, stale)
        with self.assertRaisesRegex(ValueError, 'no longer has matching recorded geometry'):
            audit.validate_review(reviewed, {**occurrence, 'usableGeometry': False})
        for other in ([2], [1, 2, 3], [2, 2, 3]):
            with self.assertRaisesRegex(ValueError, 'partition'):
                audit.validate_review({**reviewed, 'otherPartsAccounting': [{'remainingStrokeIndices': other}]}, occurrence)

    def test_record_kinds_and_duplicate_family_keys_remain_separate(self):
        families = {'𠂆': [{'family': 1, 'formKey': '1-1', 'heading': '一'},
                           {'family': 2, 'formKey': '2-1', 'heading': '丨'}]}
        identities = audit.identities('𠂆', {'𠂆': ['Characters', 'Components']}, families)
        self.assertEqual([x['recordId'] for x in identities],
            ['Characters:𠂆', 'Components:𠂆', 'Radicals:一:variant:1-1', 'Radicals:丨:variant:2-1'])

    def test_count_matched_source_name_cannot_override_contradictory_median(self):
        sequence = audit.normalized_sequence([[[10, 90], [10, 0]]], [0], ['横'])
        self.assertIsNone(sequence[0]['name'])
        self.assertEqual(sequence[0]['recordedName'], '横')
        self.assertEqual(sequence[0]['direction'], 'down')

    def test_actual_e20086_candidate_preserves_factory_label_and_held_boundary(self):
        report = json.loads((audit.OUT / 'audit.json').read_bytes())
        target = next(row for row in report['records'] if row['targetGlyph'] == '𠂆')
        self.assertEqual(target['status'], 'derived-candidate-with-exceptions')
        self.assertTrue(target['inferred'])
        self.assertIn('Inferred from: 反、斤、盾、质', target['inferenceNote'])
        self.assertIn('㐆、戶、虒', target['inferenceNote'])
        self.assertEqual([x['name'] for x in target['candidateSequence']], ['撇', '撇'])
        self.assertEqual(target['recordIdentities'][0]['recordId'], 'Characters:𠂆')
        parents = {row['parent']: row for row in target['evidence']}
        self.assertEqual(parents['反']['expression'], '⿸𠂆又')
        self.assertEqual(parents['反']['strokeIndices'], [0, 1])
        source = json.loads((audit.ROOT / 'public/data/character-enrichment/53cd.json').read_bytes())['record']
        self.assertEqual(parents['反']['recordedMapping'], source['mapping'])
        self.assertEqual(source['mapping']['groups'][0]['glyph'], '厂')
        self.assertEqual(parents['戶']['boundaryStatus'], 'ambiguous-boundary')
        self.assertIsNone(parents['戶']['strokeIndices'])
        self.assertEqual(parents['虒']['strokeNames'], ['撇', '竖撇'])
        self.assertTrue(target['compoundPositionBias'])

    def test_every_bound_repo_input_survives_both_checkout_styles(self):
        report = json.loads((audit.OUT / 'audit.json').read_bytes())
        for path, binding in report['inputs'].items():
            raw = (audit.ROOT / path).read_bytes()
            with self.subTest(path=path):
                self.assertEqual(audit.fingerprint(raw, binding['mode']), binding['sha256'])
                if binding['mode'] == 'repository-text-lf':
                    lf = raw.replace(b'\r\n', b'\n')
                    self.assertEqual(audit.fingerprint(lf), binding['sha256'])
                    self.assertEqual(audit.fingerprint(lf.replace(b'\n', b'\r\n')), binding['sha256'])

    def test_runtime_handoff_keeps_exact_ids_and_excludes_unresolved_targets(self):
        report = json.loads((audit.OUT / 'audit.json').read_bytes())
        runtime = json.loads(audit.RUNTIME.read_bytes())
        expected = {identity['recordId'] for row in report['records'] if row['candidateSequence'] is not None
                    for identity in row['recordIdentities']}
        direct_records = {key for key, row in runtime['records'].items() if not row.get('sourceDerivation')}
        self.assertEqual(direct_records, expected)
        self.assertEqual(len(direct_records), report['summary']['candidateRecords'])
        self.assertEqual(runtime['recordCount'], len(runtime['records']))
        self.assertEqual(runtime['glyphs']['𠂆'], ['Characters:𠂆'])
        self.assertNotIn('Characters:厂', runtime['records'])
        self.assertNotIn('Characters:尓', runtime['records'])
        self.assertNotIn('Characters:㕣', runtime['records'])
        self.assertEqual(runtime['records']['Components:𦥑']['recordKind'], 'Components')
        self.assertEqual(runtime['records']['Characters:𠂆']['sequence'][0]['name'], '撇')
        self.assertEqual(runtime['records']['Characters:𠂆']['sequence'][1]['name'], '撇')

    def test_runtime_handoff_retains_parent_bindings_and_enables_derived_practice(self):
        runtime = json.loads(audit.RUNTIME.read_bytes())
        binding = runtime['auditBinding']
        self.assertEqual(audit.fingerprint((audit.ROOT / binding['file']).read_bytes(), binding['checksumMode']), binding['sha256'])
        self.assertFalse(runtime['consumerPolicy']['standaloneGeometry'])
        self.assertTrue(runtime['consumerPolicy']['scoringAllowed'])
        self.assertEqual(runtime['schemaVersion'], 2)
        for record_id, record in runtime['records'].items():
            if record.get('sourceDerivation'):
                continue  # Separately source-bound and tested in source-derived-strokes.test.py.
            with self.subTest(record_id=record_id):
                self.assertTrue(record['inferred'])
                self.assertIn('Derived from character occurrences (unverified)', record['inferenceNote'])
                self.assertEqual(len(record['sequence']), record['strokeCount'])
                self.assertNotIn('strokes', record)
                self.assertNotIn('medians', record)
                self.assertTrue(all('path' not in item for item in record['sequence']))
                self.assertTrue(record['practice']['traceAllowed'])
                self.assertTrue(record['practice']['recallAllowed'])
                raw_geometry = (audit.ROOT / ('public' + record['geometry']['file'])).read_bytes()
                self.assertEqual(audit.sha(raw_geometry), record['geometry']['sha256'])
                geometry = json.loads(raw_geometry)
                self.assertEqual(geometry['recordId'], record_id)
                self.assertEqual(geometry['character'], record['glyph'])
                self.assertTrue(geometry['derived'])
                self.assertEqual(len(geometry['strokes']), record['strokeCount'])
                self.assertEqual(len(geometry['medians']), record['strokeCount'])
                for parent in record['parentOccurrences']:
                    source = json.loads((audit.ROOT / f'public/data/character-enrichment/{ord(parent["parent"]):x}.json').read_bytes())['record']
                    self.assertEqual(parent['treeChecksum'], source['bindings']['treeChecksum'])
                    self.assertEqual(parent['geometryChecksum'], source['bindings']['geometryChecksum'])
                    self.assertEqual(parent['strokeCount'], source['bindings']['strokeCount'])

    def test_extracted_paths_preserve_every_source_command_point_and_order(self):
        runtime = json.loads(audit.RUNTIME.read_bytes())
        for record_id, record in runtime['records'].items():
            if record.get('sourceDerivation'):
                continue
            geometry = json.loads((audit.ROOT / ('public' + record['geometry']['file'])).read_bytes())
            source = geometry['source']
            parent_raw = (audit.ROOT / source['parentGeometryFile']).read_bytes()
            self.assertEqual(audit.sha(parent_raw), source['geometryChecksum'])
            parent = json.loads(parent_raw)
            scale = geometry['transform']['scale']
            shift = geometry['transform']['translate']
            self.assertGreater(scale, 0)
            with self.subTest(record_id=record_id):
                for position, source_index in enumerate(source['strokeIndices']):
                    before = audit.path_segments(parent['strokes'][source_index])
                    after = audit.path_segments(geometry['strokes'][position])
                    self.assertEqual([cmd for cmd, _ in before], [cmd for cmd, _ in after])
                    for (_, original), (_, extracted) in zip(before, after):
                        self.assertEqual(len(original), len(extracted))
                        for i, (a, b) in enumerate(zip(original, extracted)):
                            self.assertAlmostEqual(a * scale + shift[i % 2], b, places=5)
                    original_median = parent['medians'][source_index]
                    median = geometry['medians'][position]
                    self.assertEqual(len(original_median), len(median))
                    for a, b in zip(original_median, median):
                        for k in (0, 1):
                            self.assertAlmostEqual(a[k] * scale + shift[k], b[k], places=5)

    def test_catalogue_count_differences_are_notes_on_the_derived_form(self):
        runtime = json.loads(audit.RUNTIME.read_bytes())
        differences = [row for row in runtime['records'].values() if row['countDifference'] and not row.get('sourceDerivation')]
        self.assertEqual(len(differences), 6)
        for row in differences:
            self.assertNotEqual(row['strokeCount'], row['recordedStrokeCount'])
            self.assertIn(f"catalogue records {row['recordedStrokeCount']} strokes", row['inferenceNote'])
            self.assertTrue(row['practice']['traceAllowed'])

    def test_shape_and_direction_disagreement_survives_matching_names(self):
        a = self.evidence('反')
        b = copy.deepcopy(a)
        b['sequence'][0]['end'] = [1, 0]
        b['sequence'][0]['start'] = [0, 1]
        self.assertFalse(audit.compare_sequences(a['sequence'], b['sequence'])['agrees'])
        b = copy.deepcopy(a)
        b['sequence'][0]['comparisonSamples'] = [[0, 0]] * 17
        self.assertFalse(audit.compare_sequences(a['sequence'], b['sequence'])['agrees'])


if __name__ == '__main__':
    unittest.main()
