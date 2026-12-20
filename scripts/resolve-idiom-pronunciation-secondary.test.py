"""Guard source scope, regional handling and contextual idiom corrections."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location(
    "secondary_readings", Path(__file__).with_name("resolve-idiom-pronunciation-secondary.py"))
review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)


def row(**overrides):
    return {"id": "test", "simplified": "好景不长", "traditional": "好景不長",
            "supplied_pinyin": "hǎo jǐng bù zhǎng", "recommended_pinyin": "hǎo jǐng bù cháng",
            "assessment": "unverified_no_source", **overrides}


def reference(pinyin="hǎo jǐng bù cháng", source="wiktionary", **overrides):
    return {"source": source, "word": "好景不长", "pinyin": pinyin, **overrides}


class SecondaryPronunciationTests(unittest.TestCase):
    def test_single_dictionary_source_is_usable_including_regional(self):
        for source in ["wiktionary", "chinese_xinhua", "moe_revised", "cross_strait"]:
            selected = review.choose(row(), [reference(source=source, region="Taiwan Mandarin")])
            self.assertEqual(selected[:2], ("hǎo jǐng bù cháng", "single_recorded_source"))

    def test_no_source_or_conflicting_readings_do_not_guess(self):
        self.assertEqual(review.choose(row(), [])[:2], (None, "no_usable_source"))
        result = review.choose(row(), [reference(), reference("hào jǐng bù cháng")])
        self.assertEqual(result[:2], (None, "source_conflict"))

    def test_attested_existing_regional_reading_is_retained(self):
        supplied = row()["supplied_pinyin"]
        for assessment in ["unverified_no_source", "correction_needed", "attested_variation"]:
            result = review.choose(row(assessment=assessment), [
                reference(supplied, "moe_revised", region="Taiwan Mandarin"), reference()])
            self.assertEqual(result[0], supplied)

    def test_cedict_priority_and_ambiguous_alternatives(self):
        self.assertEqual(review.choose(row(), [reference(source="cc_cedict_clause"),
                                               reference("hào jǐng bù cháng")])[0],
                         "hǎo jǐng bù cháng")
        self.assertEqual(review.choose(row(), [reference(source="cc_cedict_clause"),
                         reference("hào jǐng bù cháng", "cc_cedict_clause")])[:2],
                         (None, "ambiguous_cedict_readings"))

    def test_cross_strait_regions_remain_separate(self):
        readings = list(review.expand_reference(reference(
            "hǎo jǐng bù cháng<br>陸⃝hào jǐng bù cháng", "cross_strait")))
        self.assertEqual([r["region"] for r in readings], ["Taiwan Mandarin", "Mainland Mandarin"])
        self.assertEqual(readings[1]["pinyin"], "hào jǐng bù cháng")

    def test_invalid_or_truncated_syllables_cannot_supply_a_reading(self):
        for malformed in ["hǎo jǐng bù", "hǎo jǐng bù cháng extra", "hǎo jǐng bù m", "hǎó jǐng bù cháng"]:
            self.assertIsNone(review.syllables("好景不长", malformed))
            self.assertIsNone(review.choose(row(), [reference(malformed)])[0])
        self.assertEqual(review.syllables("好景不长", "hǎo jǐngbù cháng"),
                         ("hǎo", "jǐng", "bù", "cháng"))

    def test_other_headword_manual_citation_cannot_override(self):
        manual = {"decision": "correct", "pinyin": "hǎo jǐng bù cháng", "reason": "test",
                  "references": [reference(word="好事不长")]}
        self.assertEqual(review.choose(row(), [], manual)[:2], (None, "manual_review_needs_evidence"))

    def test_compound_bindings_reject_stale_tuples_and_unbound_changes(self):
        manual = json.loads(review.MANUAL.read_text(encoding="utf8"))["entries"]
        item = next(entry for entry in manual if entry["hanzi"] == "重建家园")
        source_row = row(id=item["id"], simplified=item["hanzi"], supplied_pinyin=item["suppliedPinyin"])
        review.validate_compounds(source_row, item)
        stale = copy.deepcopy(item)
        stale["bindings"][0]["start"] += 1
        with self.assertRaisesRegex(ValueError, "Stale contextual compound binding"):
            review.validate_compounds(source_row, stale)
        unbound = copy.deepcopy(item)
        unbound["pinyin"] = item["pinyin"].replace("jiā", "jià")
        with self.assertRaisesRegex(ValueError, "Unbound contextual pronunciation change"):
            review.validate_compounds(source_row, unbound)

    def test_complete_source_bound_review_and_context_regressions(self):
        payload = json.loads(review.build_outputs()[review.OUTPUT])
        self.assertEqual(len(payload["entries"]), 2461)
        self.assertEqual(len({entry["id"] for entry in payload["entries"]}), 2461)
        self.assertEqual(payload["counts"], {"corrected": 309, "retained_supported": 1879,
                                             "flagged_for_review": 272, "excluded_duplicate": 1})
        by_word = {entry["hanzi"]: entry for entry in payload["entries"]}
        for word, pinyin in {"君子好逑": "hǎo", "为国为民": "wèi", "纯属骗局": "shǔ",
                             "一言中的": "zhòng", "放下屠刀立地成佛": "fó",
                             "钻心刺骨": "zuān", "失败为成功之母": "mǔ"}.items():
            self.assertIn(pinyin, by_word[word]["pinyin"])
        self.assertEqual(by_word["严于律已"]["pinyin"], "yán yú lǜ jǐ")
        self.assertEqual(by_word["严于律已"]["correctedHanzi"], "严于律己")
        self.assertEqual(by_word["严于律已"]["status"], "excluded_duplicate")
        self.assertEqual(by_word["严于律已"]["canonicalId"], "idiom-649")
        for entry in payload["entries"]:
            if entry["pinyin"] is not None:
                self.assertTrue(entry["support"], entry["id"])

    def test_paired_headword_requires_approval_and_exact_dictionary_tuple(self):
        manual = json.loads(review.ROUND4.read_text(encoding="utf8"))["entries"]
        item = next(entry for entry in manual if entry["decision"] == "correct_headword")
        source_row = row(id=item["id"], simplified=item["hanzi"], traditional=item["traditional"],
                         supplied_pinyin=item["suppliedPinyin"])
        self.assertEqual(review.validate_headword(source_row, item)["pinyin"], "yán yú lǜ jǐ")
        for field, value in [("ownerApprovedHeadword", False), ("correctedHanzi", "严于律已"),
                             ("correctedTraditional", "嚴於律已"), ("pinyin", "yán yú lǜ yǐ")]:
            stale = copy.deepcopy(item)
            stale[field] = value
            with self.assertRaisesRegex(ValueError, "Unapproved or stale paired headword"):
                review.validate_headword(source_row, stale)


if __name__ == "__main__":
    unittest.main()
