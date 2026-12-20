"""Check the owner's source policy, exact identities and reproducible export."""
import copy
import csv
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


def load_script(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


review = load_script("import-idiom-pronunciations")
runtime = load_script("import-idioms")
ROW = {"id": "603", "simplified": "好景不长", "traditional": "好景不長", "pinyin": "hǎo jǐngbù zhǎng"}


def evidence(*readings):
    return {"id": ROW["id"], "simplified": ROW["simplified"],
            "suppliedPinyin": ROW["pinyin"], "readings": list(readings)}


def reading(source, pinyin, **fields):
    return {"source": source, "word": ROW["simplified"], "pinyin": pinyin, "phonetic": False, **fields}


class PronunciationPolicyTests(unittest.TestCase):
    def test_cedict_wins_when_xinhua_and_wiktionary_disagree(self):
        pinyin, method, _ = review.decide(ROW, evidence(
            reading("cc_cedict", "hǎo jǐng bù cháng"),
            reading("chinese_xinhua", ROW["pinyin"]), reading("wiktionary", ROW["pinyin"])))
        self.assertEqual((pinyin, method), ("hǎo jǐng bù cháng", "cc_cedict"))

    def test_without_cedict_requires_xinhua_wiktionary_agreement(self):
        correct = "hǎo jǐng bù cháng"
        pinyin, method, _ = review.decide(ROW, evidence(
            reading("chinese_xinhua", correct), reading("wiktionary", "hǎojǐngbùcháng")))
        self.assertEqual((pinyin, method), (correct, "xinhua_wiktionary_agreement"))
        for readings in [(reading("chinese_xinhua", correct),),
                         (reading("chinese_xinhua", correct), reading("wiktionary", ROW["pinyin"]))]:
            self.assertIsNone(review.decide(ROW, evidence(*readings))[0])

    def test_phonetic_regional_and_other_headwords_cannot_supply_agreement(self):
        correct = "hǎo jǐng bù cháng"
        for fields in [{"phonetic": True}, {"regional": True}, {"word": "好事不长"}]:
            self.assertIsNone(review.decide(ROW, evidence(
                reading("chinese_xinhua", correct), reading("wiktionary", correct, **fields)))[0])
        self.assertIsNone(review.decide(ROW, evidence(reading("cc_cedict", correct, word="好事不长")))[0])

    def test_multiple_readings_retain_attested_supplied_reading_else_flag(self):
        supplied = reading("cc_cedict", "hǎo jǐng bù zhǎng")
        other = reading("cc_cedict", "hǎo jǐng bù cháng")
        self.assertEqual(review.decide(ROW, evidence(other, supplied))[0], supplied["pinyin"])
        self.assertEqual(review.decide(ROW, evidence(other, reading("cc_cedict", "hào jǐng bù cháng")))[1],
                         "ambiguous_reference_readings")

    def test_stale_evidence_fails_closed(self):
        for field in ["id", "simplified", "suppliedPinyin"]:
            stale = evidence()
            stale[field] += "changed"
            with self.assertRaisesRegex(ValueError, "Stale pronunciation evidence"):
                review.decide(ROW, stale)

    def test_all_records_audited_and_only_exact_pinyin_fields_change(self):
        outputs = review.build_outputs()
        corrections = json.loads(outputs[review.CORRECTIONS])
        audit = list(csv.DictReader(io.StringIO(outputs[review.AUDIT]), delimiter="\t"))
        self.assertEqual(len(audit), 8519)
        self.assertEqual(sum(corrections["counts"].values()), len(audit))
        self.assertEqual(len({row["id"] for row in audit}), len(audit))
        self.assertEqual(sum(row["status"] == "corrected" for row in audit), len(corrections["entries"]))
        payload = runtime.build_payload()
        with review.INPUT.open(encoding="utf-8", newline="") as stream:
            original = {"idiom-" + row["id"]: row for row in csv.DictReader(stream, delimiter="\t")}
        for row in payload["entries"]:
            self.assertEqual(row["hanzi"], original[row["id"]]["simplified"])
            self.assertEqual(row["meaning"], original[row["id"]]["meaning_en"])
            self.assertEqual(row["rank"], int(original[row["id"]]["frequency_rank"]))
        by_id = {row["id"]: row for row in payload["entries"]}
        self.assertEqual(by_id["idiom-603"]["pinyin"], "hǎo jǐng bù cháng")
        self.assertEqual(by_id["idiom-774"]["pinyin"], "rěn jùn bù jīn")
        self.assertEqual(by_id["idiom-817"]["pinyin"], original["idiom-817"]["pinyin"])
        for row in audit:
            self.assertEqual(by_id[row["id"]]["pinyin"], row["runtime_pinyin"])
            if row["status"] == "flagged_for_review":
                self.assertEqual(row["runtime_pinyin"], row["supplied_pinyin"])

    def test_runtime_rejects_stale_source_tuples_hashes_and_duplicate_corrections(self):
        original = json.loads(review.CORRECTIONS.read_text(encoding="utf-8"))
        variants = []
        stale = copy.deepcopy(original)
        stale["entries"][0]["suppliedPinyin"] += "changed"
        variants.append(stale)
        stale = copy.deepcopy(original)
        stale["inputSha256"][str(review.INPUT.relative_to(review.ROOT)).replace("\\", "/")] = "stale"
        variants.append(stale)
        stale = copy.deepcopy(original)
        stale["entries"].append(stale["entries"][0])
        variants.append(stale)
        with tempfile.TemporaryDirectory() as directory:
            correction_path = Path(directory) / "corrections.json"
            for variant in variants:
                correction_path.write_text(json.dumps(variant), encoding="utf-8")
                with patch.object(runtime, "PRONUNCIATION_CORRECTIONS_PATH", correction_path):
                    with self.assertRaises(ValueError):
                        runtime.build_payload()


if __name__ == "__main__":
    unittest.main()
