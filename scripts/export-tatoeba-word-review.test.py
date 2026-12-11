"""Check review coverage, exact context bindings and lossless handoff exports."""
import copy
import csv
import importlib.util
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location("word_review", Path(__file__).with_name("export-tatoeba-word-review.py"))
review = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(review)


class WordReviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.originals = review.collect()
        cls.decisions = json.loads(review.DECISIONS.read_bytes())
        cls.outputs = review.generate()

    def test_complete_source_preserving_round_trip(self):
        self.assertEqual(len(self.originals), 851)
        self.assertEqual(len({r["entry_id"] for r in self.originals}), 673)
        parsed = []
        for name, encoding, delimiter in [("review.csv", "utf-8-sig", ","), ("review.tsv", "utf-8", "\t")]:
            raw = self.outputs[review.OUTPUT / name]
            rows = list(csv.DictReader(io.StringIO(raw.decode(encoding)), delimiter=delimiter))
            self.assertEqual(len(rows), len(self.originals))
            for source, row in zip(self.originals, rows):
                for key, value in source.items():
                    self.assertEqual(row[key], "" if value is None else str(value), (source["id"], key))
                self.assertEqual(row["spoken_origin_verified"], "false")
                self.assertEqual(row["ai_review_stage"], "preliminary_ai_text_review")
                self.assertIn("not_fully_reviewed", row["ai_pinyin_review_scope"])
                for key in review.FIELDS:
                    if key.startswith("reviewer_"):
                        self.assertEqual(row[key], "")
            parsed.append(rows)
        self.assertEqual(*parsed)

    def test_bindings_cover_all_exact_rows(self):
        decisions = self.decisions["decisions"]
        self.assertEqual(set(decisions), {r["id"] for r in self.originals})
        for row in self.originals:
            original = {k: v for k, v in row.items() if k != "binding_sha256"}
            self.assertEqual(row["binding_sha256"], review.digest(review.canonical(original)))
            item = decisions[row["id"]]
            self.assertEqual(item["binding_sha256"], row["binding_sha256"])
            self.assertIn(item["text_assessment"], review.TEXT)
            self.assertIn(item["spoken_suitability"], review.SPOKEN)
            self.assertNotIn("??", item["findings"])
            self.assertNotIn("\ufffd", item["findings"])

    def test_stale_or_incomplete_review_fails_closed(self):
        for field in ["sentence", "translation", "reference_pinyin", "reference_meanings", "entry_id", "chinese_source_id"]:
            rows = copy.deepcopy(self.originals)
            rows[0][field] = str(rows[0][field]) + " changed"
            original = {k: v for k, v in rows[0].items() if k != "binding_sha256"}
            rows[0]["binding_sha256"] = review.digest(review.canonical(original))
            with self.subTest(field=field), patch.object(review, "collect", return_value=rows):
                with self.assertRaisesRegex(ValueError, "Changed source/target binding"):
                    review.generate()
        with patch.object(review, "collect", return_value=self.originals[1:]):
            with self.assertRaisesRegex(ValueError, "missing/stale IDs"):
                review.generate()

    def test_duplicate_identity_is_rejected(self):
        entry = {"id": "word", "entryKind": "word", "simplified": "x", "pinyinDisplay": "x", "meanings": ["x"],
                 "examples": [{"id": "duplicate", "linguisticSource": "tatoeba", "simplified": "x", "english": "x",
                               "sourceReference": {"chinese": {"id": 1, "url": "zh"}, "english": {"id": 2, "url": "en"}, "license": "x"}}]}
        entry["examples"] *= 2
        with patch.object(review, "read_vocabulary", return_value={"entries": [entry]}):
            with self.assertRaisesRegex(ValueError, "Duplicate example identity"):
                review.collect(review.VOCABULARY)

    def test_unexplained_flag_is_rejected(self):
        decisions = copy.deepcopy(self.decisions)
        decisions["decisions"][self.originals[0]["id"]].update(text_assessment="needs_review", findings="")
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "review.json"
            path.write_text(json.dumps(decisions), encoding="utf-8")
            with patch.object(review, "DECISIONS", path):
                with self.assertRaisesRegex(ValueError, "needs an explanation"):
                    review.generate()

    def test_summary_hashes_and_checked_in_outputs(self):
        summary = json.loads(self.outputs[review.OUTPUT / "summary.json"])
        self.assertEqual(sum(summary["textAssessment"].values()), 851)
        self.assertEqual(sum(summary["spokenSuitability"].values()), 851)
        for name, metadata in summary["outputs"].items():
            self.assertEqual(metadata["sha256"], review.digest(self.outputs[review.OUTPUT / name]))
        for path, raw in self.outputs.items():
            self.assertEqual(path.read_bytes(), raw)
            self.assertTrue(path.is_relative_to(review.ROOT / "reports"))


if __name__ == "__main__":
    unittest.main()
