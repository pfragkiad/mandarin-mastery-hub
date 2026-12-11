"""Prepare a bounded, unreviewed vocabulary-example batch from positive source records.

Exact substrings discover candidates only; they do not establish lexical boundaries,
reading, sense, translation quality or acceptance. Those require row-by-row AI review.
Existing gaps have priority, then words with one example. No lexical records are added.
"""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import uuid
import re

from vocabulary_store import read_vocabulary

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "importer/data/tatoeba"
OUTPUT = INPUT / "word-review/batch-002-candidates.json"
REVIEW = ROOT / "reports/tatoeba-word-review/reviews/v2-secondary-review/review.tsv"


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def prepare(limit, batch_name="002", maximum_examples=1, exclude_batches=None, allow_single=False):
    reviewed = list(csv.DictReader(REVIEW.open(encoding="utf-8"), delimiter="\t"))
    passes = {r["id"] for r in reviewed if r["reviewer_status"] == "Pass"}
    used = {int(r["chinese_source_id"]) for r in reviewed}
    # Later batches never repeat an earlier discovered sentence, including holds.
    if batch_name != "002":
        for path in sorted((INPUT / "word-review").glob("batch-*-candidates.json")):
            if exclude_batches is not None and path.name.split("-")[1] not in exclude_batches:
                continue
            used.update(c["chinese"]["id"] for c in json.loads(path.read_bytes())["candidates"])
    sources, hashes = [], {}
    for path in sorted((INPUT / "selected").glob("marked-*.jsonl")):
        raw = path.read_bytes()
        hashes[path.relative_to(ROOT).as_posix()] = sha(raw)
        sources.extend(json.loads(line) for line in raw.splitlines())
    candidates = []
    for row in sources:
        if row["id"] in used or not row["marking"]["eligibleForSecondaryReview"]:
            continue
        if any(t["script"] == "Hans" and t["text"] != row["text"] for t in row["transcriptions"]):
            continue  # This batch keeps exact source Chinese; no script conversion.
        if not 4 <= len(row["text"]) <= 28 or not row.get("contributor"):
            continue
        english = [e for e in row["englishTranslations"] if e.get("contributor") and 4 <= len(e["text"]) <= 130
                   and not e["marking"]["holds"] and "\n" not in e["text"]]
        if not english:
            continue
        english.sort(key=lambda e: (not e["marking"]["eligibleForSecondaryReview"], len(e["text"]), e["id"]))
        candidates.append((row, english[0]))
    words = []
    for entry in read_vocabulary()["entries"]:
        if entry.get("entryKind") != "word":
            continue
        remaining = [e for e in entry.get("examples", []) if e.get("linguisticSource") != "tatoeba" or e["id"] in passes]
        already_sourced = any(e.get("linguisticSource") == "tatoeba" for e in remaining)
        if len(remaining) <= maximum_examples and len(entry["simplified"]) >= (1 if allow_single else 2) and (batch_name == "002" or not already_sourced):
            words.append((len(remaining), entry))
    words.sort(key=lambda item: ((item[0] if batch_name == "002" else bool(item[0])), item[1].get("hskLevel") or 99, item[1].get("hsk_index") or 99999, item[1]["id"]))
    selected, selected_ids = [], set()
    for count, entry in words:
        matches = [(zh, en) for zh, en in candidates if zh["id"] not in selected_ids and entry["simplified"] in zh["text"]
                   and all(x["simplified"] != zh["text"] for x in entry.get("examples", []))]
        if not matches:
            continue
        matches.sort(key=lambda pair: (not pair[0]["marking"]["okTag"], len(pair[0]["text"]), -pair[0]["marking"]["positiveReviews"], pair[0]["id"]))
        zh, en = matches[0]
        selected_ids.add(zh["id"])
        identity = str(uuid.uuid5(uuid.NAMESPACE_URL, f"mandarin-mastery/tatoeba-word/{entry['id']}/{zh['id']}/{en['id']}"))
        selected.append({"id": identity, "entry_id": entry["id"],
                         "target": {k: entry.get(k) for k in ["simplified", "traditional", "pinyinDisplay", "meanings", "partOfSpeech", "hskLevel", "hsk_index"]},
                         "remainingExamplesAtSelection": count, "chinese": zh, "english": en})
        if len(selected) == limit:
            break
    return {"schemaVersion": 1, "batch": batch_name, "date": "2026-12-11", "status": "candidates_require_text_and_target_review",
            "sourceManifestSha256": sha((INPUT / "manifest.json").read_bytes()), "selectionInputsSha256": hashes,
            "previousReviewSha256": sha(REVIEW.read_bytes()), "candidates": selected}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=100)
    parser.add_argument("--batch", default="002")
    parser.add_argument("--max-examples", type=int, default=1)
    parser.add_argument("--exclude-batches", help="Comma-separated earlier batches to exclude; default excludes every earlier candidate pool")
    parser.add_argument("--allow-single-character", action="store_true", help="Allow explicit one-character word records; never creates character records")
    parser.add_argument("--write", action="store_true", required=True)
    args = parser.parse_args()
    if not 1 <= args.limit <= 1000 or not re.fullmatch(r"\d{3}", args.batch) or args.max_examples not in {1, 2}:
        parser.error("Use limit 1..1000, a three-digit batch ID and max-examples 1 or 2")
    OUTPUT = INPUT / "word-review" / f"batch-{args.batch}-candidates.json"
    if OUTPUT.exists():
        raise SystemExit("Batch already exists; preserve it and create a new numbered batch")
    exclusions = args.exclude_batches.split(",") if args.exclude_batches else None
    if exclusions is not None and any(not re.fullmatch(r"\d{3}", b) for b in exclusions):
        parser.error("Excluded batch IDs must have three digits")
    batch = prepare(args.limit, args.batch, args.max_examples, exclusions, args.allow_single_character)
    OUTPUT.write_bytes((json.dumps(batch, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
    print(f"Prepared {len(batch['candidates'])} candidates; none accepted automatically")
