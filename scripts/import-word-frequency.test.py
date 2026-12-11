"""Word/character separation, full-corpus denominators and exact record bindings."""
import copy
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("word_frequency", Path(__file__).with_name("import-word-frequency.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def source_row(form, count, position, total=100):
    return {"form": form, "count": count, "sourceRow": position,
            "contextCount": 1, "sourcePerMillion": count / total * 1_000_000,
            "sourceContextPercent": 10}


class WordFrequencyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.before_vocabulary = module.load_vocabulary(module.VOCABULARY)[1]
        cls.before_characters = module.builder.sha256((module.ROOT / "public/data/usage-order.json").read_bytes())
        cls.outputs = module.generate()
        cls.runtime = json.loads(cls.outputs[module.RUNTIME])
        cls.audit = json.loads(cls.outputs[module.REPORT / "word-import.json"])

    def test_exact_published_word_ranks_not_character_or_hsk_ranks(self):
        sources = self.runtime["wordFrequencySources"]
        self.assertEqual(list(sources), ["subtlex", "chipola"])
        for source in sources.values():
            self.assertEqual(source["unit"], "word")
        self.assertEqual(sources["subtlex"]["words"]["是"]["rank"], 4)
        self.assertEqual(sources["chipola"]["words"]["是"]["rank"], 2)
        self.assertEqual(sources["subtlex"]["words"]["说"]["rank"], 18)
        self.assertEqual(sources["chipola"]["words"]["说"]["rank"], 13)
        self.assertEqual(sources["chipola"]["words"]["其实"]["rank"], 28)
        self.assertEqual(self.audit["examples"]["啥"]["sources"]["subtlex"]["rank"], 726)
        self.assertEqual(self.audit["examples"]["啥"]["sources"]["chipola"]["rank"], 326)

    def test_full_source_denominators_and_export_coverage(self):
        for source_id, types, total in [("subtlex", 99121, 33546516), ("chipola", 88085, 31207184)]:
            source = self.runtime["wordFrequencySources"][source_id]
            stats = source["statistics"]
            self.assertEqual(stats["types"], types)
            self.assertEqual(stats["tokenDenominator"], total)
            self.assertEqual(stats["exportedTypes"], len(source["words"]))
            share = 0
            for record in source["words"].values():
                self.assertAlmostEqual(record["percent"], record["count"] / total * 100, places=8)
                self.assertAlmostEqual(record["perMillion"], record["count"] / total * 1_000_000, places=7)
                share += record["percent"]
            self.assertAlmostEqual(share, self.audit["coverage"][source_id]["corpusTokenCoveragePercent"], places=6)
            self.assertLess(share, 100)
            self.assertEqual(source["provenance"]["wordFile"]["source"], source_id)

    def test_selected_subset_preserves_global_rank_coverage_and_top_anchor(self):
        raw = [source_row("的", 50, 1), source_row("是", 30, 2), source_row("说", 10, 3)]
        ranked = module.builder.rank_rows(raw, 100, 10, 1e-7)
        bindings = {"first": {"simplified": "说", "traditional": None},
                    "second": {"simplified": "说", "traditional": None},
                    "missing": {"simplified": "說", "traditional": None}}
        selected, coverage = module.select_source(ranked, 100, 10, {"说", "說"}, bindings)
        self.assertEqual(selected["words"]["说"]["rank"], 3)
        self.assertEqual(selected["words"]["说"]["percent"], 10)
        self.assertEqual(selected["words"]["说"]["cumulativePercent"], 90)
        self.assertEqual(selected["statistics"]["topPercent"], 50)
        self.assertEqual(coverage["corpusTokenCoveragePercent"], 10)
        self.assertEqual(coverage["matchedForms"], 1)
        self.assertEqual(coverage["matchedRecordIds"], 2)
        self.assertEqual(coverage["unmatchedRecordIds"], ["missing"])
        self.assertIsNone(selected["words"].get("說"))

    def test_word_kind_not_length_or_pos_and_reading_ids_stay_distinct(self):
        entries = [
            {"id": "one", "entryKind": "word", "simplified": "好", "traditional": None, "pinyinDisplay": "hǎo", "hsk_index": 1},
            {"id": "two", "entryKind": "word", "simplified": "好", "traditional": None, "pinyinDisplay": "hào", "hsk_index": 2},
            {"id": "phrase", "entryKind": "phrase", "simplified": "嗯", "traditional": None},
            {"id": "long", "entryKind": "word", "simplified": "一模一样", "traditional": "一模一樣", "partOfSpeech": "Adverb"},
        ]
        before = copy.deepcopy(entries)
        bindings, words = module.word_bindings(entries)
        self.assertEqual(list(bindings), ["one", "two", "long"])
        self.assertEqual(bindings["one"], bindings["two"])
        self.assertEqual(bindings["long"]["traditional"], "一模一樣")
        self.assertEqual(len(words), 3)
        self.assertEqual(entries, before)
        with self.assertRaisesRegex(ValueError, "duplicate"):
            module.word_bindings([entries[0], entries[0]])

    def test_single_file_fixture_reader_keeps_order_and_metadata(self):
        original = {"categories": [], "entries": [
            {"id": "b", "entryKind": "word", "simplified": "吃", "traditional": None, "hskLevel": 1},
            {"id": "a", "entryKind": "word", "simplified": "说", "traditional": "說", "hskLevel": None},
        ]}
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.json"
            path.write_bytes(module.builder.json_bytes(original))
            before = path.read_bytes()
            entries, hashes = module.load_vocabulary(path)
            self.assertEqual(entries, original["entries"])
            self.assertEqual(list(hashes.values())[0]["sha256"], module.builder.sha256(before))
            self.assertEqual(path.read_bytes(), before)

    def test_bindings_are_exact_and_only_existing_words_are_exported(self):
        entries, _ = module.load_vocabulary(module.VOCABULARY)
        bindings, words = module.word_bindings(entries)
        self.assertEqual(self.runtime["entries"], bindings)
        forms = {form for binding in bindings.values() for form in binding.values() if form is not None}
        for source_id, source in self.runtime["wordFrequencySources"].items():
            self.assertTrue(set(source["words"]) <= forms)
            self.assertEqual(len(source["words"]), self.audit["coverage"][source_id]["matchedForms"])
        self.assertEqual(len(bindings), len(words))

    def test_vocabulary_character_data_and_all_ids_are_untouched(self):
        self.assertEqual(module.load_vocabulary(module.VOCABULARY)[1], self.before_vocabulary)
        self.assertEqual(module.builder.sha256((module.ROOT / "public/data/usage-order.json").read_bytes()), self.before_characters)
        self.assertEqual(self.runtime["vocabularyInputs"], self.before_vocabulary)

    def test_runtime_hash_size_and_repeat_generation(self):
        raw = self.outputs[module.RUNTIME]
        self.assertLess(len(raw), 10_000_000)
        self.assertEqual(self.audit["runtime"]["sha256"], module.builder.sha256(raw))
        self.assertEqual(self.audit["runtime"]["bytes"], len(raw))
        self.assertEqual(module.generate(), self.outputs)


if __name__ == "__main__":
    unittest.main()
