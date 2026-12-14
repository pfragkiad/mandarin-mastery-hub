"""Regression checks for source bindings and complete, fail-closed audit generation."""
import importlib.util
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('reading_importer', Path(__file__).with_name('import-reading-meanings.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ReadingAuditTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.outputs = module.build()
        cls.report = json.loads(cls.outputs[module.AUDIT])
        cls.catalog = json.loads(cls.outputs[module.CATALOG])

    def test_all_multi_reading_tuples_have_explicit_dispositions(self):
        review = json.loads((module.ROOT / module.INPUT / 'review.json').read_bytes())
        self.assertEqual(self.report['counts']['total'], len(review['entries']))
        self.assertEqual(self.report['counts']['covered'], len(review['entries']))
        self.assertEqual({case['glyph'] for case in self.report['cases'] if case['status'] == 'existing'}, set('发地干瞭'))
        self.assertEqual({case['glyph'] for case in self.report['cases']}, set(review['entries']))
        self.assertEqual({case['glyph'] for case in self.report['cases'] if case['status'] == 'unresolved'}, set())

    def test_reading_evidence_accepts_explicit_lists_and_excludes_word_references(self):
        line = '傍 傍 [bang4] /near/例[li4]/Taiwan pr. [pang2], [bang1], [bang4]/'
        self.assertTrue(module.attests_reading(line, 'bāng'))
        self.assertTrue(module.attests_reading(line, 'páng'))
        self.assertFalse(module.attests_reading(line, 'lì'))
        self.assertTrue(module.attests_reading('血 血 [xue4] /blood/colloquial pr. [xie3] or [xue3]/', 'xuě'))

    def test_retained_import_evidence_never_claims_independent_verification(self):
        audit = json.loads(self.outputs[module.ADDITIONS_AUDIT])
        sources = [source for entry in audit['entries'] for values in entry['sourcesByReading'].values()
                   for source in values if source['kind'] == 'retained-imported-reading']
        self.assertTrue(sources)
        self.assertTrue(all(source['verification'] == 'original-import-retained-not-independently-reverified' for source in sources))

    def test_original_catalogue_fields_and_reviewed_splits_stay_intact(self):
        original = json.loads((module.ROOT / module.CATALOG).read_bytes())
        self.assertEqual({k: v for k, v in original.items() if k != 'readingMeanings'},
                         {k: v for k, v in self.catalog.items() if k != 'readingMeanings'})
        review = json.loads((module.ROOT / module.INPUT / 'review.json').read_bytes())
        for glyph, item in review['entries'].items():
            if item['status'] == 'existing':
                self.assertEqual(self.catalog['readingMeanings'][glyph], item['record'])

    def test_every_new_split_is_source_attached(self):
        for case in self.report['cases']:
            if case['status'] not in ('shared', 'distinct'):
                continue
            record = self.catalog['readingMeanings'][case['glyph']]
            uses_cedict = not case.get('additionalInformation') or any(
                'cc-cedict' in values for values in case['readingEvidence'].values())
            if uses_cedict:
                self.assertIn('CC-CEDICT', record['source'])
            self.assertEqual(any(link['label'] == 'CC BY-SA 4.0' for link in record['sourceLinks']), uses_cedict)
            effective = case.get('readingRevision', {}).get('reading', case['recorded'][1])
            self.assertEqual(set(record['readings']), set(effective.split(' / ')))
            self.assertTrue(case['ccCedictEntries'] or case['references'])

    def test_retained_multi_reading_meanings_keep_their_original_attribution(self):
        snapshot = json.loads((module.ROOT / module.INPUT / 'sources/retained-multi-reading-review.json').read_bytes())
        notices = json.loads((module.ROOT / module.INPUT / 'pronunciation-note-selections.json').read_bytes())
        allowed = {(entry['glyph'], entry['targetReading']): entry for entry in notices['existingPronunciationNoticeReviews']
                   if entry['disposition'] == 'append-qualified-senses'}
        for item in snapshot['examples']:
            current = self.catalog['readingMeanings'][item['glyph']]
            for reading, meaning in item['previousRuntimeRecord']['readings'].items():
                if current['readings'][reading] != meaning:
                    addition = allowed[(item['glyph'], reading)]
                    self.assertEqual(addition['existingMeaning'], meaning)
                    self.assertTrue(current['readings'][reading].startswith(meaning + '; '))
                    case = next(case for case in self.report['cases'] if case['glyph'] == item['glyph'])
                    self.assertTrue(any(addition['sourceLine'] in binding.get('entries', [])
                                        for binding in case['additionalInformation']['sourcesByReading'][reading]))
                else:
                    self.assertEqual(current['readings'][reading], meaning)
                self.assertEqual(item['readingsReviewed'][reading]['summary'], meaning)
                self.assertTrue(item['readingsReviewed'][reading]['references'])
        self.assertEqual(self.catalog['readingMeanings']['了']['readings']['liào'], 'unofficial variant of 瞭 (liào)')

    def test_supplemental_only_readings_do_not_claim_cedict_evidence(self):
        audit = json.loads(self.outputs[module.ADDITIONS_AUDIT])
        metal = next(entry for entry in audit['entries'] if entry['glyph'] == '鈄')
        self.assertEqual({source['sourceId'] for values in metal['sourcesByReading'].values() for source in values}, {'regional-historical-review'})
        self.assertFalse(any('mdbg.net' in link['url'] for link in metal['sourceLinksShownInApp']))

    def test_ni_reconciliation_keeps_original_tuple_and_exact_recording_evidence(self):
        case = next(case for case in self.report['cases'] if case['glyph'] == '伲')
        self.assertEqual(case['recorded'][1], 'ní / nǐ')
        revision = next(r for r in self.catalog['readingRevisions'] if r['glyph'] == '伲')
        self.assertEqual(revision['recordedRow'], case['recorded'])
        self.assertEqual(revision['reading'], 'nì / nǐ')
        self.assertEqual(revision['readingAudio'], {'nì': 'cmn-syl-ni4'})
        self.assertIn('source disagreement', self.catalog['readingMeanings']['伲']['note'])

    def test_pou_reconciliation_shares_meanings_and_never_relabels_po3_audio(self):
        revision = next(r for r in self.catalog['readingRevisions'] if r['glyph'] == '剖')
        self.assertEqual(revision['recordedRow'][1], 'pōu / pǒ')
        self.assertEqual(revision['reading'], 'pōu / pǒu')
        self.assertEqual(revision['readingAudio'], {'pǒu': 'cmn-syl-pou3'})
        meanings = self.catalog['readingMeanings']['剖']['readings']
        self.assertEqual(meanings['pōu'], meanings['pǒu'])
        self.assertNotIn('pǒ', meanings)

    def test_gen_addition_binds_all_three_original_sections_and_exact_tone_audio(self):
        case = next(case for case in self.report['cases'] if case['glyph'] == '艮')
        revision = case['readingRevision']
        self.assertEqual(case['recorded'][1], 'gěn')
        self.assertEqual(revision['reading'], 'gěn / gèn')
        self.assertEqual(revision['readingAudio'], {'gěn': 'cmn-syl-gen3', 'gèn': 'cmn-syl-gen4'})
        self.assertEqual(set(revision['recordedSections']), {'radicals', 'components'})
        self.assertEqual(len(case['ccCedictEntries']), 2)
        meanings = self.catalog['readingMeanings']['艮']['readings']
        self.assertIn('blunt', meanings['gěn'])
        self.assertNotIn('trigram', meanings['gěn'])
        self.assertIn('trigram', meanings['gèn'])
        self.assertIn('hexagram', meanings['gèn'])

    def test_unified_additions_audit_has_only_applied_changes_and_individual_reading_sources(self):
        audit = json.loads(self.outputs[module.ADDITIONS_AUDIT])
        review = json.loads((module.ROOT / module.INPUT / 'review.json').read_bytes())
        expected = {glyph for glyph, item in review['entries'].items() if item.get('additionalInformation')}
        self.assertEqual(audit['entriesWithAdditionalInformation'], len(expected))
        self.assertEqual({entry['glyph'] for entry in audit['entries']}, expected)
        self.assertTrue(set('好中行長长几角食骨') <= expected)
        for entry in audit['entries']:
            self.assertTrue(entry['additionalReadings'])
            self.assertEqual(set(entry['meaningsByReading']), set(entry['sourcesByReading']))
            self.assertTrue(all(source['sourceFile'] and source['sourceSha256']
                                for sources in entry['sourcesByReading'].values() for source in sources))
        bone = next(entry for entry in audit['entries'] if entry['glyph'] == '骨')
        self.assertEqual([source['sourceId'] for source in bone['sourcesByReading']['gú']], ['coverage-web-review'])
        self.assertTrue(all('moe.edu.tw' in reference['url']
                            for source in bone['sourcesByReading']['gú'] for reference in source['references']))

    def test_component_only_additions_are_counted_against_their_own_original_rows(self):
        audit = json.loads(self.outputs[module.ADDITIONS_AUDIT])
        fa = next(entry for entry in audit['entries'] if entry['glyph'] == '发')
        self.assertEqual(fa['additionalReadingsByRecord'], {'Components:发': ['fà', 'fǎ']})
        self.assertEqual(fa['recordIds'], ['Components:发'])
        self.assertEqual(list(fa['originalRows']), ['Components:发'])
        liao = next(entry for entry in audit['entries'] if entry['glyph'] == '了')
        self.assertEqual(liao['additionalReadingsByRecord'], {'Characters:了': ['liào'], 'Components:了': ['liǎo', 'liào']})
        self.assertEqual(audit['additionalPronunciations'], sum(len(entry['additionalReadings']) for entry in audit['entries']))
        for entry in audit['entries']:
            self.assertEqual(entry['recordIds'], list(entry['additionalReadingsByRecord']))

    def test_changed_reviewed_radical_section_requires_review(self):
        real_read = Path.read_bytes
        source_path = module.ROOT / 'public/data/radicals.json'
        data = json.loads(real_read(source_path))
        next(row for row in data['radicals'] if row[0] == '艮')[3] += ' changed'

        def changed(path):
            return json.dumps(data).encode('utf-8') if path == source_path else real_read(path)

        with patch.object(Path, 'read_bytes', changed):
            with self.assertRaisesRegex(ValueError, 'exact radicals tuple changed'):
                module.build()

    def test_yao_uses_specialist_sources_without_replacing_either_original_reading(self):
        case = next(case for case in self.report['cases'] if case['glyph'] == '崾')
        self.assertEqual(case['recorded'][1], 'yào / yǎo')
        self.assertNotIn('readingRevision', case)
        self.assertEqual(case['readingEvidence']['yào'], ['yao-place-names'])
        self.assertIn('yao-moe', case['readingEvidence']['yǎo'])
        record = self.catalog['readingMeanings']['崾']
        self.assertEqual(record['sourceUrl'], 'https://www.cgn-mca.ac.cn/n766/c30087/content.html')
        self.assertIn('MCA Geographical Names Institute', record['source'])
        self.assertIn('overlap', record['note'])
        self.assertTrue(record['readings']['yào'].startswith('mountain saddle'))
        self.assertTrue(record['readings']['yǎo'].startswith('name of a mountain'))

    def test_changed_source_bytes_fail_before_generation(self):
        real_read = Path.read_bytes
        source_path = module.ROOT / module.INPUT / 'cedict_1_0_ts_utf-8_mdbg.txt.gz'

        def changed(path):
            raw = real_read(path)
            return raw + b'changed' if path == source_path else raw

        with patch.object(Path, 'read_bytes', changed):
            with self.assertRaisesRegex(ValueError, 'source bytes changed'):
                module.build()

    def test_changed_inventory_or_record_requires_review(self):
        real_read = Path.read_bytes
        source_path = module.ROOT / 'public/data/characters.json'
        data = json.loads(real_read(source_path))
        next(row for row in data['characters'] if row[0] == '都')[1] = 'dōu / dū / dǔ'

        def changed(path):
            return json.dumps(data).encode('utf-8') if path == source_path else real_read(path)

        with patch.object(Path, 'read_bytes', changed):
            with self.assertRaisesRegex(ValueError, 'exact imported tuple changed'):
                module.build()


if __name__ == '__main__':
    unittest.main()
