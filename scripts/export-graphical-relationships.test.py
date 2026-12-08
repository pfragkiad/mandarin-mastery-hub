"""Approvals export fails closed: only exact, current, source-bound rows are compiled."""
import copy
import hashlib
import importlib.util
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location("graphical_export", Path(__file__).with_name("export-graphical-relationships.py"))
export = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(export)

TEXT = "又# (right hand/arm) + 肉 flesh"
HASH = hashlib.sha256(TEXT.encode()).hexdigest()
TREE = "a" * 64
REVIEW = {
    "fullComponentReview": [{"id": "Unicode:20087", "token": "𠂇", "parentContexts": [{
        "parentGlyph": "有", "sourceEntryIds": ["howell:6709"],
        "exactOccurrences": [{"parentId": "Characters:有", "token": "𠂇", "expression": "⿸𠂇⺝",
                              "qualifiers": "GHJKPV[S]", "path": [0], "treeChecksum": TREE}]}]}],
    "relationshipSourceEntries": {"howell:6709": {"id": "howell:6709", "sourceId": "howell", "headword": "有",
                                                  "text": TEXT, "sourceTextSha256": HASH, "sourceUrl": "https://example.org"}},
}
ROWS = [["又", "yòu", "and, also, again, in addition", "2 strokes · 又 radical", "Common"]]
APPROVAL = {"partId": "Unicode:20087", "parentGlyph": "有", "token": "𠂇", "expression": "⿸𠂇⺝",
            "qualifiers": "GHJKPV[S]", "path": [0], "treeChecksum": TREE, "targetGlyph": "又",
            "sourceEntryId": "howell:6709", "sourceTextSha256": HASH, "approvedBy": "owner", "approvedOn": "2026-12-08"}


def approved(*rows):
    return {"schemaVersion": 1, "approvals": list(rows)}


class Export(unittest.TestCase):
    def test_no_approvals_exports_nothing(self):
        result = export.build(approved(), REVIEW, ROWS)
        self.assertEqual(result["approvedRuntimeRelationships"], 0)
        self.assertEqual(result["reviewStatus"], "no-approved-relationships")
        self.assertEqual(result["relationships"], [])

    def test_exact_approval_is_exported_with_its_bindings_and_no_inheritance(self):
        result = export.build(approved(APPROVAL), REVIEW, ROWS)
        relationship = result["relationships"][0]
        self.assertEqual(result["reviewStatus"], "approved-runtime-export")
        self.assertFalse(result["lexicalInheritanceAllowed"])
        self.assertEqual(relationship["parent"]["recordId"], "Characters:有")
        self.assertEqual(relationship["target"]["row"], ROWS[0])
        self.assertEqual(relationship["source"]["sourceTextSha256"], HASH)
        self.assertEqual((relationship["path"], relationship["treeChecksum"]), ([0], TREE))

    def test_any_changed_binding_fails_closed(self):
        for field, value in (("treeChecksum", "b" * 64), ("path", [1]), ("qualifiers", "G"), ("expression", "⿸𠂇月"),
                             ("sourceTextSha256", "0" * 64), ("targetGlyph", "右"), ("parentGlyph", "右"), ("token", "又")):
            row = copy.deepcopy(APPROVAL)
            row[field] = value
            with self.assertRaises(ValueError, msg=field):
                export.build(approved(row), REVIEW, ROWS)

    def test_duplicates_and_incomplete_rows_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            export.build(approved(APPROVAL, APPROVAL), REVIEW, ROWS)
        row = copy.deepcopy(APPROVAL)
        del row["approvedBy"]
        with self.assertRaisesRegex(ValueError, "lacks approvedBy"):
            export.build(approved(row), REVIEW, ROWS)


if __name__ == "__main__":
    unittest.main()
