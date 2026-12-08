"""Protect review boundaries: stale evidence fails, mentions never approve aliases."""
import copy
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from graphical_relationship_inventory import radical_accounting, source_named_references, compare_source_references, validate_conflict_reviews

SPEC = importlib.util.spec_from_file_location(
    "graphical_review", Path(__file__).with_name("review-graphical-relationships.py"))
review = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(review)


class TargetReferences(unittest.TestCase):
    def test_reference_set_difference_is_only_a_screening_flag(self):
        entries = [{"id": "s", "sourceId": "shuowen"}, {"id": "h", "sourceId": "howell"}]
        refs = [{"glyph": "又", "sourceId": "howell"}, {"glyph": "月", "sourceId": "shuowen"}]
        comparison = compare_source_references(entries, refs)
        self.assertTrue(comparison["hasSourceReferenceDifference"])
        self.assertFalse(comparison["establishesHistoricalConflict"])
        self.assertFalse(comparison["establishesOccurrenceAlignment"])
        self.assertEqual(comparison["preferredHistoricalSourceId"], "howell")
        self.assertEqual(comparison["secondaryEntryIds"], ["s"])

    def test_empty_howell_extraction_does_not_promote_shuowen(self):
        comparison = compare_source_references(
            [{"id": "h", "sourceId": "howell"}, {"id": "s", "sourceId": "shuowen"}],
            [{"glyph": "水", "sourceId": "shuowen"}])
        self.assertEqual(comparison["preferredHistoricalSourceId"], "howell")
        self.assertFalse(comparison["hasSourceReferenceDifference"])
        self.assertIn("not-a-conflict-test", comparison["screeningStatus"])

    def test_stale_passage_disagreement_review_is_rejected(self):
        case = {"parentGlyph": "有", "componentIds": ["Unicode:20087"],
                "sourceBindings": [{"entryId": "h", "sourceTextSha256": "0" * 64}]}
        data = {"schemaVersion": 1, "sourcePriority": "howell-over-shuowen-on-conflict", "cases": [case]}
        with self.assertRaisesRegex(ValueError, "Stale source disagreement review"):
            validate_conflict_reviews(data, {"h": {"headword": "有", "sourceId": "howell", "text": "changed"}},
                                      {"Unicode:20087": {"有"}})

    def test_compact_handoff_preserves_exact_source_text_and_nested_records(self):
        value = {"policy": {"approved": False}, "fullComponentReview": [{"raw": "⺝\r\n𠂇", "paths": [[1, 0]]}],
                 "relationshipSourceEntries": {"one": {"text": "又# (hand) + 肉\n"}},
                 "parentDecompositionContexts": {"有": {"token": "{46}", "scope": [0]}}}
        self.assertEqual(json.loads(review.review_json(value)), value)

    def test_secondary_roots_and_radical_symbols_survive(self):
        cases = [
            ("䜌 (luán) / 亦", ["䜌", "亦"]),
            ("口 (kǒu) / 喧 (xuān)", ["口", "喧"]),
            ("虫 (chóng) / 昆 (kūn)", ["虫", "昆"]),
            ("𢀖 (from 巠) / 凡", ["𢀖", "巠", "凡"]),
            ("𠂉 / ⺈", ["𠂉", "⺈"]),
        ]
        for text, expected in cases:
            with self.subTest(text=text):
                refs = review.target_references(text, {})
                self.assertEqual([r["glyph"] for r in refs], expected)
                for reference in refs:
                    self.assertFalse(reference["lexicalInheritanceAllowed"])
                    for span in reference["sourceSpans"]:
                        self.assertEqual(text[span["start"]:span["end"]], reference["glyph"])

    def test_reading_gloss_and_visual_comparison_never_authorize_inheritance(self):
        for glyph, role in [("昆", "reviewer-described-reading-gloss"), ("亦", "visual-comparison-only")]:
            reference = review.target_references(glyph, {glyph: {"role": role}})[0]
            self.assertEqual(reference["role"], role)
            self.assertFalse(reference["lexicalInheritanceAllowed"])

    def test_unnamed_parent_is_unassessed(self):
        result = review.parent_review("龙", {"reviewerProposedParents": ["有"], "reviewerDisputedParents": ["布"]})
        self.assertEqual(result["assessment"], "not-assessed-by-reviewer")
        self.assertFalse(result["historicalRoleVerified"])

    def test_nested_sibling_radical_does_not_identify_an_unmatched_hanzi_slot(self):
        water = {"token": "氵", "path": [1, 0], "owner": "known-component",
                 "resolvedRadicals": [{"number": 85, "glyph": "水"}]}
        selected = {"token": "{46}", "path": [0], "owner": "parent", "resolvedRadicals": []}
        unknown = {"token": "？", "path": [0], "owner": "parent", "resolvedRadicals": []}
        parent = {"declaredRadicalNumber": 85, "hanzi": {"nodes": [unknown, water]},
                  "babelstone": [{"nodes": [selected, water], "expression": "recorded", "qualifiers": "G"}]}
        result = radical_accounting(parent, "{46}")
        self.assertEqual(result["sources"][0]["selectedTokenStatus"], "token-not-recorded-in-this-source")
        self.assertEqual(result["sources"][0]["occurrences"], [])
        occurrence = result["sources"][1]["occurrences"][0]
        self.assertEqual(occurrence["radicalAlreadyAccountedForOutsideOccurrence"][0]["path"], [1, 0])
        self.assertFalse(occurrence["permitsResidualIdentityInference"])

    def test_enclosing_radical_is_distinct_from_a_sibling_radical(self):
        nodes = [{"token": "水", "path": [0], "resolvedRadicals": [{"number": 85, "glyph": "水"}]},
                 {"token": "{46}", "path": [0, 1], "resolvedRadicals": []}]
        result = radical_accounting({"declaredRadicalNumber": 85, "hanzi": {"nodes": nodes}, "babelstone": []}, "{46}")
        occurrence = result["sources"][0]["occurrences"][0]
        self.assertEqual(occurrence["radicalAlreadyAccountedForOutsideOccurrence"], [])
        self.assertEqual(occurrence["enclosingRadicalBranches"][0]["path"], [0])

    def test_shuowen_description_words_do_not_become_named_components(self):
        refs = source_named_references({"sourceId": "shuowen", "text": "从肉，飛之形，童省聲。凡龍之屬皆从龍。"}, {})
        self.assertEqual([r["glyph"] for r in refs], ["肉", "龍", "童"])
        refs = source_named_references({"sourceId": "shuowen", "text": "从示以手持肉。"}, {})
        self.assertEqual([r["glyph"] for r in refs], ["示"])
        refs = source_named_references({"sourceId": "shuowen", "text": "从女取聲。"}, {})
        self.assertEqual([r["glyph"] for r in refs], ["女", "取"])
        refs = source_named_references({"sourceId": "shuowen", "text": "从象聲。"}, {})
        self.assertEqual([r["glyph"] for r in refs], ["象"])


class ReviewBoundaries(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.root_patch = patch.object(review, "ROOT", self.root)
        self.root_patch.start()
        self.addCleanup(self.root_patch.stop)
        self.proposal = {"id": "BabelStone:46", "token": "{46}", "category": "Category E: Test",
                         "suppliedColumns": ["#46", "middle of 電", "有", "又", "Unverified claim"]}
        self.proposal_patch = patch.object(review, "proposals", return_value=[self.proposal])
        self.proposal_patch.start()
        self.addCleanup(self.proposal_patch.stop)
        self.write("src/data/babelstone-components.json", {
            "sha256": "pinned", "components": {"46": {"id": 46, "description": "bottom of 竜",
                                                       "codePoint": 60464, "suggestedSubstitution": None}}})
        for section in ("characters", "components", "radicals", "strokes"):
            rows = [["有", "yǒu", "have", "recorded", "Common"]] if section == "characters" else []
            self.write(f"public/data/{section}.json", {section: rows})
        envelope = {"character": "有", "record": {"bindings": {"treeChecksum": "tree"}}}
        self.write("public/data/character-enrichment/6709.json", envelope)
        self.write("public/data/character-enrichment/babelstone-parents.json", {"46": "有"})
        self.write("public/data/character-enrichment/g-source-parents.json", {})
        file = "public/data/etymology/glyphs/0067.json"
        self.write(file, {"characters": {"有": {"entries": [
            {"id": source + ":test", "sourceId": source, "headword": "有", "text": "又 is mentioned",
             "sourceRecord": {"revision": "pinned"}, "sourceUrl": "https://example.test/" + source}
            for source in ("howell", "shuowen")]}}})
        self.write("public/data/etymology/index.json", {
            "records": {"Characters:有": {"status": "exact-headword", "file": "glyphs/0067.json"}},
            "shards": {"glyphs/0067.json": {"sha256": review.binding(file)["sha256"]}},
            "dataset_metadata": {"disclaimer": "unreviewed"}})
        for name in ("graphical-relationships-proposal.txt", "graphical-relationships-context.txt"):
            self.write(review.INPUT + name, {})
        self.write("importer/data/radical-identities/EquivalentUnifiedIdeograph.txt", {})
        self.write("scripts/review-graphical-relationships.py", {})
        self.reviewer_notes = {"schemaVersion": 1, "approvalEffect": "none",
                               "verificationPost": {}, "contentPost": {"candidates": {}}}
        self.write(review.REVIEWER_NOTES, self.reviewer_notes)
        self.write(review.CONFLICT_REVIEWS, {"schemaVersion": 1, "sourcePriority": "howell-over-shuowen-on-conflict", "cases": []})
        self.write(review.EVIDENCE, {
            "schemaVersion": 1,
            "unihan": {"sha256": "f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e",
                       "componentFields": {}, "parentRadicalFields": {}},
            "babelstone": {"sha256": "pinned", "standaloneRecords": {}},
            "cedict": {"entries": {}}})
        for path in [review.INPUT + "graphical-relationships-expansion-request.txt",
                     "scripts/graphical_relationship_inventory.py", "scripts/export-graphical-relationship-references.mjs",
                     "src/lib/howell-structure.ts", "src/lib/ids-tree.ts", "src/lib/radical-context.ts",
                     "src/lib/radical-identities.ts"]:
            self.write(path, {})
        self.snapshot = {
            "inputs": {"public/data/characters.json": review.binding("public/data/characters.json")["sha256"]},
            "structuralSource": {"sha256": "pinned"},
            "records": [{"id": "Characters:有", "kind": "Characters", "glyph": "有"}], "forms": [],
            "babelstone": [{"glyph": "有", "status": "current", "sidecar": "public/data/character-enrichment/6709.json",
                            "sidecarCanonicalSha256": review.sha(json.dumps(envelope, ensure_ascii=False,
                                                                           separators=(",", ":")).encode()),
                            "currentTreeChecksum": "tree", "alternatives": [
                                {"parseStatus": "parsed", "expression": "⿰{46}{46}", "qualifiers": "G",
                                 "occurrences": [{"token": "{46}", "path": [0]},
                                                 {"token": "{46}", "path": [1]}]}]}]}

    def write(self, name, data):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

    def test_two_source_mentions_and_repeated_occurrences_never_approve(self):
        queue, audit = review.build(self.snapshot)
        candidate = queue["candidates"][0]
        self.assertEqual(len(candidate["contexts"][0]["sourceTextMentionLeads"]), 2)
        self.assertFalse(candidate["approvedForRuntime"])
        self.assertEqual(candidate["status"], "defer")
        self.assertIn("supplied-description-does-not-match-pinned-definition", candidate["issues"])
        self.assertEqual(audit["summary"]["partParentPairs"], 1)
        self.assertEqual(audit["summary"]["occurrencesAcrossAlternatives"], 2)
        self.assertEqual([o["path"] for o in audit["inventory"][0]["occurrences"]], [[0], [1]])

    def test_changed_catalogue_invalidates_cached_snapshot(self):
        self.write("public/data/characters.json", {"characters": []})
        with self.assertRaisesRegex(ValueError, "Stale context snapshot"):
            review.build(self.snapshot)

    def test_changed_sidecar_invalidates_cached_snapshot(self):
        self.write("public/data/character-enrichment/6709.json", {"character": "changed"})
        with self.assertRaisesRegex(ValueError, "Stale sidecar snapshot"):
            review.build(self.snapshot)

    def test_source_version_mismatch_is_rejected(self):
        snapshot = copy.deepcopy(self.snapshot)
        snapshot["structuralSource"]["sha256"] = "other-version"
        with self.assertRaisesRegex(ValueError, "BabelStone source checksum mismatch"):
            review.build(snapshot)

    def test_changed_etymology_shard_is_rejected(self):
        self.write("public/data/etymology/glyphs/0067.json", {"characters": {}})
        with self.assertRaisesRegex(ValueError, "Stale etymology shard"):
            review.build(self.snapshot)

    def test_reviewer_caution_defers_claim_without_inventing_parent_occurrences(self):
        self.proposal["suppliedColumns"][1] = "bottom of 竜"
        self.reviewer_notes["contentPost"]["candidates"]["BabelStone:46"] = {
            "blocksCandidateWideClaim": True, "reviewerProposedParents": ["有"],
            "reviewerDisputedParents": ["龟"], "narrativeParentReferencesToCheck": ["官"]}
        self.write(review.REVIEWER_NOTES, self.reviewer_notes)
        queue, _ = review.build(self.snapshot)
        candidate = queue["candidates"][0]
        self.assertEqual(candidate["status"], "defer")
        self.assertEqual([c["parentGlyph"] for c in candidate["contexts"]], ["有"])
        context = candidate["contexts"][0]["reviewerContextAssessment"]
        self.assertEqual(context["assessment"], "reviewer-proposed-context-needs-source-review")
        self.assertFalse(context["historicalRoleVerified"])
        self.assertEqual([p["glyph"] for p in candidate["reviewerNamedParentChecks"]
                          if not p["hasValidatedOccurrence"]], ["龟", "官"])
        self.assertFalse(candidate["approvedForRuntime"])

    def test_simplification_candidate_requires_component_correspondence_evidence(self):
        self.proposal.update(id="Unicode:3005C", token="𰁜", category="Category A: Test",
                             suppliedColumns=["𰁜", "U+3005C", "0", "", "䜌 (luán) / 亦", "Unverified"])
        self.reviewer_notes["contentPost"]["candidates"]["Unicode:3005C"] = {
            "targetRoles": {"亦": {"role": "visual-comparison-only"}}}
        self.write(review.REVIEWER_NOTES, self.reviewer_notes)
        queue, _ = review.build(self.snapshot)
        candidate = queue["candidates"][0]
        self.assertEqual([t["glyph"] for t in candidate["proposedTargets"]], ["䜌", "亦"])
        requirements = candidate["evidenceRequirements"]
        self.assertEqual(requirements["originalParentTextMentionLeadCount"], 0)
        self.assertEqual(requirements["simplificationTableEvidence"], "not-attached")
        self.assertFalse(requirements["relationshipSourceEvidenceAttached"])

    def test_source_line_tampering_is_rejected(self):
        evidence = json.loads((self.root / review.EVIDENCE).read_text(encoding="utf-8"))
        evidence["unihan"]["parentRadicalFields"]["有"] = {
            "rawLine": "changed", "lineSha256": "0" * 64, "field": "kRSUnicode", "value": "74.2"}
        self.write(review.EVIDENCE, evidence)
        with self.assertRaisesRegex(ValueError, "source line checksum mismatch"):
            review.build(self.snapshot)

    def test_complete_inventory_adds_non_sample_part_without_spoofing_identity(self):
        glyph = "𠂇"
        self.snapshot["babelstone"][0]["alternatives"][0]["occurrences"].append({"token": glyph, "path": [2]})
        self.write("public/data/character-enrichment/g-source-parents.json", {glyph: "有"})
        evidence = json.loads((self.root / review.EVIDENCE).read_text(encoding="utf-8"))
        raw = "U+20087\tkSpoofingVariant\tU+53C8\n"
        evidence["unihan"]["componentFields"][glyph] = [{"field": "kSpoofingVariant", "value": "U+53C8",
                                                         "rawLine": raw, "lineSha256": review.sha(raw.encode())}]
        self.write(review.EVIDENCE, evidence)
        queue, _ = review.build(self.snapshot)
        self.assertEqual(len(queue["fullComponentReview"]), 2)
        part = next(p for p in queue["fullComponentReview"] if p["token"] == glyph)
        self.assertIsNone(part["sampleProposalId"])
        self.assertEqual(part["recordedFormReferences"], [])
        self.assertEqual(part["otherUnihanFields"][0]["field"], "kSpoofingVariant")
        self.assertFalse(part["approvedForRuntime"])

    def test_howell_has_priority_over_shuowen_when_sources_conflict(self):
        file = "public/data/etymology/glyphs/0067.json"
        self.write(file, {"characters": {"有": {"entries": [
            {"id": "shuowen:test", "sourceId": "shuowen", "headword": "有", "text": "从月又聲。",
             "sourceRecord": {"revision": "pinned"}, "sourceUrl": "https://example.test/shuowen"},
            {"id": "howell:test", "sourceId": "howell", "headword": "有", "text": "又 is mentioned",
             "sourceRecord": {"revision": "pinned"}, "sourceUrl": "https://example.test/howell"},
        ]}}})
        self.write("public/data/etymology/index.json", {
            "records": {"Characters:有": {"status": "exact-headword", "file": "glyphs/0067.json"}},
            "shards": {"glyphs/0067.json": {"sha256": review.binding(file)["sha256"]}},
            "dataset_metadata": {"disclaimer": "unreviewed"}})
        queue, _ = review.build(self.snapshot, {
            "howell": {"howell:test": [{"glyph": "手", "sourceClause": "又#", "evidenceClass": "howell", "alignmentVerified": False}]},
            "structures": {}, "substitutions": {}, "parentDecompositions": {}, "radicalLinks": {}})
        leads = queue["candidates"][0]["contexts"][0]["sourceTextMentionLeads"]
        self.assertEqual([lead["sourceId"] for lead in leads], ["howell", "shuowen"])
        parent_context = queue["fullComponentReview"][0]["parentContexts"][0]
        self.assertEqual(parent_context["sourcePriority"], "howell-over-shuowen-on-conflict")
        self.assertTrue(parent_context["hasSourceConflict"])
        self.assertEqual(parent_context["sourceConflictStatus"], "potential-reference-set-difference")
        self.assertFalse(parent_context["sourceReferenceComparison"]["establishesHistoricalConflict"])
        self.assertEqual([(r["sourceId"], r["glyph"]) for r in parent_context["unassignedHistoricalReferences"]],
                         [("howell", "手"), ("shuowen", "月"), ("shuowen", "又")])


if __name__ == "__main__":
    unittest.main()
