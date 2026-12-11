"""Reproduce the source-bound preliminary AI review of the frozen Tatoeba baseline.

Produces offline flat files only. Reviewer findings and proposals are not edits,
approvals, verified speech provenance, or native-speaker certification.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
from collections import Counter
from pathlib import Path

from vocabulary_store import read_vocabulary

ROOT = Path(__file__).resolve().parents[1]
VOCABULARY = ROOT / "src/data/vocabulary"
DECISIONS = ROOT / "importer/data/tatoeba/word-review/preliminary-review.json"
OUTPUT = ROOT / "reports/tatoeba-word-review"
BASELINE = DECISIONS.with_name("baseline-vocabulary.json")
SPOKEN = {"everyday_conversation", "formal_or_specialist", "written_or_literary", "context_dependent", "awkward"}
TEXT = {"no_obvious_text_issue", "needs_review", "needs_correction"}
FIELDS = ["id", "entry_id", "reference_headword", "reference_traditional", "reference_pinyin", "reference_meanings", "reference_pos", "hsk_level", "hsk_index",
          "sentence", "sentence_pinyin", "translation", "current_style", "current_register", "current_review_status",
          "chinese_source_id", "chinese_source_url", "chinese_author", "english_source_id", "english_source_url", "english_author", "license",
          "binding_sha256", "ai_review_stage", "ai_text_assessment", "ai_spoken_suitability", "ai_findings", "ai_proposed_sentence", "ai_proposed_translation",
          "ai_pinyin_review_scope", "spoken_origin_verified", "reviewer_status", "reviewer_spoken_suitability", "reviewer_notes", "reviewer_proposed_sentence", "reviewer_proposed_pinyin", "reviewer_proposed_translation"]


def canonical(value: object) -> bytes:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False).encode("utf-8")


def digest(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest()


def collect(vocabulary: Path | None = None) -> list[dict]:
    # Freeze this historical handoff after Pass-only publication changes runtime
    # membership/statuses. Explicit paths still export fixture/alternate data.
    if vocabulary is None:
        manifest = json.loads(BASELINE.with_name("baseline-manifest.json").read_bytes())
        raw = BASELINE.read_bytes()
        if digest(raw) != manifest["sha256"] or len(raw) != manifest["bytes"]:
            raise ValueError("Changed baseline vocabulary snapshot")
        entries = json.loads(raw)["entries"]
    else:
        entries = read_vocabulary(vocabulary)["entries"]
    rows = []
    for entry in entries:
        if entry.get("entryKind") != "word":
            continue
        for example in entry.get("examples", []):
            if example.get("linguisticSource") != "tatoeba":
                continue
            source = example.get("sourceReference") or {}
            zh, en = source.get("chinese") or {}, source.get("english") or {}
            row = {
                "id": example["id"], "entry_id": entry["id"],
                "reference_headword": entry["simplified"], "reference_traditional": entry.get("traditional"),
                "reference_pinyin": entry["pinyinDisplay"], "reference_meanings": "; ".join(entry["meanings"]),
                "reference_pos": entry.get("partOfSpeech"), "hsk_level": entry.get("hskLevel"), "hsk_index": entry.get("hsk_index"),
                "sentence": example["simplified"], "sentence_pinyin": example.get("pinyinDisplay"), "translation": example["english"],
                "current_style": example.get("style"), "current_register": example.get("register"), "current_review_status": example.get("reviewStatus"),
                "chinese_source_id": zh.get("id"), "chinese_source_url": zh.get("url"), "chinese_author": zh.get("author"),
                "english_source_id": en.get("id"), "english_source_url": en.get("url"), "english_author": en.get("author"), "license": source.get("license"),
            }
            if not all(row[key] for key in ["id", "entry_id", "sentence", "translation", "chinese_source_id", "chinese_source_url", "english_source_id", "english_source_url", "license"]):
                raise ValueError(f"Incomplete Tatoeba binding: {example.get('id')}")
            row["binding_sha256"] = digest(canonical(row))
            rows.append(row)
    if len({row["id"] for row in rows}) != len(rows):
        raise ValueError("Duplicate example identity; do not merge word-context assignments")
    return rows


def flat_bytes(rows: list[dict], delimiter: str, bom: bool) -> bytes:
    stream = io.StringIO(newline="")
    writer = csv.DictWriter(stream, fieldnames=FIELDS, delimiter=delimiter, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return stream.getvalue().encode("utf-8-sig" if bom else "utf-8")


def generate() -> dict[Path, bytes]:
    original_rows = collect()
    review_raw = DECISIONS.read_bytes()
    review = json.loads(review_raw)
    decisions = review["decisions"]
    if set(decisions) != {row["id"] for row in original_rows}:
        raise ValueError("Review must cover every baseline example exactly; missing/stale IDs are not reviewed")
    rows = []
    for source_row in original_rows:
        decision = decisions[source_row["id"]]
        if decision["binding_sha256"] != source_row["binding_sha256"]:
            raise ValueError(f"Changed source/target binding: {source_row['id']}")
        if decision["text_assessment"] not in TEXT or decision["spoken_suitability"] not in SPOKEN:
            raise ValueError(f"Unknown review classification: {source_row['id']}")
        if decision["text_assessment"] != "no_obvious_text_issue" and not decision.get("findings", "").strip():
            raise ValueError(f"Flagged review needs an explanation: {source_row['id']}")
        row = dict(source_row)
        row.update(ai_review_stage="preliminary_ai_text_review", ai_text_assessment=decision["text_assessment"],
                   ai_spoken_suitability=decision["spoken_suitability"], ai_findings=decision.get("findings", ""),
                   ai_proposed_sentence=decision.get("proposed_sentence", ""), ai_proposed_translation=decision.get("proposed_translation", ""),
                   ai_pinyin_review_scope="not_fully_reviewed; see findings for any targeted concerns", spoken_origin_verified="false",
                   reviewer_status="", reviewer_spoken_suitability="", reviewer_notes="", reviewer_proposed_sentence="", reviewer_proposed_pinyin="", reviewer_proposed_translation="")
        rows.append(row)
    outputs = {OUTPUT / "review.csv": flat_bytes(rows, ",", True), OUTPUT / "review.tsv": flat_bytes(rows, "\t", False)}
    summary = {"schemaVersion": 1, "reviewDate": review["reviewDate"], "reviewer": review["reviewer"], "stage": "preliminary_ai_text_review",
               "rows": len(rows), "wordRecords": len({row["entry_id"] for row in rows}),
               "textAssessment": dict(Counter(row["ai_text_assessment"] for row in rows)),
               "spokenSuitability": dict(Counter(row["ai_spoken_suitability"] for row in rows)),
               "originalStyle": dict(Counter(row["current_style"] for row in rows)),
               "reviewDecisionsSha256": digest(review_raw),
               "scope": ["Chinese naturalness", "English alignment", "target headword/meaning fit", "conversational suitability"],
               "notCertified": ["native-speaker review", "full sentence pinyin", "actual recorded spoken origin", "audio", "owner approval"],
               "outputs": {path.name: {"sha256": digest(raw), "bytes": len(raw)} for path, raw in outputs.items()}}
    outputs[OUTPUT / "summary.json"] = (json.dumps(summary, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    return outputs


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    outputs = generate()
    if args.write:
        OUTPUT.mkdir(parents=True, exist_ok=True)
        for path, raw in outputs.items():
            path.write_bytes(raw)
        print("Exported source-bound preliminary review; runtime vocabulary unchanged")
    else:
        stale = [str(path.relative_to(ROOT)) for path, raw in outputs.items() if not path.exists() or path.read_bytes() != raw]
        if stale:
            raise SystemExit("Stale review outputs: " + ", ".join(stale))
        print("Verified every review row, exact source binding and generated flat file")


if __name__ == "__main__":
    main()
