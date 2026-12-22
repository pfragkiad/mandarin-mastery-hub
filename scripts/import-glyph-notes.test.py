"""Source-preservation, scope and identity tests for the two glyph-note handoffs.

Run python scripts/import-glyph-notes.test.py. jsonschema, when installed, also
validates every generated envelope against the published JSON Schema.
"""
import copy
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('glyph_notes', ROOT / 'scripts/import-glyph-notes.py')
importer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(importer)
try:
    import jsonschema
except ImportError:
    jsonschema = None


class GlyphNotesTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest, cls.mmh_lines, cls.wiki_lines = importer.load_sources()
        cls.indexes, cls.characters, cls.payloads = {}, {}, []
        for source_id, output in importer.OUTPUTS.items():
            index = importer.read_json(output / 'index.json')
            cls.indexes[source_id] = index
            cls.payloads.append(index)
            characters = {}
            for file, binding in index['shards'].items():
                raw = (output / file).read_bytes()
                if len(raw) != binding['bytes'] or hashlib.sha256(raw).hexdigest() != binding['sha256']:
                    raise AssertionError(f'Corrupt shard: {source_id}/{file}')
                payload = json.loads(raw)
                cls.payloads.append(payload)
                characters.update(payload['characters'])
            cls.characters[source_id] = characters
        cls.audit = importer.read_json(importer.REPORT)

    def test_exact_mnemonic_fields_preserve_source_and_do_not_borrow_decomposition(self):
        expected = {}
        for line in self.mmh_lines:
            row = json.loads(line)
            if row.get('etymology'):
                expected[row['character']] = row['etymology']
        entries = [entry for row in self.characters['makemeahanzi'].values() for entry in row['entries']]
        self.assertEqual(len(entries), 9033)
        self.assertEqual({entry['headword'] for entry in entries}, set(expected))
        for entry in entries:
            glyph = entry['headword']
            self.assertEqual(entry['mnemonic'], expected[glyph])
            self.assertEqual(entry['text'], expected[glyph].get('hint', ''))
            self.assertEqual(entry['id'], f'makemeahanzi:{ord(glyph):x}')
            self.assertEqual(entry['contentKind'], 'pedagogical-mnemonic')
            locator = entry['sourceRecord']['locator']
            self.assertEqual(locator['rawLineSha256'], importer.sha(self.mmh_lines[locator['line'] - 1]))
            self.assertNotIn('decomposition', entry)
            self.assertNotIn('pinyin', entry)
            self.assertNotIn('strokes', entry)

    def test_wiktionary_rows_keep_full_exact_text_templates_and_original_locators(self):
        rows = {line_number: (line, json.loads(line)) for line_number, line in
                zip(self.manifest['wiktionary']['sourceLines'], self.wiki_lines)}
        redirect_lines = importer.load_wiktionary_redirects(self.manifest)
        redirect_rows = {line_number: (line, json.loads(line)) for line_number, line in
                         zip(self.manifest['wiktionaryRedirects']['sourceLines'], redirect_lines)}
        seen, seen_redirects = set(), set()
        for character in self.characters['wiktionary'].values():
            for entry in character['entries']:
                locator = entry['sourceRecord']['locator']
                self.assertIn('?action=history', entry['historyUrl'])
                if entry['textScope'] == 'chinese-soft-redirect-to-etymology':
                    line, original = redirect_rows[locator['sourceLine']]
                    self.assertEqual(original['lang_code'], 'zh')
                    self.assertEqual(original['pos'], 'soft-redirect')
                    self.assertEqual(entry['sourcePos'], 'soft-redirect')
                    self.assertEqual(entry['headword'], original['word'])
                    self.assertEqual(entry['glyphOriginEvidence'], [])
                    self.assertTrue(entry['redirectTargets'])
                    self.assertTrue(set(entry['redirectTargets']) <= set(original['redirects']))
                    self.assertEqual(redirect_lines[locator['subsetLine'] - 1], line)
                    self.assertEqual(locator['rawLineSha256'], importer.sha(line))
                    self.assertNotIn(locator['sourceLine'], seen_redirects)
                    seen_redirects.add(locator['sourceLine'])
                    continue
                line, original = rows[locator['sourceLine']]
                self.assertEqual(original['lang_code'], 'zh')
                self.assertEqual(original['pos'], 'character')
                self.assertEqual(entry['sourcePos'], 'character')
                self.assertEqual(entry['headword'], original['word'])
                self.assertEqual(entry['text'], original['etymology_text'])
                self.assertEqual(entry['textSha256'], importer.sha(original['etymology_text'].encode('utf-8')))
                self.assertEqual(entry['etymologyTemplates'], original.get('etymology_templates', []))
                self.assertEqual(entry['etymologyNumber'], original.get('etymology_number'))
                if entry['textScope'] == 'chinese-etymology-without-glyph-template':
                    self.assertEqual(entry['glyphOriginEvidence'], [])
                else:
                    self.assertTrue(entry['glyphOriginEvidence'])
                    self.assertTrue(all(template in original['etymology_templates'] for template in entry['glyphOriginEvidence']))
                self.assertEqual(self.wiki_lines[locator['subsetLine'] - 1], line)
                self.assertEqual(locator['rawLineSha256'], importer.sha(line))
                self.assertNotIn(locator['sourceLine'], seen)
                seen.add(locator['sourceLine'])
        held = {row['sourceLine'] for row in self.audit['wiktionaryHeld']}
        self.assertFalse(seen & held)
        self.assertEqual(seen | held, set(rows))

    def test_ma_glyph_origin_does_not_import_its_separate_dialect_and_loanword_rows(self):
        entries = self.characters['wiktionary']['嗎']['entries']
        self.assertEqual([entry['etymologyNumber'] for entry in entries], ['1'])
        self.assertIn('semantic 口', entries[0]['text'])
        self.assertIn('phonetic 馬', entries[0]['text'])
        self.assertEqual(entries[0]['textScope'], 'origin-section-with-additional-context')
        held_numbers = {row['etymologyNumber'] for row in self.audit['wiktionaryHeld'] if row['headword'] == '嗎'}
        self.assertTrue({'2', '3'} <= held_numbers)

    def test_nang_has_wiktionary_origin_and_no_fabricated_mnemonic(self):
        index = self.indexes['wiktionary']
        target = index['records']['Characters:齉']
        self.assertEqual(target['status'], 'exact-headword')
        entries = self.characters['wiktionary']['齉']['entries']
        self.assertEqual(len(entries), 1)
        self.assertEqual(entries[0]['text'], 'Phono-semantic compound (形聲 /形声): semantic 鼻 + phonetic 囊 (OC *naːŋ).')
        self.assertEqual(entries[0]['textScope'], 'glyph-origin-only')
        self.assertEqual(self.indexes['makemeahanzi']['records']['Characters:齉']['status'], 'no-exact-headword')

    def test_fallback_entries_apply_only_when_character_has_no_other_etymology(self):
        index = self.indexes['wiktionary']
        primary_and_prose = {
            glyph for glyph, character in self.characters['wiktionary'].items()
            if any(entry['textScope'] != 'chinese-soft-redirect-to-etymology' for entry in character['entries'])
        }
        primary_glyphs = {
            glyph for glyph, character in self.characters['wiktionary'].items()
            if any(entry['textScope'] in ('glyph-origin-only', 'origin-section-with-additional-context') for entry in character['entries'])
        }
        eligible_missing = importer.characters_with_no_etymology(primary_glyphs)
        eligible_for_redirects = importer.characters_with_no_etymology(primary_and_prose)
        for glyph in ('做', '吧', '哪', '另', '傻', '咱', '卫', '啥', '沉', '炖', '羡'):
            self.assertEqual(index['records'][f'Characters:{glyph}']['status'], 'exact-headword')
            entries = self.characters['wiktionary'][glyph]['entries']
            self.assertTrue(entries)
            self.assertTrue(all(e['textScope'] == 'chinese-etymology-without-glyph-template' and e['glyphOriginEvidence'] == [] for e in entries))
        for glyph, expected_target in (('丢', '丟'), ('净', '淨'), ('举', '舉'), ('够', '夠'), ('嘿', '默'), ('圾', '岌')):
            self.assertEqual(index['records'][f'Characters:{glyph}']['status'], 'exact-headword')
            entries = self.characters['wiktionary'][glyph]['entries']
            self.assertTrue(entries)
            self.assertTrue(all(e['textScope'] == 'chinese-soft-redirect-to-etymology' and expected_target in e['redirectTargets'] for e in entries))
        for broken in ('啪', '妳', '砸', '肮'):
            self.assertEqual(self.characters['wiktionary'][broken]['entries'], [])
            self.assertEqual(index['records'][f'Characters:{broken}']['status'], 'no-exact-headword')
        for glyph, character in self.characters['wiktionary'].items():
            for entry in character['entries']:
                if entry['textScope'] == 'chinese-etymology-without-glyph-template':
                    self.assertIn(glyph, eligible_missing)
                    self.assertEqual(index['records'][f'Characters:{glyph}']['status'], 'exact-headword')
                elif entry['textScope'] == 'chinese-soft-redirect-to-etymology':
                    self.assertIn(glyph, eligible_for_redirects)
                    self.assertEqual(index['records'][f'Characters:{glyph}']['status'], 'exact-headword')

    def test_every_identity_keeps_exact_scope_and_candidates_cannot_be_definitions(self):
        for source_id, index in self.indexes.items():
            seen = set()
            for glyph, character in self.characters[source_id].items():
                ids = {entry['id'] for entry in character['entries']}
                self.assertTrue(all(entry['headword'] == glyph for entry in character['entries']))
                for target in [*character['associations'], *character['radicalForms']]:
                    self.assertEqual(target['glyph'], glyph)
                    self.assertFalse(target['historicalRoleVerified'])
                    self.assertTrue(set(target['entryIds'] + target['candidateEntryIds']) <= ids)
                    if target['status'] == 'exact-headword':
                        self.assertEqual(target['kind'], 'Characters')
                        self.assertTrue(target['entryIds'])
                        self.assertEqual(target['candidateEntryIds'], [])
                    else:
                        self.assertEqual(target['entryIds'], [])
                    if target['status'] in ('context-review-required', 'blocked-contextual-identity'):
                        self.assertTrue(target['candidateEntryIds'])
                    is_form = target['kind'] == 'RadicalVariant'
                    key = f'{target["familyId"]}/{target["formKey"]}' if is_form else target['id']
                    indexed = copy.deepcopy(index['radicalForms' if is_form else 'records'][key])
                    self.assertEqual(indexed.pop('file'), importer.shard_for(glyph))
                    self.assertEqual(indexed, target)
                    seen.add(('form' if is_form else 'record', key))
            self.assertEqual(len(seen), len(index['records']) + len(index['radicalForms']))
            # The jade-family 王 shape remains blocked even though Characters:王
            # owns notes. Heading/variant duplicates keep family-qualified keys.
            jade = index['radicalForms']['96/96-1']
            self.assertEqual(jade['glyph'], '王')
            self.assertEqual(jade['status'], 'blocked-contextual-identity')
            self.assertEqual(jade['entryIds'], [])
            self.assertEqual(len([target for target in index['records'].values() if target['kind'] == 'Radicals']), 214)

    def test_facts_and_etymology_labels_and_full_notices_follow_every_envelope(self):
        for payload in self.payloads:
            source_id = payload['sourceId']
            meta = payload['dataset_metadata']
            self.assertEqual(meta, self.indexes[source_id]['dataset_metadata'])
            self.assertEqual(meta['intended_ui_section'], 'Facts' if source_id == 'makemeahanzi' else 'Etymology')
            self.assertEqual(meta['content_kind'], 'pedagogical-mnemonic' if source_id == 'makemeahanzi' else 'glyph-origin-explanation')
            self.assertEqual(meta['review_status'], 'unreviewed-source-material')
            self.assertTrue(meta['attribution'])
            for notice in meta['license_notices']:
                self.assertEqual(notice['sourceId'], source_id)
                raw = (ROOT / notice['path']).read_bytes()
                self.assertEqual(notice['text'].encode('utf-8'), raw)
                self.assertEqual(importer.sha(raw), notice['sha256'])

    def test_scope_classifier_fails_closed_for_prose_loanwords_and_other_POS(self):
        for row in [
            {'lang_code': 'zh', 'pos': 'character', 'etymology_text': 'From Tagalog ba.', 'etymology_templates': [{'name': 'bor', 'expansion': 'From Tagalog ba.'}]},
            {'lang_code': 'zh', 'pos': 'character', 'etymology_text': 'Possibly a pictogram.'},
            {'lang_code': 'zh', 'pos': 'noun', 'etymology_templates': [{'name': 'Han compound', 'expansion': 'A + B'}]},
            {'lang_code': 'mul', 'pos': 'character', 'etymology_templates': [{'name': 'Han compound', 'expansion': 'A + B'}]},
        ]:
            evidence, reason = importer.wiktionary_selection(row)
            self.assertEqual(evidence, [])
            self.assertTrue(reason)
        evidence = [{'name': 'Han compound', 'expansion': 'semantic 鼻 + phonetic 囊'}]
        self.assertEqual(importer.text_scope('semantic 鼻 + phonetic 囊.', evidence), 'glyph-origin-only')
        self.assertEqual(importer.text_scope('Not semantic 鼻 + phonetic 囊.', evidence), 'origin-section-with-additional-context')
        self.assertEqual(importer.text_scope('semantic 鼻 + phonetic 囊. From a dialect word.', evidence), 'origin-section-with-additional-context')

    def test_checksums_reject_changed_source_and_gzip_is_reproducible(self):
        with self.assertRaisesRegex(ValueError, 'Source checksum mismatch'):
            importer.verified(ROOT / self.manifest['makemeahanzi']['path'], '0' * 64)
        raw = b'{"word":"x"}\r\n{"word":"y"}\n'
        first = importer.deterministic_gzip(raw)
        self.assertEqual(first, importer.deterministic_gzip(raw))
        self.assertEqual(gzip.decompress(first), raw)
        self.assertEqual(first[4:8], b'\x00' * 4)

    @unittest.skipUnless(jsonschema, 'Optional jsonschema package is not installed')
    def test_published_json_schema_validates_all_envelopes(self):
        schema = importer.read_json(ROOT / 'public/data/glyph-notes.schema.json')
        jsonschema.Draft202012Validator.check_schema(schema)
        validator = jsonschema.Draft202012Validator(schema, format_checker=jsonschema.FormatChecker())
        for payload in self.payloads:
            validator.validate(payload)


if __name__ == '__main__':
    unittest.main()
