import hashlib
import importlib.util
import json
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('translation_senses', Path(__file__).with_name('import-translation-senses.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def decision(text, groups, **extra):
    return {'pinyin': 'test', 'recordedMeaning': text, 'meaningSha256': hashlib.sha256(text.encode()).hexdigest(),
            'groups': [{'units': indexes} for indexes in groups], 'rationale': 'Test editorial decision.', **extra}


class TranslationSenseTests(unittest.TestCase):
    def test_exact_spans_preserve_nested_parentheses_whitespace_and_delimiters(self):
        text = ' and ; together (with; nested (context)); with '
        units = module.gloss_units(text)
        self.assertEqual([u['text'] for u in units], ['and', 'together (with; nested (context))', 'with'])
        reconstructed, previous = '', 0
        for unit in units:
            self.assertEqual(text[unit['start']:unit['end']], unit['text'])
            reconstructed += text[previous:unit['start']] + unit['text']
            previous = unit['end']
        self.assertEqual(reconstructed + text[previous:], text)

    def test_malformed_parentheses_do_not_invent_boundaries(self):
        self.assertEqual(len(module.gloss_units('sum (math.; peace')), 1)

    def test_comma_boundaries_require_explicit_review_and_do_not_split_context(self):
        text = 'small, prefix micro-, trifling'
        self.assertEqual(len(module.gloss_units(text)), 1)
        selected = decision(text, [[0], [1], [2]], additionalBoundaries=[5, 20])
        row = module.compile_reading(selected, module.gloss_units(text, selected['additionalBoundaries']))
        self.assertEqual([s['text'] for s in row['senses']], ['small', 'trifling', 'prefix micro-'])
        self.assertEqual(row['senses'][-1]['kind'], 'prefix')
        with self.assertRaisesRegex(ValueError, 'contextual parenthesis'):
            module.gloss_units('with (flour, plaster)', [11])

    def test_every_gloss_must_belong_exactly_once(self):
        for groups in [[[0]], [[0, 1], [1]], [[0], [3]]]:
            text = 'and; with'
            with self.assertRaises(ValueError):
                module.compile_reading(decision(text, groups), module.gloss_units(text))

    def test_labels_and_notes_are_metadata_without_losing_source_units(self):
        text = '(joining two nouns) and; with (Taiwan pr. [han4]); (math.) sum'
        selected = decision(text, [[0, 1], [2]])
        selected['groups'][0]['primary'] = True
        row = module.compile_reading(selected, module.gloss_units(text))
        self.assertEqual(row['senses'][0]['glosses'], ['and', 'with'])
        self.assertEqual(row['senses'][0]['labels'], ['joining two nouns'])
        self.assertEqual(row['senses'][0]['taiwan_pr'], 'hàn')
        self.assertEqual(row['originalText'], text)
        self.assertEqual(row['sourceUnits'][1]['text'], 'with (Taiwan pr. [han4])')

    def test_classifiers_remain_senses_and_cl_lists_are_metadata(self):
        text = 'bird; CL:隻|只[zhi1]; classifier for birds'
        selected = decision(text, [[0], [2]], metadata=[{'kind': 'measure_words', 'unit': 1}])
        row = module.compile_reading(selected, module.gloss_units(text))
        self.assertEqual([s['kind'] for s in row['senses']], ['meaning', 'classifier'])
        self.assertEqual(row['measure_words'][0]['text'], 'CL:隻|只[zhi1]')

    def test_inline_cl_metadata_and_tai_lo_never_become_mandarin_senses(self):
        text = '(colloquial reading) blood (CL:滴 (dī))'
        row = module.compile_reading(decision(text, [[0]]), module.gloss_units(text))
        self.assertEqual(row['senses'][0]['glosses'], ['blood'])
        self.assertEqual(row['measure_words'][0]['text'], 'CL:滴 (dī)')
        text = '(Tw) oyster (from Taiwanese, Tai-lo pr. [ô])'
        row = module.compile_reading(decision(text, [[0]]), module.gloss_units(text))
        self.assertIsNone(row['senses'][0]['taiwan_pr'])
        self.assertEqual(row['senses'][0]['notes'][0]['readings'], [])
        self.assertEqual(row['senses'][0]['notes'][0]['kind'], 'non-mandarin-romanization')

    def test_a_taiwan_dictionary_source_does_not_make_a_reading_taiwan_only(self):
        text = '(Taiwan MOE dictionary reading) a mountain ridge'
        with self.assertRaisesRegex(ValueError, 'does not establish'):
            module.compile_reading(decision(text, [[0]], region='tw'), module.gloss_units(text))
        text = 'ordinary meaning; (Taiwan reading) regional meaning'
        with self.assertRaisesRegex(ValueError, 'does not establish'):
            module.compile_reading(decision(text, [[0], [1]], region='tw'), module.gloss_units(text))

    def test_inherited_qualifiers_keep_their_source_without_double_owning_it(self):
        text = '(Guoyu reading) (literary) first; second'
        selected = decision(text, [[0], [1]])
        selected['groups'][1].update(labelsFrom=[{'unit': 0, 'label': 'literary'}], notesFrom=[{'unit': 0}])
        row = module.compile_reading(selected, module.gloss_units(text))
        self.assertEqual(row['senses'][1]['labels'], ['literary'])
        self.assertTrue(row['senses'][1]['notes'][0]['inherited'])
        self.assertEqual(row['senses'][1]['sourceUnits'], [1])
        self.assertEqual(row['senses'][1]['category'], 'historical')

    def test_catalogue_identifiers_and_non_syllabic_tone_are_never_senses(self):
        text = '(alternative reading) sick; (alternative reading) Kang Xi radical 104'
        selected = decision(text, [[0]], metadata=[{'unit': 1, 'kind': 'catalogue'}])
        row = module.compile_reading(selected, module.gloss_units(text))
        self.assertEqual(len(row['senses']), 1)
        self.assertEqual(row['catalogueNotes'][0]['text'], '(alternative reading) Kang Xi radical 104')
        text = 'erhua suffix; no independent tone'
        selected = decision(text, [[0]], metadata=[{'unit': 1, 'kind': 'pronunciation', 'scope': 'reading'}])
        row = module.compile_reading(selected, module.gloss_units(text))
        self.assertEqual(row['pronunciationNotes'][0]['readings'], [])

    def test_descriptive_parentheses_and_english_reading_are_not_usage_or_phonetic_notes(self):
        text = '(standing) screen; reading a book; (TCM) channels'
        row = module.compile_reading(decision(text, [[0], [1], [2]]), module.gloss_units(text))
        self.assertEqual(row['senses'][0]['text'], '(standing) screen')
        self.assertEqual(row['senses'][1]['text'], 'reading a book')
        self.assertEqual(row['senses'][2]['labels'], ['TCM'])

    def test_uncertainty_flags_are_not_silently_removed(self):
        text = '; '.join(f'gloss{i}' for i in range(6))
        row = module.compile_reading(decision(text, [list(range(6))]), module.gloss_units(text))
        self.assertEqual((row['confidence'], row['review']), ('low', True))

    def test_reference_last_order_keeps_source_order_recoverable(self):
        text = 'old variant of 和 (hé); surname He; and; (math.) sum'
        row = module.compile_reading(decision(text, [[0], [1], [2], [3]]), module.gloss_units(text))
        self.assertEqual([s['sourceUnits'] for s in row['senses']], [[2], [3], [1], [0]])
        self.assertEqual(row['sourceUnits'][0]['text'], 'old variant of 和 (hé)')
        self.assertEqual(module.sense_kind('(literary) variant of 獲 (huò)'), 'variant')

    def test_changed_review_text_fails_closed(self):
        selected = decision('and; with', [[0, 1]])
        selected['recordedMeaning'] += ' changed'
        with self.assertRaisesRegex(ValueError, 'fingerprint'):
            module.compile_reading(selected, module.gloss_units(selected['recordedMeaning']))

    def test_compact_card_handoff_preserves_authored_first_sense_and_labels(self):
        outputs = module.build()
        leads = outputs[module.LEADS]
        yao = leads['entries']['要']['yào']
        self.assertEqual(yao['senses'][0], 'to want')
        self.assertEqual(len(yao['senses']) - 1, 8)
        self.assertEqual(yao['senses'][-1], '(bound form) important')
        self.assertEqual(yao['originalText'], outputs[module.RUNTIME]['entries']['要']['yào']['originalText'])

    def test_current_full_inventory_does_not_claim_pending_readings_reviewed(self):
        outputs = module.build()
        audit = outputs[module.AUDIT]
        self.assertEqual(audit['summary']['readingEntries'], len(audit['entries']))
        self.assertEqual(audit['summary']['benchmarkReadings'], 50)
        self.assertEqual(audit['summary']['reviewedReadings'], 3260)
        self.assertEqual(audit['summary']['reviewedReadings'] + audit['summary']['pendingReadings'], len(audit['entries']))
        self.assertEqual(sum(r['status'].startswith('pending-') for r in audit['entries']), audit['summary']['pendingReadings'])
        inventory = {(entry['glyph'], entry['pinyin']): entry for entry in audit['entries']}
        selection = json.loads((module.ROOT / 'importer/data/character-readings/post-expansion-selection.json').read_bytes())
        for case in selection['cases']:
            for pinyin in case['addedReadings']:
                self.assertEqual(inventory[(case['glyph'], pinyin)]['status'], 'pending-editorial-review')


if __name__ == '__main__':
    unittest.main()
