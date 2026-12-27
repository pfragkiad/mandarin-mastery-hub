"""Guard source scope, uncertain sense pairing, prior rows and exact recordings."""
import gzip
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('wiki_characters', Path(__file__).with_name('import-wiktionary-gap-characters.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class WiktionaryCharacterTests(unittest.TestCase):
    def test_import_replays_and_keeps_all_prior_batches(self):
        outputs, summary = module.build()
        self.assertEqual(summary['selected'], 2311)
        self.assertEqual(summary['dictionaryRadicalAvailable'], 2310)
        self.assertEqual(summary['gapsInExistingNotes'], 498)
        for path, content in outputs.items():
            actual = path.read_bytes()
            if path.parent == module.ROOT / 'reports':
                actual = actual.decode('utf8').replace('\r\n', '\n').encode('utf8')
            self.assertEqual(actual, content, str(path))
        for path, content in module.source.build()[0].items():
            self.assertEqual(path.read_bytes(), content, str(path))

    def test_result_measurements_ignore_checkout_newlines_only(self):
        for name in ['characters', 'catalog']:
            raw = (module.ROOT / f'public/data/{name}.json').read_bytes()
            lf = raw.replace(b'\r\n', b'\n')
            crlf = lf.replace(b'\n', b'\r\n')
            self.assertEqual(module.portable_result_bytes(lf), module.portable_result_bytes(crlf))
            self.assertNotEqual(module.portable_result_bytes(lf), module.portable_result_bytes(lf + b' '))
            self.assertEqual((module.ROOT / f'public/data/{name}.json').read_bytes(), raw)

    def test_transcriptions_do_not_create_readings_from_word_parts_or_dictionary_locations(self):
        for text, expected in [('zhèn (zhen⁴)', 'zhèn'), ('ba³', 'bǎ'), ('lü4', 'lǜ'),
                               ('sānxiǎo', None), ('42588.020:jī', None), ('unknown [qi2]', None)]:
            self.assertEqual(module.marked_reading(text), expected)

    def test_taiwan_priority_is_script_qualified_without_partitioning_unihan_english(self):
        def evidence(variant):
            fields = {'kMandarin': 'yī yí', 'kDefinition': 'unpartitioned source gloss',
                      'kRSUnicode': '1.0', 'kTotalStrokes': '1', **variant}
            return {'unihan': {k: {'value': v, 'rawLine': f'U+4E00\t{k}\t{v}'} for k, v in fields.items()},
                    'cedict': [], 'wiktionary': []}
        traditional = module.compile_record('一', evidence({'kSimplifiedVariant': 'U+4E8C'}), {'groups': {}}, {1: '一'})
        common = module.compile_record('一', evidence({}), {'groups': {}}, {1: '一'})
        self.assertEqual(traditional[1]['primaryReading'], 'yí')
        self.assertEqual(common[1]['primaryReading'], 'yī')
        self.assertEqual(traditional[1]['readings'], {})
        self.assertEqual(common[1]['readings'], {})
        self.assertEqual(traditional[0][1], 'yí / yī')

        # A Taiwan attestation cannot erase an independent unqualified source.
        shared = evidence({})
        shared['unihan']['kMandarin'] = {'value': 'yī', 'rawLine': 'U+4E00\tkMandarin\tyī'}
        shared['wiktionary'] = [{'mandarinPinyin': [
            {'zh_pron': 'yī', 'tags': ['Mandarin', 'Pinyin', 'Taiwan']},
            {'zh_pron': 'yí', 'tags': ['Mandarin', 'Pinyin']}], 'senses': []}]
        self.assertEqual(module.compile_record('一', shared, {'groups': {}}, {1: '一'})[1]['primaryReading'], 'yī')

    def test_special_forms_retain_their_own_definition_and_missing_facts(self):
        catalog = json.loads((module.ROOT / 'public/data/catalog.json').read_bytes())
        records = catalog['characterAdditions']['records']
        zero = records['〇']
        self.assertEqual(zero['recordedRow'][1:4], ['líng', 'zero', ''])
        self.assertEqual(zero['radicals'], [])
        self.assertEqual(records['尛']['recordedRow'][1:3], ['mó', 'ancient form of 麼'])
        self.assertNotIn('sānxiǎo', catalog['readingAudio']['尛'])
        self.assertNotIn('what the hell', records['尛']['recordedRow'][2])

    def test_source_corruption_and_original_tuple_changes_fail_before_write(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for name in ['selection.json', 'sources.json.gz', 'lexical-supplements.json']:
                (root / name).write_bytes((module.INPUT / name).read_bytes())
            evidence = json.loads(gzip.decompress((root / 'sources.json.gz').read_bytes()))
            first = next(g for g, record in evidence['records'].items() if record['unihan'])
            evidence['records'][first]['unihan'] = {}
            (root / 'sources.json.gz').write_bytes(gzip.compress(module.compact(evidence), mtime=0))
            with patch.object(module, 'INPUT', root):
                with self.assertRaisesRegex(ValueError, 'Frozen source evidence changed'):
                    module.build()
            (root / 'public/data').mkdir(parents=True)
            rows = json.loads((module.ROOT / 'public/data/characters.json').read_bytes())
            rows['characters'][0][2] = 'changed original source'
            (root / 'public/data/characters.json').write_bytes(module.compact(rows))
            with patch.object(module, 'ROOT', root):
                with self.assertRaisesRegex(ValueError, 'Existing character prefix changed'):
                    module.build()


if __name__ == '__main__':
    unittest.main()
