"""Source fidelity, held/Pass boundaries, identity preservation and portable hashes."""
import copy
import importlib.util
import json
from pathlib import Path
import sys
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
spec = importlib.util.spec_from_file_location('reconciliation', Path(__file__).with_name('reconcile-lesson-examples.py'))
r = importlib.util.module_from_spec(spec)
spec.loader.exec_module(r)


class ReconciliationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.review = json.loads(r.REVIEW.read_bytes())
        cls.entries = {e['id']: e for e in r.read_vocabulary()['entries']}
        cls.accepted, cls.held = r.load_evidence()
        spec = importlib.util.spec_from_file_location('lesson_validator', r.ROOT / 'src/data/study_lessons/core/validate_core.py')
        cls.validator = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.validator)
        cls.first = cls.review['lessons'][0]
        cls.current = json.loads((r.ROOT / cls.first['path']).read_bytes())
        cls.original = r.restore_original(cls.current, cls.first)

    def source_item(self, lesson, row):
        doc = r.restore_original(json.loads((r.ROOT / lesson['path']).read_bytes()), lesson)
        return doc['sections']['vocabulary']['items'][row['index']]

    def test_complete_source_bound_handoff_and_idempotence(self):
        writes, audit = r.generate()
        self.assertEqual(audit['beforeCounts'], {'matching': 5475, 'tatoeba_only_additions': 287, 'held_example_differences': 249})
        self.assertEqual(audit['after']['topicItemsChecked'], 6011)
        self.assertEqual(audit['after']['tupleDifferences'], 0)
        self.assertEqual(audit['after']['exampleOccurrences'], 12057)
        self.assertEqual(audit['after']['itemsWithoutExamples'], 24)
        self.assertEqual(audit['after']['addedPassOccurrences'], 312)
        self.assertEqual(audit['after']['removedHeldOccurrences'], 277)
        for path, raw in writes.items():
            self.assertEqual(r.text_bytes(path.read_bytes()), r.text_bytes(raw), str(path))
        # Lazy browser files carry the same complete handoff, not stale source copies.
        for record in self.review['lessons']:
            path = Path(record['path'])
            public = r.ROOT / 'public/data/study_lessons/lessons' / path.relative_to('src/data/study_lessons/lessons')
            self.assertEqual(json.loads(public.read_bytes()), json.loads((r.ROOT / path).read_bytes()))

    def test_juede_retains_local_ids_notes_and_exact_pass_attribution(self):
        row = next(x for x in self.first['items'] if self.entries[x['vocabularyEntryId']]['simplified'] == '觉得')
        item = self.source_item(self.first, row)
        entry = self.entries[row['vocabularyEntryId']]
        result, change = r.reconcile_item(item, entry, self.held)
        self.assertEqual(change['category'], 'tatoeba_only_additions')
        self.assertEqual([x['id'] for x in result[:2]], ['ex-096-1', 'ex-096-2'])
        for before, after in zip(item['examples'], result):
            self.assertTrue(all(after[k] == v for k, v in before.items()))
        self.assertEqual(result[2]['sourceReference'], entry['examples'][2]['sourceReference'])
        self.assertEqual(result[2]['sourceReference']['review']['status'], 'Pass')
        self.assertEqual(result[2]['vocabulary_entry_id'], '16ba283f-d85d-4304-9886-d6c78ce79e88')

    def test_every_removed_occurrence_is_exactly_held_and_no_rewrite_is_applied(self):
        removed = []
        for lesson in self.review['lessons']:
            for row in lesson['items']:
                entry = self.entries[row['vocabularyEntryId']]
                result, change = r.reconcile_item(self.source_item(lesson, row), entry, self.held)
                self.assertEqual(r.tuples(result), r.tuples(entry['examples'], True))
                for ex in change['removed']:
                    source, review = self.held[(entry['id'], ex['vocabularyExampleId'])]
                    self.assertEqual(ex['tuple'], list(r.tuples([source], True)[0]))
                    self.assertEqual(ex['status'], review['reviewer_status'])
                    removed.append(ex)
        self.assertEqual(len(removed), 277)
        self.assertEqual(sum(x['status'] == 'Needs_Fix' for x in removed), 60)
        self.assertEqual(sum(x['status'] == 'Minor_Review' for x in removed), 217)

    def test_removed_examples_leave_no_dangling_links_or_retargeted_grammar(self):
        grammar_count = featured_count = 0
        for record in self.review['lessons']:
            current = json.loads((r.ROOT / record['path']).read_bytes())
            original = r.restore_original(current, record)
            changes = record['unavailableReferences']
            self.assertEqual(r.unavailable_references(original, record['items']), changes)
            removed = {ex['lessonExampleId'] for row in record['items'] for ex in row['removed']}
            examples = {ex['id'] for item in current['sections']['vocabulary']['items'] for ex in item['examples']}
            self.assertTrue(set(current['sections'].get('featured_example_ids', [])) <= examples)
            for point in current['sections'].get('grammar_points', []):
                self.assertTrue('example_id' not in point or point['example_id'] in examples)
            for change in changes['grammar']:
                self.assertIn(change['before']['example_id'], removed)
                expected = {k: v for k, v in change['before'].items() if k != 'example_id'}
                self.assertEqual(change['after'], expected)
                self.assertEqual(current['sections']['grammar_points'][change['index']], expected)
                grammar_count += 1
            if changes['featured'] is not None:
                before, after = changes['featured']['before'], changes['featured']['after']
                self.assertEqual(after, [identity for identity in before if identity not in removed])
                featured_count += len(before) - len(after)
        self.assertEqual((grammar_count, featured_count), (19, 30))
        invalid = copy.deepcopy(self.current)
        invalid['sections']['featured_example_ids'] = ['unavailable-example']
        with self.assertRaisesRegex(ValueError, 'unresolved runtime example reference'):
            self.validator.checks_lesson(invalid)

    def test_unexplained_removal_or_duplicate_tuple_fails(self):
        row = self.first['items'][0]
        item = self.source_item(self.first, row)
        entry = self.entries[row['vocabularyEntryId']]
        unknown = copy.deepcopy(item)
        unknown['examples'][0]['english'] += ' changed'
        with self.assertRaisesRegex(ValueError, 'Unexplained removal'):
            r.reconcile_item(unknown, entry, self.held)
        duplicate = copy.deepcopy(item)
        duplicate['examples'].append(copy.deepcopy(duplicate['examples'][0]))
        with self.assertRaisesRegex(ValueError, 'Ambiguous duplicate'):
            r.reconcile_item(duplicate, entry, self.held)

    def test_changed_attribution_or_unselected_id_fails(self):
        entry = next(e for e in self.entries.values() if any(ex.get('linguisticSource') == 'tatoeba' for ex in e['examples']))
        changed = copy.deepcopy(entry)
        ex = next(ex for ex in changed['examples'] if ex.get('linguisticSource') == 'tatoeba')
        ex['sourceReference']['english']['author'] = 'another contributor'
        with self.assertRaisesRegex(ValueError, 'Changed selected tuple/attribution'):
            r.validate_selected(changed, self.accepted)
        ex['id'] = 'unselected-id'
        with self.assertRaisesRegex(ValueError, 'Unselected Tatoeba'):
            r.validate_selected(changed, self.accepted)

    def test_ambiguous_or_non_current_syllabus_identity_fails(self):
        entry = copy.deepcopy(self.entries[self.first['items'][0]['vocabularyEntryId']])
        other = copy.deepcopy(entry)
        other['id'] = 'another-record'
        with self.assertRaisesRegex(ValueError, 'Ambiguous HSK identity/headword'):
            r.vocabulary_indexes([entry, other])
        entry['hskSource']['sourceId'] = '999999'
        with self.assertRaisesRegex(ValueError, 'Non-current HSK source identity'):
            r.vocabulary_indexes([entry])

    def test_changing_teaching_question_progress_or_word_identity_fails(self):
        for field in ('lesson_id', 'learning_objectives', 'progress'):
            changed = copy.deepcopy(self.current)
            changed[field] = 'changed'
            with self.assertRaisesRegex(ValueError, 'Changed (lesson identity|source-bound lesson context)'):
                r.restore_original(changed, self.first)
        changed = copy.deepcopy(self.current)
        changed['sections']['practice']['questions'][0]['id'] = 'different-question'
        with self.assertRaisesRegex(ValueError, 'Changed source-bound lesson context'):
            r.restore_original(changed, self.first)
        changed = copy.deepcopy(self.current)
        changed['sections']['vocabulary']['items'][self.first['items'][0]['index']]['hanzi'] = '另一词'
        with self.assertRaisesRegex(ValueError, 'Changed source-bound lesson context'):
            r.restore_original(changed, self.first)

    def test_repository_text_fingerprints_and_source_bindings_in_both_checkout_styles(self):
        for record in self.review['lessons']:
            raw = (r.ROOT / record['path']).read_bytes()
            lf = r.text_bytes(raw)
            crlf = lf.replace(b'\n', b'\r\n')
            self.assertEqual(r.sha(r.text_bytes(lf)), r.sha(r.text_bytes(crlf)))
            for checkout in (lf, crlf):
                restored = r.restore_original(json.loads(checkout), record)
                self.assertEqual(r.sha(r.encoded(restored)), record['beforeCanonicalSha256'])
            self.assertEqual(r.preserve_newlines(lf, crlf), crlf)
        # Glyph identities, Unicode composition, meaningful spaces and order
        # remain significant. Only the newline representation is portable.
        self.assertNotEqual(r.sha(r.text_bytes('𠂆 厂 é\n'.encode())), r.sha(r.text_bytes('𠂆 厂 é\n'.encode())))
        self.assertNotEqual(r.sha(r.text_bytes(b'a b\n')), r.sha(r.text_bytes(b'a  b\n')))
        self.assertNotEqual(r.sha(r.text_bytes(b'a\nb\n')), r.sha(r.text_bytes(b'b\na\n')))
        for name, binding in self.review['sourceBindings'].items():
            self.assertEqual(binding['mode'], 'exact-bytes')
            self.assertEqual(r.sha((r.ROOT / name).read_bytes()), binding['sha256'])

    def test_original_schema_constraints_and_runtime_pattern_guards_remain(self):
        original = copy.deepcopy(self.original)
        original['sections']['vocabulary']['items'][0]['examples'] = []
        with self.assertRaises(ValueError):
            self.validator.checks_lesson(original)
        runtime = copy.deepcopy(self.current)
        del runtime['sections']['teaching_plan']['patterns'][0]['pattern_pseudo_translation']
        with self.assertRaisesRegex(ValueError, 'pattern_pseudo_translation'):
            self.validator.checks_lesson(runtime)
        runtime = copy.deepcopy(self.current)
        runtime['sections']['teaching_plan']['review']['entry_ids'] = [999999]
        with self.assertRaisesRegex(ValueError, 'review.entry_ids'):
            self.validator.checks_lesson(runtime)
        runtime = copy.deepcopy(self.current)
        runtime['sections']['teaching_plan']['dialogue']['turns'][0]['hanzi'] = runtime['sections']['vocabulary']['items'][0]['examples'][0]['hanzi']
        with self.assertRaisesRegex(ValueError, 'duplicate existing detail-card examples'):
            self.validator.checks_lesson(runtime)


if __name__ == '__main__':
    unittest.main()
