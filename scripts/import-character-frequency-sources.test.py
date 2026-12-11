"""Verify three-source imports, exact identity and preservation on written reimport."""
import copy
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("character_frequency_sources", Path(__file__).with_name("import-character-frequency-sources.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class CharacterFrequencySourcesTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.original = json.loads(module.OUTPUT.read_bytes())
        cls.imported = module.augment_usage_order(cls.original)

    def test_legacy_fields_are_exactly_preserved(self):
        for key in self.original.keys() - {module.SOURCE_KEY}:
            self.assertEqual(self.original[key], self.imported[key], key)
        self.assertEqual(self.imported["schemaVersion"], 2)

    def test_source_types_and_character_not_word_ranks(self):
        sources = self.imported[module.SOURCE_KEY]
        self.assertEqual(list(sources), ["written", "subtlex", "chipola"])
        self.assertEqual([len(sources[s]["characters"]) for s in ["subtlex", "chipola"]], [5936, 4613])
        self.assertEqual([sources[s]["characters"]["啥"]["rank"] for s in sources], [2082, 1060, 568])
        self.assertEqual(sources["subtlex"]["characters"]["啥"]["count"], 4369)
        self.assertEqual(sources["chipola"]["characters"]["啥"]["count"], 10327)
        self.assertNotIn("什么", sources["subtlex"]["characters"])
        self.assertNotIn("什么", sources["chipola"]["characters"])

    def test_written_values_are_source_bound_not_new_estimates(self):
        written = self.imported[module.SOURCE_KEY]["written"]["characters"]
        scope = self.original["scopes"]["all"]
        self.assertEqual(set(written), set(scope["characters"]))
        for glyph, item in written.items():
            self.assertEqual(item["rank"], scope["characters"][glyph])
            self.assertEqual(item["percent"], scope["individual"]["characters"].get(glyph))
            self.assertEqual(item["cumulativePercent"], scope["cumulative"]["characters"].get(glyph))
            self.assertIsNone(item["count"])
            self.assertIsNone(item["contextCount"])

    def test_spoken_statistics_use_full_source_counts(self):
        for source in ["subtlex", "chipola"]:
            data = self.imported[module.SOURCE_KEY][source]
            total = data["statistics"]["tokenDenominator"]
            self.assertEqual(sum(r["count"] for r in data["characters"].values()), total)
            self.assertAlmostEqual(sum(r["percent"] for r in data["characters"].values()), 100, places=6)
            for record in data["characters"].values():
                self.assertAlmostEqual(record["percent"], record["count"] / total * 100, places=8)
                self.assertGreaterEqual(record["cumulativePercent"], record["percent"])
            self.assertEqual(data["provenance"]["sourceManifestSha256"],
                             module.builder.sha256((module.builder.INPUT / "sources.json").read_bytes()))
        self.assertEqual(self.imported[module.SOURCE_KEY]["chipola"]["statistics"]["tokenDenominator"], 46679524)

    def test_no_aliases_or_borrowed_missing_measurements(self):
        sources = self.imported[module.SOURCE_KEY]
        for source in sources.values():
            self.assertIsNone(source["characters"].get("not a character"))
        self.assertNotEqual(sources["subtlex"]["characters"]["门"], sources["subtlex"]["characters"].get("門"))

    def test_repeated_import_is_byte_identical(self):
        self.assertEqual(module.encode(self.imported), module.encode(module.augment_usage_order(self.imported)))

    def test_base_reimport_preserves_spoken_and_refreshes_written(self):
        replacement = {key: copy.deepcopy(value) for key, value in self.original.items() if key != module.SOURCE_KEY}
        replacement["scopes"]["all"]["characters"]["啥"] = 2000
        result = module.preserve_character_sources(self.imported, replacement)
        self.assertEqual(result[module.SOURCE_KEY]["subtlex"], self.imported[module.SOURCE_KEY]["subtlex"])
        self.assertEqual(result[module.SOURCE_KEY]["chipola"], self.imported[module.SOURCE_KEY]["chipola"])
        self.assertEqual(result[module.SOURCE_KEY]["written"]["characters"]["啥"]["rank"], 2000)
        self.assertEqual(self.imported[module.SOURCE_KEY]["written"]["characters"]["啥"]["rank"], 2082)

    def test_actual_written_importer_keeps_spoken_extension(self):
        # A tiny complete supplied-export fixture exercises the actual CLI, not
        # just the preservation helper. No repository sources are replaced.
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            output = root / "public/data/usage-order.json"
            output.parent.mkdir(parents=True)
            output.write_bytes(module.encode(self.imported))
            for scope in ["all-forms", "non-traditional"]:
                target = root / "export" / scope
                target.mkdir(parents=True)
                parts = {
                    "characters": {"source": self.original["source"], "records": [{"glyph": "啥", "frequency": {"sourceRank": 1, "cumulativePercent": 100, "perMillion": 1000000}}]},
                    "components": {"methodology": {"status": "fixture"}, "records": [{"glyph": "口", "derivedRank": 1, "cumulativeExposurePercent": 100, "exposurePercent": 100}]},
                    "radicals": {"records": [{"radicalNumber": 30, "derivedRank": 1, "weightedExposure": 100}]},
                }
                for name, value in parts.items():
                    (target / f"{name}.json").write_text(json.dumps(value), encoding="utf-8")
            subprocess.run([sys.executable, str(Path(__file__).with_name("import-usage-order.py")), str(root / "export")], cwd=root, check=True, capture_output=True)
            result = json.loads(output.read_bytes())
            self.assertEqual(result[module.SOURCE_KEY]["subtlex"], self.imported[module.SOURCE_KEY]["subtlex"])
            self.assertEqual(result[module.SOURCE_KEY]["chipola"], self.imported[module.SOURCE_KEY]["chipola"])
            self.assertEqual(result[module.SOURCE_KEY]["written"]["characters"]["啥"]["rank"], 1)


if __name__ == "__main__":
    unittest.main()
