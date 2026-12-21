"""Verify pronunciation-note scope and preservation of earlier source decisions."""
import copy
import importlib.util
import json
from pathlib import Path
import sys
import unittest

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('reading_notes', Path(__file__).with_name('prepare-catalogue-reading-notes.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class PronunciationNoteTests(unittest.TestCase):
    def test_explicit_taiwan_priority_uses_recorded_script_and_retains_every_meaning(self):
        scope = {'entry': '獺 獭 [ta3] /otter/Taiwan pr. [ta4]/', 'senseIndex': 1,
                 'numbered': 'ta4', 'scope': 'whole-headword-entry'}
        meanings = {'tǎ': 'original otter meaning', 'tà': '(Taiwan reading) otter'}
        additions = {'tà': {'scopes': [scope]}}
        priority = {'recordedScript': 'Traditional', 'policy': 'taiwan-primary-for-recorded-traditional', 'primary': 'tà'}
        result = module.prioritize_readings(['獺', 'tǎ', '', '', 'Traditional'], meanings, additions, priority)
        self.assertEqual(list(result), ['tà', 'tǎ'])
        self.assertEqual(dict(result), meanings)
        self.assertEqual(list(meanings), ['tǎ', 'tà'])
        self.assertEqual(list(module.prioritize_readings(['獭', 'tǎ', '', '', 'Simplified'], meanings, additions, None)), ['tǎ', 'tà'])
        with self.assertRaisesRegex(ValueError, 'recorded Traditional'):
            module.prioritize_readings(['獭', 'tǎ', '', '', 'Simplified'], meanings, additions, priority)
        alternative = {**scope, 'entry': '獺 獭 [ta3] /otter/also pr. [ta4]/'}
        with self.assertRaisesRegex(ValueError, 'exact Taiwan'):
            module.prioritize_readings(['獺', 'tǎ', '', '', 'Traditional'], meanings, {'tà': {'scopes': [alternative]}}, priority)

    def test_whole_entry_note_keeps_its_own_headword_meanings(self):
        value = {'entry': '甲 甲 [jia3] /first sense/used in 例[li4]/Taiwan pr. [jia4]/',
                 'senseIndex': 2, 'numbered': 'jia4', 'scope': 'whole-headword-entry'}
        qualifier, senses = module.note_senses(value)
        self.assertEqual(qualifier, 'Taiwan reading')
        self.assertEqual(senses, ['first sense', 'used in 例 (lì)'])
        value['numbered'] = 'li4'
        with self.assertRaisesRegex(ValueError, 'does not attest'):
            module.note_senses(value)

    def test_embedded_notice_cannot_be_promoted_to_the_whole_entry(self):
        value = {'entry': '和 和 [he2] /and; with (Taiwan pr. [han4])/(math.) sum/harmonious/',
                 'senseIndex': 0, 'numbered': 'han4', 'scope': 'whole-headword-entry'}
        with self.assertRaisesRegex(ValueError, 'cannot apply to the entire'):
            module.note_senses(value)
        value.update(scope='selected-senses', meaningSenseIndexes=[0])
        self.assertEqual(module.note_senses(value), ('Taiwan reading', ['and; with']))

    def test_a_scope_must_include_the_actual_notice_sense(self):
        value = {'entry': '和 和 [he2] /and (Taiwan pr. [han4])/sum/',
                 'senseIndex': 0, 'numbered': 'han4', 'scope': 'selected-senses', 'meaningSenseIndexes': [1]}
        with self.assertRaisesRegex(ValueError, 'Invalid selected sense'):
            module.note_senses(value)

    def test_multiple_readings_retain_their_explicit_notice_scope(self):
        value = {'entry': '甲 甲 [jia3] /test/Taiwan pr. [jia1], [jia2] or [jia4]/',
                 'senseIndex': 1, 'numbered': 'jia4', 'scope': 'whole-headword-entry'}
        self.assertEqual(module.note_senses(value), ('Taiwan reading', ['test']))

    def test_conditional_pronunciation_is_qualified_without_borrowing_other_senses(self):
        value = {'entry': '一 一 [yi1] /one/throughout/also pr. [yao1] for spelling out digits/',
                 'senseIndex': 2, 'numbered': 'yao1', 'scope': 'selected-senses', 'meaningSenseIndexes': [0, 2],
                 'contextQualifier': 'for spelling out digits'}
        self.assertEqual(module.note_senses(value), ('alternative reading; for spelling out digits', ['one']))
        value['contextQualifier'] = 'ordinary reading'
        with self.assertRaisesRegex(ValueError, 'exact conditional source wording'):
            module.note_senses(value)

    def test_embedded_pronunciation_context_moves_to_metadata_without_dangling_prose(self):
        value = {'entry': '媛 媛 [yuan4] /(bound form) beautiful woman (in practice, often pronounced [yuan2])/Taiwan pr. [yuan2]/',
                 'senseIndex': 0, 'numbered': 'yuan2', 'scope': 'selected-senses', 'meaningSenseIndexes': [0],
                 'qualifierLabel': 'common reading',
                 'embeddedContext': {'text': '(in practice, often pronounced [yuan2])', 'context': 'in practice'}}
        self.assertEqual(module.note_senses(value), ('common reading; in practice', ['(bound form) beautiful woman']))

    def test_all_selected_augmentations_preserve_prior_meanings_and_add_only_sourced_readings(self):
        plan = json.loads(module.PLAN.read_bytes())
        generated = module.build()
        self.assertEqual(set(generated), set(plan['entries']))
        for glyph, item in generated.items():
            old = plan['entries'][glyph].get('priorRuntimeRecord')
            if old:
                for reading, meaning in old['readings'].items():
                    appended = any(note.get('existingReadingAction') == 'append-qualified-senses' and
                                   module.headwords.accented_pinyin(note['numbered']) == reading
                                   for note in plan['entries'][glyph]['notes'])
                    if appended:
                        self.assertTrue(item['readings'][reading].startswith(meaning + '; '))
                    else:
                        self.assertEqual(item['readings'][reading], meaning)
            baseline = set(old['readings']) if old else {item['recorded'][1]}
            for reading in set(item['readings']) - baseline:
                evidence = item['additionalInformation']['sourcesByReading'][reading]
                self.assertEqual([source['sourceId'] for source in evidence], ['cc-cedict'])
                self.assertTrue(all(module.reading_importer.attests_reading(line, reading) for line in evidence[0]['entries']))
                self.assertTrue(evidence[0]['reviewedNoteScopes'])

    def test_existing_reading_meaning_additions_keep_exact_notice_scope_and_audio(self):
        rows = module.build()
        meaning = rows['唫']['readings']['yín']
        self.assertIn('to stutter', meaning)
        self.assertIn("to shut one's mouth", meaning)
        self.assertIn('old variant of 吟', meaning)
        meaning = rows['供']['readings']['gōng']
        self.assertIn('(Taiwan reading) to confess', meaning)
        self.assertNotIn('offerings', meaning)
        for glyph in ('著', '着'):
            self.assertIn('(Taiwan reading) a move in chess', rows[glyph]['readings']['zhuó'])
            self.assertNotIn('to put in', rows[glyph]['readings']['zhuó'])
        for glyph in ('載', '载'):
            meaning = rows[glyph]['readings']['zài']
            self.assertIn('(Taiwan reading) to record in writing', meaning)
            self.assertNotIn('year', meaning)
        plan = json.loads(module.PLAN.read_bytes())
        for glyph, selected in plan['entries'].items():
            if not selected.get('supersedesAppliedRevision'):
                continue
            old = selected['supersedesAppliedRevision']
            new = rows[glyph]['readingRevision']
            for field in ('reading', 'previous', 'recordedRow', 'recordedSections', 'readingAudio'):
                self.assertEqual(new[field], old[field], f'{glyph}: {field}')


if __name__ == '__main__':
    unittest.main()
