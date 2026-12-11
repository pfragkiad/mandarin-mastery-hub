"""Check statistical semantics independently of the downloaded full datasets."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("spoken_frequency", Path(__file__).with_name("build-spoken-frequency.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def row(form, count, position, total=100, contexts=10, context_count=2):
    return {"form": form, "count": count, "sourceRow": position,
            "contextCount": context_count, "sourcePerMillion": count / total * 1_000_000,
            "sourceContextPercent": context_count / contexts * 100}


class SpokenFrequencyTests(unittest.TestCase):
    def test_numeric_sort_ties_and_full_corpus_denominator(self):
        # Source order is deliberately misleading; equal counts share cumulative
        # coverage. The unlisted ten tokens do not disappear from the denominator.
        result = module.rank_rows([row("末", 10, 1), row("甲", 40, 2),
                                   row("乙", 20, 3), row("丙", 20, 4)], 100, 10, 1e-7)
        self.assertEqual([r["form"] for r in result], ["甲", "乙", "丙", "末"])
        self.assertEqual([r["rank"] for r in result], [1, 2, 2, 4])
        self.assertEqual([r["cumulativePercent"] for r in result], [40, 80, 80, 90])
        self.assertEqual(result[-1]["perMillion"], 100_000)
        self.assertEqual(result[-1]["contextPercent"], 20)

    def test_top_cutoff_includes_entire_tie(self):
        result = module.rank_rows([row(str(i), 1, i, 101) for i in range(101)], 101, 10, 1e-7)
        stats = module.statistics(result, 101, 10)
        self.assertEqual(stats["topRankCoverage"]["100"], {"typesIncludingTies": 101, "cumulativePercent": 100})

    def test_exact_identities_are_not_normalized(self):
        result = module.rank_rows([row("门", 20, 1), row("門", 10, 2)], 100, 10, 1e-7)
        self.assertEqual([r["form"] for r in result], ["门", "門"])
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            module.rank_rows([row("门", 20, 1), row("门", 10, 2)], 100, 10, 1e-7)

    def test_missing_is_null_instead_of_zero_or_borrowed_word(self):
        subtlex = {"啥": {"rank": 2, "count": 5, "perMillion": 100,
                         "cumulativePercent": 20, "contextPercent": 10}}
        result = module.comparison({"啥", "啥子"}, {"subtlex": subtlex, "chipola": {}})
        found = {r["form"]: r for r in result}
        self.assertIsNone(found["啥"]["chipolaRank"])
        self.assertIsNone(found["啥子"]["subtlexCount"])
        self.assertEqual(found["啥"]["subtlexCount"], 5)

    def test_source_denominator_conflicts_fail_closed(self):
        incorrect = row("啥", 10, 1)
        incorrect["sourcePerMillion"] = 250_000
        with self.assertRaisesRegex(ValueError, "per-million denominator"):
            module.rank_rows([incorrect], 100, 10, 1e-7)
        incorrect = row("啥", 10, 1)
        incorrect["sourceContextPercent"] = 2
        with self.assertRaisesRegex(ValueError, "context denominator"):
            module.rank_rows([incorrect], 100, 10, 1e-7)

    def test_chipola_fraction_and_numeric_sort(self):
        raw = ("charform,frequency,perMILL,CD_N,CD_percent\n"
               "乙,2,200000,1,0.25\n甲,8,800000,4,1.0\n").encode("utf-8")
        rows, total, contexts = module.parse_chipola(raw, "characters", 4)
        self.assertEqual((total, contexts), (10, 4))
        self.assertEqual(rows[1]["contextPercent"], 25)
        self.assertEqual(rows[1]["sourceRow"], 1)
        self.assertEqual(rows[0]["form"], "甲")

    def test_subtlex_header_denominators_and_rounded_rates(self):
        raw = ('"Total character count: 1,000"\t\n"Context number: 30"\t\n'
               'Character\tCHRCount\tCHR/million\tCHR-CD\tCHR-CD%\n'
               '啥\t1\t1000\t1\t3.33\n').encode("gb18030")
        rows, total, contexts = module.parse_subtlex(raw, "characters")
        self.assertEqual((total, contexts), (1000, 30))
        self.assertEqual(rows[0]["cumulativePercent"], 0.1)
        self.assertEqual(rows[0]["sourceContextPercent"], 3.33)

    def test_invalid_nonintegral_counts_are_rejected(self):
        for value in ["1.5", "nan", "inf", "-1"]:
            with self.assertRaises(ValueError):
                module.integer(value)

    def test_modified_snapshot_fails_before_reporting(self):
        with tempfile.TemporaryDirectory() as directory:
            destination = Path(directory)
            (destination / "sources.json").write_bytes((module.INPUT / "sources.json").read_bytes())
            (destination / "subtlex-characters.tsv").write_bytes(b"changed source")
            with patch.object(module, "INPUT", destination):
                with self.assertRaisesRegex(ValueError, "Source checksum"):
                    module.generate()

    def test_full_snapshot_examples_and_application_ids(self):
        outputs = module.generate()
        stats = json.loads(outputs["stats.json"])
        chars = {r["form"]: r for r in stats["examples"]["characters"]}
        words = {r["form"]: r for r in stats["examples"]["words"]}
        self.assertEqual((chars["啥"]["subtlexRank"], chars["啥"]["chipolaRank"]), (1060, 568))
        self.assertEqual((words["啥"]["subtlexRank"], words["啥"]["chipolaRank"]), (726, 326))
        self.assertEqual(stats["datasets"]["chipola-characters"]["tokenDenominator"], 46679524)
        import csv
        import io
        bindings = list(csv.DictReader(io.StringIO(outputs["application-characters.csv"].decode("utf-8"))))
        self.assertTrue(all(r["id"] == "Characters:" + r["form"] for r in bindings))
        for name, binding in stats["outputFiles"].items():
            self.assertEqual(module.sha256(outputs[name]), binding["sha256"])


if __name__ == "__main__":
    unittest.main()
