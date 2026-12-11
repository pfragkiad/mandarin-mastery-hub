"""Publish unchanged Pass Tatoeba word examples and hold unresolved assignments.

Applies the owner's Pass-only selection of the existing 851-row AI review and
the next bounded AI-reviewed batch. Exact source Chinese/English and lexical
identities survive; no proposals, new vocabulary records or recordings are added.
"""
import argparse
import copy
import csv
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
from collections import Counter

from vocabulary_store import read_vocabulary, write_vocabulary

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "importer/data/tatoeba/word-review"
REPORT = ROOT / "reports/tatoeba-word-review"
BASELINE = INPUT / "baseline-vocabulary.json"
REVIEW = REPORT / "reviews/v2-secondary-review/review.tsv"
BATCH = INPUT / "batch-002-candidates.json"
DECISIONS = INPUT / "batch-002-review.json"
AUDIT = REPORT / "import.json"
spec = importlib.util.spec_from_file_location("word_review_export", ROOT / "scripts/export-tatoeba-word-review.py")
exporter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(exporter)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def encoded(data):
    return (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def source_ref(row):
    return {"id": row["id"], "author": row["contributor"], "url": row["url"]}


def load_inputs():
    """Reject changed review/source bindings before any vocabulary mutation."""
    original_rows = exporter.collect()  # Validates the frozen vocabulary checksum.
    base_rows = {r["id"]: r for r in csv.DictReader(io.StringIO(exporter.generate()[REPORT / "review.tsv"].decode()), delimiter="\t")}
    chain = json.loads((REPORT / "reviews/chain.json").read_bytes())
    version = next(v for v in chain["versions"] if v["version"] == "v2-secondary-review")
    raw = REVIEW.read_bytes()
    if sha(raw) != version["outputs"]["review.tsv"]["sha256"]:
        raise ValueError("Changed v2 review checksum")
    rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8")), delimiter="\t"))
    if len(rows) != len(original_rows) or {r["id"] for r in rows} != set(base_rows):
        raise ValueError("Missing or duplicate historical review IDs")
    for row in rows:
        if any(row[k] != base_rows[row["id"]][k] for k in row if not k.startswith("reviewer_")):
            raise ValueError("Changed historical source/target binding")
        if row["reviewer_status"] not in {"Pass", "Minor_Review", "Needs_Fix", "Uncertain"}:
            raise ValueError("Unknown historical review status")
        if row["reviewer_status"] == "Pass" and any(row["reviewer_proposed_" + k] for k in ("sentence", "pinyin", "translation")):
            raise ValueError("Pass row unexpectedly proposes changes")
    candidates_raw, decisions_raw = BATCH.read_bytes(), DECISIONS.read_bytes()
    batch, review = json.loads(candidates_raw), json.loads(decisions_raw)
    if sha(candidates_raw) != review["candidateFileSha256"]:
        raise ValueError("Changed candidate batch checksum")
    source_manifest = ROOT / "importer/data/tatoeba/manifest.json"
    if sha(source_manifest.read_bytes()) != batch["sourceManifestSha256"]:
        raise ValueError("Changed Tatoeba source manifest")
    source_rows = {}
    for name, expected in batch["selectionInputsSha256"].items():
        path = (ROOT / name).resolve()
        if not path.is_relative_to(ROOT / "importer/data/tatoeba/selected"):
            raise ValueError("Source outside selected corpus directory")
        source_raw = path.read_bytes()
        if sha(source_raw) != expected:
            raise ValueError("Changed selected source bytes")
        source_rows.update((r["id"], r) for r in (json.loads(line) for line in source_raw.splitlines()))
    candidates, decisions = batch["candidates"], review["decisions"]
    if len(candidates) != len({c["id"] for c in candidates}) or {c["id"] for c in candidates} != set(decisions):
        raise ValueError("Missing or duplicate batch decisions")
    used_sources = {int(r["chinese_source_id"]) for r in rows}
    for candidate in candidates:
        item = decisions[candidate["id"]]
        if sha(exporter.canonical(candidate)) != item["binding_sha256"]:
            raise ValueError("Changed candidate target/source binding")
        zh, en = candidate["chinese"], candidate["english"]
        if source_rows.get(zh["id"]) != zh or en not in zh["englishTranslations"]:
            raise ValueError("Candidate is not the exact recorded direct source pair")
        if zh["id"] in used_sources:
            raise ValueError("Batch repeats a historical or selected source sentence")
        used_sources.add(zh["id"])
        if item["status"] not in {"Pass", "Minor_Review", "Needs_Fix", "Uncertain"} or not item["findings"].strip():
            raise ValueError("Invalid batch assessment")
        if item["spoken_suitability"] not in exporter.SPOKEN:
            raise ValueError("Unknown spoken suitability")
        if item["status"] == "Pass" and (not item["pinyin"].strip() or candidate["target"]["simplified"] not in zh["text"]):
            raise ValueError("Pass lacks supplied pinyin or exact target occurrence")
    return json.loads(BASELINE.read_bytes())["entries"], rows, batch, review


def make_new_examples(batch, review):
    selected = [c for c in batch["candidates"] if review["decisions"][c["id"]]["status"] == "Pass"]
    payload = [{"id": c["id"], "text": c["chinese"]["text"], "pinyin": review["decisions"][c["id"]]["pinyin"]} for c in selected]
    result = subprocess.run(["node", str(ROOT / "scripts/align-tatoeba-word-examples.mjs")],
                            input=exporter.canonical(payload), capture_output=True, cwd=ROOT, check=False)
    if result.returncode:
        raise ValueError("Reviewed pinyin alignment failed: " + result.stderr.decode("utf-8"))
    tokens = json.loads(result.stdout)
    result = {}
    for c in selected:
        d = review["decisions"][c["id"]]
        spoken = d["spoken_suitability"] in {"everyday_conversation", "context_dependent"}
        result[c["id"]] = {"id": c["id"], "simplified": c["chinese"]["text"], "pinyinDisplay": d["pinyin"],
            "tokens": tokens[c["id"]], "english": c["english"]["text"], "notes": "Tatoeba contributors (CC BY 2.0 FR).", "audio": None,
            "source": {"sourceName": "Tatoeba", "sourceVersion": "2026-11-21", "sourceId": str(c["chinese"]["id"])},
            "style": "conversational" if spoken else "written", "register": "neutral_spoken" if spoken else "plain_written",
            "reviewStatus": "ai_review_pass", "provenance": "selected_corpus_example", "linguisticSource": "tatoeba",
            "sourceReference": {"chinese": source_ref(c["chinese"]), "english": source_ref(c["english"]),
                "license": "CC BY 2.0 FR", "license_url": "https://creativecommons.org/licenses/by/2.0/fr/",
                "snapshot_manifest": "importer/data/tatoeba/manifest.json",
                "source_pinyin": [t for t in c["chinese"]["transcriptions"] if t["script"] == "Latn"],
                "review": {"kind": "ai", "status": "Pass", "batch": "002", "reviewer": review["reviewer"],
                    "evidence": DECISIONS.relative_to(ROOT).as_posix(), "evidenceSha256": sha(DECISIONS.read_bytes()),
                    "bindingSha256": d["binding_sha256"], "spokenSuitability": d["spoken_suitability"], "spokenOriginVerified": False,
                    "pinyin": "AI-checked contextual transcription; original source pinyin retained separately"}}}
    return result


def apply_selection(data, baseline, reviewed, batch, review, new_examples):
    """Idempotent example-only overlay; unrelated words/examples/audio stay exact."""
    data = copy.deepcopy(data)
    entries = {e["id"]: e for e in data["entries"]}
    by_id = {r["id"]: r for r in reviewed}
    for original in baseline:
        entry = entries[original["id"]]
        for key in original:
            if key != "examples" and entry.get(key) != original[key]:
                raise ValueError(f"Changed historical target context: {entry['id']}/{key}")
        managed = {x["id"] for x in original["examples"] if x.get("linguisticSource") == "tatoeba"}
        current = {x["id"]: x for x in entry["examples"]}
        accepted = {}
        for example in original["examples"]:
            if example["id"] not in managed:
                continue
            row = by_id[example["id"]]
            if row["reviewer_status"] != "Pass":
                if example["id"] in current and current[example["id"]] != example:
                    raise ValueError("Held example changed since review; preserve changes before removing")
                continue
            item = copy.deepcopy(example)
            item["reviewStatus"] = "ai_review_pass"
            item["notes"] = "Tatoeba contributors (CC BY 2.0 FR)."
            item["sourceReference"]["review"] = {"kind": "ai", "status": "Pass", "version": "v2-secondary-review",
                "evidence": REVIEW.relative_to(ROOT).as_posix(), "evidenceSha256": sha(REVIEW.read_bytes()),
                "bindingSha256": row["binding_sha256"], "spokenSuitability": row["reviewer_spoken_suitability"],
                "spokenOriginVerified": False}
            if example["id"] not in current or current[example["id"]] not in (example, item):
                raise ValueError("Accepted example missing or changed since review")
            accepted[example["id"]] = item
        entry["examples"] = [accepted[x["id"]] if x["id"] in managed else x for x in entry["examples"]
                             if x["id"] not in managed or x["id"] in accepted]
    for candidate in batch["candidates"]:
        entry = entries[candidate["entry_id"]]
        if any(entry.get(k) != v for k, v in candidate["target"].items()):
            raise ValueError("Changed new target context")
        identity = candidate["id"]
        if identity not in new_examples:
            continue
        existing = next((x for x in entry["examples"] if x["id"] == identity), None)
        if existing and existing != new_examples[identity]:
            raise ValueError("Changed new example; will not overwrite")
        if not existing:
            if any(x["simplified"] == new_examples[identity]["simplified"] for x in entry["examples"]):
                raise ValueError("New example duplicates existing Chinese")
            entry["examples"].append(copy.deepcopy(new_examples[identity]))
    return data


def batch_outputs(batch, review):
    rows = []
    for c in batch["candidates"]:
        d, t = review["decisions"][c["id"]], c["target"]
        row = dict.fromkeys(exporter.FIELDS, "")
        row.update(id=c["id"], entry_id=c["entry_id"], reference_headword=t["simplified"], reference_traditional=t["traditional"],
            reference_pinyin=t["pinyinDisplay"], reference_meanings="; ".join(t["meanings"]), reference_pos=t["partOfSpeech"],
            hsk_level=t["hskLevel"], hsk_index=t["hsk_index"], sentence=c["chinese"]["text"], translation=c["english"]["text"],
            sentence_pinyin=" | ".join(x["text"] for x in c["chinese"]["transcriptions"] if x["script"] == "Latn"),
            current_review_status="source_candidate", chinese_source_id=c["chinese"]["id"], chinese_source_url=c["chinese"]["url"],
            chinese_author=c["chinese"]["contributor"], english_source_id=c["english"]["id"], english_source_url=c["english"]["url"],
            english_author=c["english"]["contributor"], license="CC BY 2.0 FR", binding_sha256=d["binding_sha256"],
            ai_review_stage="ai_text_and_target_review", ai_text_assessment={"Pass": "no_obvious_text_issue", "Minor_Review": "needs_review", "Needs_Fix": "needs_correction", "Uncertain": "needs_review"}[d["status"]],
            ai_spoken_suitability=d["spoken_suitability"], ai_findings=d["findings"],
            ai_pinyin_review_scope="contextual_pinyin_checked" if d["status"] == "Pass" else "not_fully_reviewed",
            spoken_origin_verified="false", reviewer_status=d["status"], reviewer_spoken_suitability=d["spoken_suitability"],
            reviewer_notes=d["findings"], reviewer_proposed_pinyin=d["pinyin"])
        rows.append(row)
    folder = REPORT / "batch-002"
    outputs = {folder / "review.csv": exporter.flat_bytes(rows, ",", True), folder / "review.tsv": exporter.flat_bytes(rows, "\t", False)}
    summary = {"schemaVersion": 1, "batch": "002", "date": review["date"], "reviewer": review["reviewer"], "method": review["method"],
        "rows": len(rows), "wordRecords": len({r["entry_id"] for r in rows}),
        "status": dict(Counter(r["reviewer_status"] for r in rows)),
        "spokenSuitability": dict(Counter(r["reviewer_spoken_suitability"] for r in rows)),
        "inputsSha256": {p.name: sha(p.read_bytes()) for p in (BATCH, DECISIONS)},
        "outputs": {p.name: {"sha256": sha(raw), "bytes": len(raw)} for p, raw in outputs.items()}}
    outputs[folder / "summary.json"] = encoded(summary)
    return outputs


def generate(data):
    baseline, reviewed, batch, review = load_inputs()
    new_examples = make_new_examples(batch, review)
    updated = apply_selection(data, baseline, reviewed, batch, review, new_examples)
    words = [e for e in updated["entries"] if e.get("entryKind") == "word"]
    accepted = [r["id"] for r in reviewed if r["reviewer_status"] == "Pass"]
    held = [{"id": r["id"], "entry_id": r["entry_id"], "status": r["reviewer_status"]} for r in reviewed if r["reviewer_status"] != "Pass"]
    audit = {"schemaVersion": 1, "date": "2026-12-11", "policy": "Owner-selected Pass-only AI review; exact source text/translation; no independent external certification",
        "historical": {"reviewed": len(reviewed), "accepted": len(accepted), "acceptedIds": accepted, "held": len(held), "heldRows": held},
        "batch002": {"reviewed": len(batch["candidates"]), "accepted": len(new_examples), "acceptedIds": list(new_examples),
                     "held": len(batch["candidates"]) - len(new_examples)},
        "runtimeTatoebaExamples": sum(x.get("linguisticSource") == "tatoeba" for e in words for x in e["examples"]),
        "wordRecords": len(words), "wordsWithoutExamples": [{"id": e["id"], "headword": e["simplified"]} for e in words if not e["examples"]],
        "inputsSha256": {p.relative_to(ROOT).as_posix(): sha(p.read_bytes()) for p in (BASELINE, REVIEW, BATCH, DECISIONS)},
        "preserved": ["word IDs/order/count", "headwords/readings/meanings/HSK", "word audio", "all other examples", "source Chinese/English", "frozen review history"],
        "newRecordings": 0, "frontendChanges": False}
    outputs = {AUDIT: encoded(audit), **batch_outputs(batch, review)}
    return updated, outputs, audit


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    current = read_vocabulary()
    updated, outputs, audit = generate(current)
    if args.write:
        write_vocabulary(updated)
        for path, raw in outputs.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
    else:
        if current != updated:
            raise SystemExit("Runtime examples differ from the Pass-only selection")
        if any(not p.exists() or p.read_bytes() != raw for p, raw in outputs.items()):
            raise SystemExit("Stale import report or batch handoff")
    print(f"{'Imported' if args.write else 'Verified'} {len(audit['historical']['acceptedIds'])} historical + {audit['batch002']['accepted']} new Pass examples; {len(audit['wordsWithoutExamples'])} words remain without examples")
