#!/usr/bin/env python3
"""Generate the lazy-loaded browser idiom sidecar (public/data/idioms.json)
from the owner-supplied idiom handoff in importer/data/idioms/.

Usage:
  python3 scripts/import-idioms.py --write
  python3 scripts/import-idioms.py --check
"""
import argparse
import csv
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "importer" / "data" / "idioms"
TSV_PATH = SRC_DIR / "chengyu_all8519_english_review.tsv"
CUM_PATH = SRC_DIR / "chengyu_cumulative_all8519.json"
CLASSES_PATH = SRC_DIR / "chengyu_rank_classes.json"
TOPICS_PATH = SRC_DIR / "chengyu_all8519_topic_classification.json"
PRONUNCIATION_CORRECTIONS_PATH = SRC_DIR / "pronunciation-corrections.json"
EXCLUSIONS_PATH = SRC_DIR / "import-exclusions.json"
OUT_PATH = ROOT / "public" / "data" / "idioms.json"


def build_payload() -> dict:
    with CLASSES_PATH.open("r", encoding="utf-8") as f:
        raw_classes = json.load(f)

    rank_classes = []
    for band in raw_classes["rank_classes"]:
        r_from = int(band["rank_from"])
        r_to = int(band["rank_to"])
        label = f"Top {r_to}" if r_from == 1 else f"{r_from:,}–{r_to:,}"
        rank_classes.append({
            "id": f"{r_from}-{r_to}",
            "label": label,
            "from": r_from,
            "to": r_to,
            "bandCoveragePct": round(float(band["band_coverage_pct"]), 2),
            "cumulativePct": round(float(band["cumulative_frequency_pct"]), 2),
        })

    with CUM_PATH.open("r", encoding="utf-8") as f:
        cum_data = json.load(f)
    cum_by_rank = {int(e["frequency_rank"]): e for e in cum_data["entries"]}

    with TOPICS_PATH.open("r", encoding="utf-8") as f:
        topics_data = json.load(f)
    topic_label_by_id = {t["id"]: t["label"] for t in topics_data["taxonomy"]["topics"]}
    valid_subtopics = {s["id"] for s in topics_data["taxonomy"].get("subtopics", [])}
    topics_by_id: dict[str, tuple[str | None, list[str], list[str]]] = {}
    for te in topics_data["entries"]:
        primary_id = te.get("primaryTopicId")
        primary_label = topic_label_by_id.get(primary_id) if primary_id else None
        labels = [topic_label_by_id[tid] for tid in (te.get("topicIds") or []) if tid in topic_label_by_id]
        sub_ids: list[str] = []
        for sid in [te.get("primarySubtopicId"), *(te.get("subtopicIds") or [])]:
            if sid and sid in valid_subtopics and sid not in sub_ids:
                sub_ids.append(sid)
        topics_by_id[str(te["id"])] = (primary_label, labels, sub_ids)

    entries = []
    with TSV_PATH.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f, delimiter="\t")
        for row in reader:
            rank = int(row["frequency_rank"])
            cum = cum_by_rank.get(rank)
            primary_topic, all_topics, subtopics = topics_by_id.get(str(row["id"]), (None, [], []))
            entry: dict = {
                "id": f"idiom-{row['id']}",
                "rank": rank,
                "hanzi": row["simplified"].strip(),
                "pinyin": row["pinyin"].strip(),
                "meaning": row["meaning_en"].strip(),
            }
            trad = row.get("traditional", "").strip()
            if trad and trad != entry["hanzi"]:
                entry["traditional"] = trad
            if cum:
                entry["score"] = round(float(cum["frequency_score"]), 2)
                entry["docFreq"] = int(cum["document_frequency"])
                entry["cumPct"] = round(float(cum["cumulative_frequency_pct"]), 2)
            if primary_topic:
                entry["topic"] = primary_topic
            if len(all_topics) > 1:
                entry["topics"] = all_topics
            if subtopics:
                entry["subtopics"] = subtopics
            entries.append(entry)

    # Keep supplied readings immutable. Generated corrections bind both input
    # snapshots and exact source tuples, so changed imports require a fresh audit.
    pronunciation_review = json.loads(PRONUNCIATION_CORRECTIONS_PATH.read_text(encoding="utf-8"))
    required_inputs = {"importer/data/idioms/chengyu_all8519_english_review.tsv",
                       "importer/data/idioms/chengyu_pronunciation_provenance.jsonl",
                       "importer/data/idioms/secondary-pronunciation-decisions.json"}
    required_inputs.add("importer/data/idioms/round4-pronunciation-review.json")
    required_inputs.add("importer/data/idioms/import-exclusions.json")
    if not required_inputs <= pronunciation_review["inputSha256"].keys():
        raise ValueError("Incomplete idiom pronunciation input bindings")
    for key, expected in pronunciation_review["inputSha256"].items():
        path = (ROOT / key).resolve()
        if not path.is_relative_to(ROOT) or not key.startswith(("importer/data/idioms/", "importer/data/character-readings/", "reports/idiom-pronunciation-", "src/data/pinyin/")):
            raise ValueError(f"Unexpected idiom pronunciation input: {key}")
        if expected != hashlib.sha256(path.read_bytes()).hexdigest():
            raise ValueError(f"Stale idiom pronunciation input: {key}; regenerate pronunciation corrections")
    corrections = pronunciation_review["entries"]
    reviewed_round4 = json.loads((SRC_DIR / "round4-pronunciation-review.json").read_text(encoding="utf-8"))
    approved_headwords = {row["id"]: row for row in reviewed_round4["entries"]
                         if row["id"] in reviewed_round4["ownerApprovedHeadwordIds"]
                         and row.get("ownerApprovedHeadword") is True and row["decision"] == "correct_headword"}
    entries_by_id = {entry["id"]: entry for entry in entries}
    # Persistent exact-ID exclusions survive regeneration. Validate both the raw
    # removed tuple and retained canonical tuple; never deduplicate by word text.
    exclusions = json.loads(EXCLUSIONS_PATH.read_text(encoding="utf-8"))
    if (exclusions["source"] != "importer/data/idioms/chengyu_all8519_english_review.tsv"
            or exclusions["sourceSha256"] != hashlib.sha256(TSV_PATH.read_bytes()).hexdigest()):
        raise ValueError("Stale idiom exclusion source")
    excluded_ids = {row["id"] for row in exclusions["entries"]}
    if len(excluded_ids) != len(exclusions["entries"]):
        raise ValueError("Duplicate idiom import exclusion")
    for exclusion in exclusions["entries"]:
        entry = entries_by_id.get(exclusion["id"])
        canonical = entries_by_id.get(exclusion["canonicalId"])
        if (not entry or not canonical or canonical["id"] in excluded_ids
                or (entry["hanzi"], entry.get("traditional", ""), entry["pinyin"]) != (
                    exclusion["hanzi"], exclusion["traditional"], exclusion["suppliedPinyin"])
                or (canonical["hanzi"], canonical.get("traditional", ""), canonical["pinyin"]) != (
                    exclusion["canonicalHanzi"], exclusion["canonicalTraditional"], exclusion["canonicalPinyin"])):
            raise ValueError(f"Stale excluded or canonical idiom tuple: {exclusion['id']}")
    corrected_ids = set()
    for correction in corrections:
        entry_id = correction["id"]
        if entry_id in excluded_ids:
            raise ValueError(f"Excluded idiom cannot receive a runtime correction: {entry_id}")
        if entry_id in corrected_ids or entry_id not in entries_by_id:
            raise ValueError(f"Duplicate or missing pronunciation correction record: {entry_id}")
        entry = entries_by_id[entry_id]
        if (entry["hanzi"], entry.get("traditional"), entry["pinyin"]) != (
            correction["hanzi"], correction.get("traditional"), correction["suppliedPinyin"]
        ) or not correction["pinyin"].strip():
            raise ValueError(f"Stale or empty pronunciation correction: {entry_id}")
        if "correctedHanzi" in correction or "correctedTraditional" in correction:
            approved = approved_headwords.get(entry_id)
            fields = ("hanzi", "traditional", "suppliedPinyin", "correctedHanzi", "correctedTraditional", "pinyin")
            if (not approved or any(correction.get(field) != approved.get(field) for field in fields)
                    or correction.get("headwordReviewStatus") != "owner_approved_exact_tuple"):
                raise ValueError(f"Unapproved or stale paired headword correction: {entry_id}")
            entry["hanzi"] = correction["correctedHanzi"]
            entry["traditional"] = correction["correctedTraditional"]
        entry["pinyin"] = correction["pinyin"]
        corrected_ids.add(entry_id)

    entries = [entry for entry in entries if entry["id"] not in excluded_ids]
    seen_headwords = {}
    for entry in entries:
        if entry["hanzi"] in seen_headwords:
            raise ValueError(f"Duplicate idiom headword: {entry['id']} / {seen_headwords[entry['hanzi']]}; review exact import exclusions")
        seen_headwords[entry["hanzi"]] = entry["id"]
    entries.sort(key=lambda e: e["rank"])
    return {
        "schemaVersion": 1,
        "source": "THUOCL chengyu frequency list; unreviewed English glosses from CC-CEDICT, Wiktionary, PETCI, and assistant drafts.",
        "total": len(entries),
        "rankClasses": rank_classes,
        "entries": entries,
    }


def serialize(payload: dict) -> str:
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--write", action="store_true")
    group.add_argument("--check", action="store_true")
    args = parser.parse_args()

    payload = build_payload()
    rendered = serialize(payload)

    if args.write:
        OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        OUT_PATH.write_text(rendered, encoding="utf-8")
        print(f"Wrote {OUT_PATH.relative_to(ROOT)} ({payload['total']} idioms, {len(rendered.encode('utf-8')) / 1024:.1f} KB)")
        return 0

    if not OUT_PATH.exists():
        print(f"Missing {OUT_PATH.relative_to(ROOT)}; run with --write", file=sys.stderr)
        return 1
    existing = OUT_PATH.read_text(encoding="utf-8")
    if existing != rendered:
        print(f"Out of date: {OUT_PATH.relative_to(ROOT)}; run with --write", file=sys.stderr)
        return 1
    print(f"OK: {OUT_PATH.relative_to(ROOT)} ({payload['total']} idioms)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
