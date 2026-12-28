"""Owner observations must never drift to another recording or lexical tuple."""
import copy
import hashlib
import importlib.util
import io
from pathlib import Path
import unittest
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location('preferred_audio', Path(__file__).with_name('import-preferred-pinyin-audio.py'))
audio = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(audio)


class ListeningReviewBindings(unittest.TestCase):
    def setUp(self):
        self.document = audio.read(audio.REVIEW)
        self.document['reviews'] = [self.document['reviews'][0]]
        row = self.document['reviews'][0]
        self.words = [{'id': row['entryId'], 'simplified': row['word'], 'pinyinDisplay': row['expectedReading'],
                       'entryKind': 'word', 'audio': copy.deepcopy(row['attachment'])}]
        self.sources = {row['word']: copy.deepcopy(row['sourceFiles'])}

    def bind(self):
        return audio.reviewed_recordings(self.document, self.words, self.sources)

    def test_owner_observation_preserves_the_original_conflicting_label(self):
        row = next(iter(self.bind().values()))
        self.assertEqual(row['observedReading'], 'gē')
        self.assertEqual(row['sourceFiles'][0]['reading'], 'gēge')
        self.assertEqual(self.sources['歌'][0]['reading'], 'gēge')

    def test_record_or_attachment_changes_fail_closed(self):
        for field, value in [('simplified', '哥'), ('pinyinDisplay', 'gě'), ('entryKind', 'phrase')]:
            with self.subTest(field=field), patch.dict(self.words[0], {field: value}):
                with self.assertRaises(AssertionError):
                    self.bind()
        for field in ['url', 'source', 'license', 'recordingKind']:
            with self.subTest(field=field), patch.dict(self.words[0]['audio'], {field: 'different'}):
                with self.assertRaises(AssertionError):
                    self.bind()

    def test_rewriting_the_source_label_cannot_hide_a_conflict(self):
        self.sources['歌'][0]['reading'] = 'gē'
        with self.assertRaises(AssertionError):
            self.bind()

    def test_review_authority_and_original_media_identity_are_required(self):
        with patch.dict(self.document, {'reviewer': 'inferred'}):
            with self.assertRaises(AssertionError):
                self.bind()
        self.document['reviews'][0]['reviewedMedia']['url'] += '?different-clip'
        with self.assertRaises(AssertionError):
            self.bind()

    def test_original_media_bytes_are_not_newline_normalized(self):
        raw = b'original\r\nmedia'
        media = self.document['reviews'][0]['reviewedMedia']
        media.update(bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest())
        with patch.object(audio.urllib.request, 'urlopen', return_value=io.BytesIO(raw)):
            audio.verify_reviewed_audio(self.document)
        with patch.object(audio.urllib.request, 'urlopen', return_value=io.BytesIO(raw.replace(b'\r\n', b'\n'))):
            with self.assertRaises(AssertionError):
                audio.verify_reviewed_audio(self.document)

    def test_generated_selection_admits_only_the_confirmed_exact_reading(self):
        outputs = audio.build()
        recordings = outputs[audio.OUT]['recordings']
        selected = recordings['ge1']
        self.assertEqual(selected['word'], '歌')
        self.assertEqual(selected['listeningReview']['observedReading'], 'gē')
        self.assertEqual(selected['sourceFiles'][0]['reading'], 'gēge')
        held = outputs[audio.REPORT]['excluded']
        self.assertEqual({row['word']: row['listeningReview']['observedReading'] for row in held},
                         {'还': 'huàn', '哪': 'na', '只': 'zhǐ'})
        effective = {**audio.read('src/data/pinyin/audio.json')['recordings'], **recordings}
        for row in held:
            self.assertNotEqual(effective[row['soundId']]['url'], row['url'])
            self.assertFalse(row['listeningReview']['matchesExpectedReading'])

    def test_whole_word_variants_preserve_actual_audio_and_separate_teaching_preferences(self):
        outputs = audio.build()
        rows = outputs[audio.WORD_REPORT]['reviews']
        self.assertEqual([(r['word'], r['observedReading']) for r in rows],
                         [('那里', 'nàli'), ('外边', 'wàibiān'), ('学生', 'xuésheng'), ('这里', 'zhèli')])
        self.assertEqual(rows[1]['ownerPreferredTeachingReading'], 'wàibian')
        for row in rows:
            self.assertTrue(row['matchesSourceLabel'])
            self.assertFalse(row['matchesImportedReading'])
            self.assertEqual(row['reviewDecision'], 'retain-as-valid-variant')
        self.assertEqual(len(outputs[audio.OUT]['recordings']), 854)

    def test_a_reviewed_compound_cannot_be_promoted_to_a_chart_syllable(self):
        document = audio.read(audio.WORD_REVIEW)
        row = document['reviews'][0]
        words = [{'id': row['entryId'], 'simplified': row['word'], 'pinyinDisplay': row['expectedReading'],
                  'entryKind': 'word', 'audio': row['attachment']}]
        document['reviews'] = [row]
        with self.assertRaises(AssertionError):
            audio.reviewed_recordings(document, words, {row['word']: row['sourceFiles']})
        self.assertEqual(len(audio.reviewed_recordings(document, words, {row['word']: row['sourceFiles']}, single_character=False)), 1)

    def coverage_fixture(self):
        document = audio.read(audio.COVERAGE_REVIEW)
        application = {r['entryId']: r['recordedEntry'] for r in audio.read(audio.APPLICATION_REVIEW)['rows']}
        words = [{'id': binding['entryId'], 'simplified': row['word'], 'pinyinDisplay': binding['reading'],
                  'meanings': copy.deepcopy(binding['meanings']), 'entryKind': 'word',
                  'audio': copy.deepcopy(binding['originalAudio'])}
                 for row in document['reviews'] for binding in row['bindings']]
        for word in words:
            word['tokens'] = copy.deepcopy(application[word['id']]['tokens'])
        sources = {row['word']: row['sourceFiles'] for row in document['reviews']}
        return document, words, sources

    def test_exact_recording_coverage_keeps_meanings_and_alternatives_separate(self):
        document, words, sources = self.coverage_fixture()
        result = audio.reviewed_reading_coverage(document, words, sources)
        self.assertEqual(len(result['pendingChanges']), 2)
        retained = [row for row in result['bindings'] if row['state'] == 'retained']
        self.assertEqual(len(retained), 8)
        self.assertEqual(retained[0]['unverifiedReadings'], ['shuí'])
        self.assertEqual(retained[1]['unverifiedReadings'], ['shóu'])
        before = copy.deepcopy(words)
        for word in words:
            if word['id'] in result['pendingChanges']:
                word['audio'] = None
        applied = audio.reviewed_reading_coverage(document, words, sources)
        self.assertEqual(applied['pendingChanges'], [])
        for previous, current in zip(before, words):
            self.assertEqual({k: v for k, v in previous.items() if k != 'audio'},
                             {k: v for k, v in current.items() if k != 'audio'})

    def test_reading_review_cannot_overwrite_a_new_recording_or_move_to_another_sense(self):
        document, words, sources = self.coverage_fixture()
        neutral = next(word for word in words if word['pinyinDisplay'] == 'jīngshen')
        with patch.dict(neutral['audio'], {'url': '/another-recording.mp3'}):
            with self.assertRaises(AssertionError):
                audio.reviewed_reading_coverage(document, words, sources)
        neutral['meanings'] = ['different lexical sense']
        with self.assertRaises(AssertionError):
            audio.reviewed_reading_coverage(document, words, sources)

    def test_application_changes_real_fields_and_preserves_original_source_tuples(self):
        document = audio.read(audio.APPLICATION_REVIEW)
        words = [copy.deepcopy(row['recordedEntry']) for row in document['rows']]
        additions = audio.reviewed_tone_change_attachments(audio.read(audio.TONE_CHANGE_REVIEW))
        words = [{**copy.deepcopy(additions[w['id']]['original']), **w} if w['id'] in additions else w for w in words]
        originals, pending = audio.application_review(document, words)
        self.assertEqual(len(pending['pendingChanges']), 22)
        before = copy.deepcopy(words)
        for word, row in zip(words, document['rows']):
            word.update(copy.deepcopy(row['applied']))
        archived, applied = audio.application_review(document, words)
        self.assertEqual(applied['pendingChanges'], [])
        self.assertEqual(archived, before)
        there = next(w for w in words if w['simplified'] == '那里')
        self.assertEqual(there['pinyinDisplay'], 'nàli / nàlǐ')
        self.assertEqual(there['tokens'][-1]['pinyin'], 'li')
        with patch.dict(there, {'pinyinDisplay': 'unreviewed'}):
            with self.assertRaises(AssertionError):
                audio.application_review(document, words)

    def test_fourth_batch_changes_runtime_readings_and_binds_dictionary_variants(self):
        words = {w['simplified']: w for w in audio.vocabulary_store.read_vocabulary()['entries']
                 if w['simplified'] in ('买卖', '媳妇', '费用', '教训')}
        for glyph, display, heard in [('买卖', 'mǎimai / mǎimài', 'mǎimài'),
                                      ('媳妇', 'xífu / xífù', 'xífù'),
                                      ('费用', 'fèiyong / fèiyòng', 'fèiyòng'),
                                      ('教训', 'jiàoxun / jiàoxùn', 'jiàoxun')]:
            self.assertEqual(words[glyph]['pinyinDisplay'], display)
            self.assertEqual(words[glyph]['audio']['reading'], heard)
        self.assertEqual(words['教训']['tokens'][-1]['pinyin'], 'xun')
        document, originals, sources = self.coverage_fixture()
        row = next(r for r in document['reviews'] if r['word'] == '媳妇')
        row['dictionaryEvidence'] = []
        with self.assertRaises(AssertionError):
            audio.reviewed_reading_coverage(document, originals, sources)

    def test_owner_approved_yi_recordings_bind_four_exact_entries_and_fail_on_drift(self):
        document = audio.read(audio.TONE_CHANGE_REVIEW)
        additions = audio.reviewed_tone_change_attachments(document)
        self.assertEqual(len(additions), 4)
        self.assertEqual([r['observedReading'] for r in document['reviews']], ['zhōu yī', 'dì yī', 'shí yī'])
        eleven = [r for r in additions.values() if r['original']['simplified'] == '十一']
        self.assertEqual(len(eleven), 2)
        self.assertEqual(eleven[0]['audio']['url'], eleven[1]['audio']['url'])
        self.assertNotEqual(eleven[0]['original']['meanings'], eleven[1]['original']['meanings'])
        document['reviews'][0]['observedReading'] = 'zhōu yì'
        with self.assertRaises(AssertionError):
            audio.reviewed_tone_change_attachments(document)
        document = audio.read(audio.TONE_CHANGE_REVIEW)
        document['reviews'][-1]['entryIds'].pop()
        with self.assertRaises(AssertionError):
            audio.reviewed_tone_change_attachments(document)

    def test_new_review_changes_only_audio_and_cannot_replace_a_newer_recording(self):
        document = audio.read(audio.APPLICATION_REVIEW)
        words = audio.vocabulary_store.read_vocabulary()['entries']
        by_id = {w['id']: w for w in words}
        additions = [r for r in document['rows'] if r.get('recordingReview') == audio.TONE_CHANGE_REVIEW]
        for row in additions:
            word = by_id[row['entryId']]
            self.assertEqual(word['audio'], row['applied']['audio'])
            self.assertEqual(word['pinyinDisplay'], row['recordedEntry']['pinyinDisplay'])
            self.assertEqual(word['tokens'], row['recordedEntry']['tokens'])
            self.assertEqual(word['meanings'], row['recordedEntry']['meanings'])
        with patch.dict(by_id[additions[0]['entryId']]['audio'], {'url': '/another-clip.mp3'}):
            with self.assertRaises(AssertionError):
                audio.application_review(document, words)


if __name__ == '__main__':
    unittest.main()
