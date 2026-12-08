"""Compile owner-approved graphical relationships into the lazy runtime export.

Input: importer/data/components/graphical-relationships-approved.json (hand-authored
approvals) validated against the regenerable review queue. Output:
public/data/graphical-relationships.json, the only relationship file the app reads.

Every approval must name one exact current occurrence (parent, token, expression,
qualifiers, path, treeChecksum), one exact source passage (entry ID + original-text
SHA-256) recorded for that parent, and one exact Characters target row. Anything
stale, duplicated or unknown aborts the export: the queue's candidates, mentions and
dispositions never approve a link by themselves. Nothing here copies readings,
meanings, radical identities or geometry onto a graphical part.

Usage: python scripts/export-graphical-relationships.py --write | --check
"""
import argparse
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APPROVED = ROOT / "importer/data/components/graphical-relationships-approved.json"
REVIEW = ROOT / "importer/data/components/graphical-relationships-review.json"
CHARACTERS = ROOT / "public/data/characters.json"
OUTPUT = ROOT / "public/data/graphical-relationships.json"
REQUIRED = ("partId", "parentGlyph", "token", "expression", "qualifiers", "path", "treeChecksum",
            "targetGlyph", "sourceEntryId", "sourceTextSha256", "approvedBy", "approvedOn")
NOTICE = "Not verified modern etymology"


def sha256_text(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def build(approved, review, character_rows):
    """Return the export dict; raise ValueError on any binding that is not exact and current."""
    if approved.get("schemaVersion") != 1 or not isinstance(approved.get("approvals"), list):
        raise ValueError("Unsupported approvals file")
    parts = {part["id"]: part for part in review["fullComponentReview"]}
    entries = review["relationshipSourceEntries"]
    rows = {row[0]: row for row in character_rows}
    seen, relationships = set(), []
    for number, approval in enumerate(approved["approvals"], 1):
        missing = [field for field in REQUIRED if approval.get(field) in (None, "")]
        if missing:
            raise ValueError(f"Approval {number} lacks {', '.join(missing)}")
        part = parts.get(approval["partId"])
        if not part or part["token"] != approval["token"]:
            raise ValueError(f"Approval {number}: unknown part or token {approval['partId']}")
        parent = approval["parentGlyph"]
        context = next((item for item in part["parentContexts"] if item["parentGlyph"] == parent), None)
        occurrence = next((item for item in (context or {}).get("exactOccurrences", [])
                           if item["parentId"] == f"Characters:{parent}" and item["token"] == approval["token"]
                           and item["expression"] == approval["expression"] and item["qualifiers"] == approval["qualifiers"]
                           and item["path"] == approval["path"] and item["treeChecksum"] == approval["treeChecksum"]), None)
        if not occurrence:
            raise ValueError(f"Approval {number}: no exact current occurrence of {approval['token']} in {parent}")
        entry = entries.get(approval["sourceEntryId"])
        if (not entry or approval["sourceEntryId"] not in context.get("sourceEntryIds", []) or entry["headword"] != parent
                or entry["sourceTextSha256"] != approval["sourceTextSha256"] or sha256_text(entry["text"]) != approval["sourceTextSha256"]):
            raise ValueError(f"Approval {number}: stale or unrelated source passage {approval['sourceEntryId']}")
        target = rows.get(approval["targetGlyph"])
        if not target:
            raise ValueError(f"Approval {number}: target {approval['targetGlyph']} has no exact Characters record")
        key = (approval["partId"], parent, approval["expression"], approval["qualifiers"], tuple(approval["path"]), approval["targetGlyph"])
        if key in seen:
            raise ValueError(f"Approval {number}: duplicate relationship")
        seen.add(key)
        path = "-".join(str(step) for step in approval["path"])
        relationships.append({
            "id": f"{approval['partId']}@{parent}/{approval['qualifiers']}/{path}>{approval['targetGlyph']}",
            "partId": approval["partId"], "token": approval["token"],
            "parent": {"glyph": parent, "recordId": f"Characters:{parent}"},
            "expression": approval["expression"], "qualifiers": approval["qualifiers"],
            "path": approval["path"], "treeChecksum": approval["treeChecksum"],
            "target": {"glyph": approval["targetGlyph"], "recordId": f"Characters:{approval['targetGlyph']}", "row": target},
            "source": {"entryId": entry["id"], "sourceId": entry["sourceId"], "headword": entry["headword"],
                       "sourceTextSha256": entry["sourceTextSha256"], "sourceUrl": entry.get("sourceUrl", "")},
            "approval": {"approvedBy": approval["approvedBy"], "approvedOn": approval["approvedOn"], "note": approval.get("note", "")},
        })
    return {
        "format": "mandarin-graphical-relationships", "schemaVersion": 1,
        "generatedBy": "python scripts/export-graphical-relationships.py --write",
        "reviewStatus": "approved-runtime-export" if relationships else "no-approved-relationships",
        "notice": NOTICE, "sourcePriority": "howell-over-shuowen-on-conflict",
        "lexicalInheritanceAllowed": False,
        "approvedRuntimeRelationships": len(relationships), "relationships": relationships,
    }


def render():
    approved = json.loads(APPROVED.read_text(encoding="utf-8"))
    review = json.loads(REVIEW.read_text(encoding="utf-8"))
    rows = json.loads(CHARACTERS.read_text(encoding="utf-8"))["characters"]
    return json.dumps(build(approved, review, rows), ensure_ascii=False, indent=2) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    text = render()
    if args.write:
        OUTPUT.write_bytes(text.encode("utf-8"))
    elif not OUTPUT.exists() or OUTPUT.read_bytes().replace(b"\r\n", b"\n") != text.encode("utf-8"):
        sys.exit("public/data/graphical-relationships.json is stale; run --write")
    print(f"{json.loads(text)['approvedRuntimeRelationships']} approved runtime relationships")


if __name__ == "__main__":
    main()
