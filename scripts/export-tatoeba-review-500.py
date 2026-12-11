"""Freeze/export 500 new exact-source word examples for user review, without publishing.

Newly imported shared-corpus vocabulary has priority. Source pairs and target
contexts are checksum-bound; earlier published/held sources and duplicate text
are excluded. Screening is not final linguistic approval or pinyin review.
"""
import argparse
from collections import Counter
import csv
import hashlib
import importlib.util
import io
import json
from pathlib import Path

from vocabulary_store import read_vocabulary

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "importer/data/tatoeba/word-review"
SELECTION = INPUT / "review-500-selection.json"
OUTPUT = ROOT / "reports/tatoeba-word-review/review-500"
EXPANSION = ROOT / "reports/spoken-frequency/word-expansion.json"
spec = importlib.util.spec_from_file_location("review_base", ROOT / "scripts/export-tatoeba-word-review.py")
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def load_pools():
    pools, hashes, source_hashes = [], {}, {}
    for batch_id in ("004", "003"):
        candidate_path, screening_path = INPUT / f"batch-{batch_id}-candidates.json", INPUT / f"batch-{batch_id}-screening.json"
        raw, review_raw = candidate_path.read_bytes(), screening_path.read_bytes()
        candidates, screening = json.loads(raw), json.loads(review_raw)
        if sha(raw) != screening["candidateFileSha256"]:
            raise ValueError("Changed candidate pool checksum")
        for path, content in ((candidate_path, raw), (screening_path, review_raw)):
            hashes[path.relative_to(ROOT).as_posix()] = sha(content)
        for path, digest in candidates["selectionInputsSha256"].items():
            if path in source_hashes and source_hashes[path] != digest:
                raise ValueError("Inconsistent source snapshot")
            source_hashes[path] = digest
        for candidate in candidates["candidates"]:
            decision = screening["decisions"].get(candidate["id"])
            if not decision:
                continue  # Unscreened rows are not selected.
            if sha(base.canonical(candidate)) != decision["binding_sha256"]:
                raise ValueError("Changed screened source/target binding")
            if decision["include"]:
                pools.append({"batch": batch_id, "candidate": candidate, "screening": decision})
    source_rows = {}
    for name, digest in source_hashes.items():
        path = (ROOT / name).resolve()
        if not path.is_relative_to(ROOT / "importer/data/tatoeba/selected"):
            raise ValueError("Unexpected source evidence path")
        raw = path.read_bytes()
        if sha(raw) != digest:
            raise ValueError("Changed preserved source bytes")
        source_rows.update((r["id"], r) for r in (json.loads(line) for line in raw.splitlines()))
    for row in pools:
        c = row["candidate"]
        if source_rows.get(c["chinese"]["id"]) != c["chinese"] or c["english"] not in c["chinese"]["englishTranslations"]:
            raise ValueError("Not an exact recorded Chinese/direct-English source pair")
    hashes[EXPANSION.relative_to(ROOT).as_posix()] = sha(EXPANSION.read_bytes())
    return pools, hashes


def prepare():
    if SELECTION.exists():
        raise ValueError("Selection is already frozen; preserve it for review")
    pools, hashes = load_pools()
    new_ids = set(json.loads(EXPANSION.read_bytes())["wordRecordIds"])
    pools.sort(key=lambda row: row["candidate"]["entry_id"] not in new_ids)
    data = read_vocabulary()
    existing_text = {x["simplified"] for e in data["entries"] for x in e["examples"]}
    old_review = ROOT / "reports/tatoeba-word-review/reviews/v2-secondary-review/review.tsv"
    previous_source_ids = {int(r["chinese_source_id"]) for r in csv.DictReader(old_review.open(encoding="utf-8"), delimiter="\t")}
    previous_source_ids.update(c["chinese"]["id"] for c in json.loads((INPUT / "batch-002-candidates.json").read_bytes())["candidates"])
    selected, text, words, sources = [], set(), set(), set()
    excluded = Counter()
    for row in pools:
        c = row["candidate"]
        if c["chinese"]["id"] in previous_source_ids:
            excluded["previous_published_or_held_source"] += 1
        elif c["chinese"]["text"] in existing_text:
            excluded["already_in_runtime_elsewhere"] += 1
        elif c["chinese"]["text"] in text or c["chinese"]["id"] in sources:
            excluded["duplicate_source_text"] += 1
        elif c["entry_id"] in words:
            excluded["one_example_per_word_record"] += 1
        else:
            selected.append({"id": c["id"], "entry_id": c["entry_id"], "batch": row["batch"], "binding_sha256": row["screening"]["binding_sha256"]})
            text.add(c["chinese"]["text"])
            sources.add(c["chinese"]["id"])
            words.add(c["entry_id"])
            if len(selected) == 500:
                break
    if len(selected) != 500:
        raise ValueError(f"Only {len(selected)} distinct new screened candidates; prepare more sources")
    plan = {"schemaVersion": 1, "date": "2026-12-11", "status": "pending_user_review_not_published", "rows": 500,
        "newSharedCorpusWordRecords": sum(r["entry_id"] in new_ids for r in selected),
        "selectionPolicy": "New shared-SUBTLEX/Chipola word records first; one candidate per word record; distinct source Chinese; no existing runtime sentence or previous 851/100-row source; exact source text/translation.",
        "inputsSha256": hashes, "exclusionsDuringSelection": dict(excluded), "selected": selected}
    SELECTION.write_bytes(encoded(plan))
    return plan


def generate():
    plan = json.loads(SELECTION.read_bytes())
    pools, hashes = load_pools()
    if hashes != plan["inputsSha256"]:
        raise ValueError("Changed frozen selection inputs")
    index = {(r["batch"], r["candidate"]["id"]): r for r in pools}
    entries = {e["id"]: e for e in read_vocabulary()["entries"]}
    rows = []
    for selection in plan["selected"]:
        source = index[(selection["batch"], selection["id"])]
        c, screening = source["candidate"], source["screening"]
        if selection["binding_sha256"] != screening["binding_sha256"] or selection["entry_id"] != c["entry_id"]:
            raise ValueError("Changed selection binding")
        if any(entries[c["entry_id"]].get(k) != v for k, v in c["target"].items()):
            raise ValueError("Changed current target context")
        t = c["target"]
        row = dict.fromkeys(base.FIELDS, "")
        row.update(id=c["id"], entry_id=c["entry_id"], reference_headword=t["simplified"], reference_traditional=t["traditional"],
            reference_pinyin=t["pinyinDisplay"], reference_meanings="; ".join(t["meanings"]), reference_pos=t["partOfSpeech"],
            hsk_level=t["hskLevel"], hsk_index=t["hsk_index"], sentence=c["chinese"]["text"], translation=c["english"]["text"],
            sentence_pinyin=" | ".join(x["text"] for x in c["chinese"]["transcriptions"] if x["script"] == "Latn"),
            current_review_status="pending_user_review_not_published", chinese_source_id=c["chinese"]["id"], chinese_source_url=c["chinese"]["url"],
            chinese_author=c["chinese"]["contributor"], english_source_id=c["english"]["id"], english_source_url=c["english"]["url"],
            english_author=c["english"]["contributor"], license=c["chinese"]["license"], binding_sha256=screening["binding_sha256"],
            ai_review_stage="preliminary_candidate_screening", ai_text_assessment="needs_review", ai_findings=screening["notes"],
            ai_pinyin_review_scope="not_fully_reviewed; original numbered source transcription preserved", spoken_origin_verified="false")
        rows.append(row)
    if len(rows) != 500 or len({r["id"] for r in rows}) != 500 or len({r["entry_id"] for r in rows}) != 500 or len({r["sentence"] for r in rows}) != 500:
        raise ValueError("Handoff must contain 500 distinct examples, word records and Chinese texts")
    outputs = {OUTPUT / "review.csv": base.flat_bytes(rows, ",", True), OUTPUT / "review.tsv": base.flat_bytes(rows, "\t", False)}
    for i in range(5):
        outputs[OUTPUT / "parts" / f"review-{i + 1:02}.tsv"] = base.flat_bytes(rows[i * 100:(i + 1) * 100], "\t", False)
    summary = {k: v for k, v in plan.items() if k != "selected"}
    summary.update(selectionSha256=sha(SELECTION.read_bytes()), reviewerStatus="All 500 pending; blank reviewer columns; not imported", source="Tatoeba contributors, CC BY 2.0 FR",
        pinyin="Original exported transcription only; final contextual review outstanding", spokenOriginVerified=False,
        outputs={p.relative_to(OUTPUT).as_posix(): {"sha256": sha(raw), "bytes": len(raw)} for p, raw in outputs.items()})
    outputs[OUTPUT / "summary.json"] = encoded(summary)
    return outputs, summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--prepare", action="store_true")
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.prepare:
        plan = prepare()
        print(f"Froze 500 new examples; {plan['newSharedCorpusWordRecords']} target newly imported shared-corpus words")
    else:
        outputs, summary = generate()
        if args.write:
            for path, raw in outputs.items():
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(raw)
        elif any(not p.exists() or p.read_bytes() != raw for p, raw in outputs.items()):
            raise SystemExit("Stale 500-example handoff")
        print(f"{'Exported' if args.write else 'Verified'} frozen 500-example source/review handoff; runtime unchanged")
