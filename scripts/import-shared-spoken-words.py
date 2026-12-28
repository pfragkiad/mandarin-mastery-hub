"""Import dictionary-backed missing forms ranked within the owner's cutoff in both corpora.

Corpus tables select forms only. CC-CEDICT supplies exact readings/glosses/script
pairs; separate dictionary tuples retain separate identities and shared form ranks.
No HSK/POS/category, audio, example or sense-specific frequency is inferred.
"""
import argparse
import copy
import csv
from datetime import datetime, timezone
import gzip
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import subprocess
import uuid
import unicodedata

from vocabulary_store import read_vocabulary, write_vocabulary

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "importer/data/spoken-frequency/word-expansion"
PLAN = INPUT / "plan.json"
REPORT = ROOT / "reports/spoken-frequency/word-expansion.json"
QUEUE = ROOT / "reports/spoken-frequency/missing-words.csv"
CEDICT = ROOT / "importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz"
CEDICT_SHA = "dbb9d79208dec5149c73834c10ec7cb21cf3cd96d7f8b2a7b53d701a3bdcece8"
PATTERN = re.compile(r"^(\S+) (\S+) \[([^\]]+)\] /(.*)/$")
spec = importlib.util.spec_from_file_location("spoken_builder", ROOT / "scripts/build-spoken-frequency.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def inputs():
    manifest_raw, manifest, raw = builder.load_source_snapshot()
    contexts = len(list(csv.DictReader(io.StringIO(raw["chipola-texts.csv"].decode("utf-8-sig")))))
    subtlex, _, _ = builder.parse_subtlex(raw["subtlex-words.tsv"], "words")
    chipola, _, _ = builder.parse_chipola(raw["chipola-words.csv"], "words", contexts)
    dictionary_raw = CEDICT.read_bytes()
    if sha(dictionary_raw) != CEDICT_SHA:
        raise ValueError("Changed supplied CC-CEDICT snapshot")
    dictionary = {}
    for line in gzip.decompress(dictionary_raw).decode("utf-8").splitlines():
        match = PATTERN.fullmatch(line)
        if match:
            traditional, simplified, reading, gloss = match.groups()
            item = {"traditional": traditional, "simplified": simplified, "numberedPinyin": reading,
                    "meanings": gloss.split("/"), "sourceEntry": line}
            dictionary.setdefault(simplified, []).append(item)
    return sha(manifest_raw), {r["form"]: r for r in subtlex}, {r["form"]: r for r in chipola}, dictionary


def prepare(cutoff):
    if PLAN.exists():
        raise ValueError("Preserve the frozen expansion plan; create a separately versioned plan for another import")
    manifest_hash, subtlex, chipola, dictionary = inputs()
    data = read_vocabulary()
    existing = {form for e in data["entries"] if e.get("entryKind") == "word" for form in (e["simplified"], e.get("traditional")) if form}
    shared = subtlex.keys() & chipola.keys()
    missing = shared - existing
    priority = lambda form: (max(subtlex[form]["rank"], chipola[form]["rank"]), subtlex[form]["rank"] + chipola[form]["rank"], form)
    ordered = sorted(missing, key=priority)
    selected = [form for form in ordered if form in dictionary and subtlex[form]["rank"] <= cutoff and chipola[form]["rank"] <= cutoff]
    stream = io.StringIO(newline="")
    writer = csv.writer(stream, lineterminator="\n")
    writer.writerow(["headword", "subtlex_rank", "subtlex_count", "chipola_rank", "chipola_count", "dictionary_rows", "selected"])
    for form in ordered:
        writer.writerow([form, subtlex[form]["rank"], subtlex[form]["count"], chipola[form]["rank"], chipola[form]["count"], len(dictionary.get(form, [])), form in selected])
    queue_raw = stream.getvalue().encode("utf-8-sig")
    forms = [{"form": form, "subtlex": subtlex[form], "chipola": chipola[form], "dictionary": dictionary[form]} for form in selected]
    plan = {"schemaVersion": 1, "preparedAt": datetime.now(timezone.utc).isoformat(), "cutoffInBothSources": cutoff,
        "policy": "Owner selected Top 10000 in both sources; exact missing forms with supplied CC-CEDICT readings/glosses. Corpus ranks aggregate all uses, never individual senses/readings.",
        "dictionary": {"path": CEDICT.relative_to(ROOT).as_posix(), "sha256": CEDICT_SHA, "name": "CC-CEDICT (MDBG); Paul Denisowski and community contributors",
                       "url": "https://www.mdbg.net/chinese/dictionary?page=cc-cedict", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/"},
        "frequencyManifestSha256": manifest_hash, "queueSha256": sha(queue_raw),
        "baseline": {"sharedForms": len(shared), "missingForms": len(missing), "dictionaryBackedMissingForms": len(missing & dictionary.keys()),
                     "entryIds": [e["id"] for e in data["entries"]]}, "forms": forms}
    INPUT.mkdir(parents=True, exist_ok=True)
    PLAN.write_bytes(encoded(plan))
    QUEUE.write_bytes(queue_raw)
    return plan


def numbered_pinyin(reading):
    """Change only recorded tone-number notation; retain source syllable boundaries/case."""
    marks = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ", "m": "m̄ḿm̌m̀", "n": "n̄ńňǹ"}
    result = []
    for token in reading.split():
        if not re.fullmatch(r"[A-Za-z:]+[1-5]", token):
            raise ValueError("Unsupported recorded dictionary transcription: " + reading)
        syllable, tone = token[:-1].replace("u:", "ü").replace("U:", "Ü"), int(token[-1])
        lower = syllable.lower()
        if tone != 5:
            position = next((lower.index(v) for v in ("a", "e") if v in lower), None)
            if position is None:
                position = lower.index("o") if "ou" in lower else next((i for i in range(len(lower) - 1, -1, -1) if lower[i] in "iouü"), None)
            if position is None:
                # Syllabic nasals use a combining accent; no vowel is invented.
                position = next(i for i, ch in enumerate(lower) if ch in "mn") if lower in {"m", "n", "ng", "hm", "hng"} else None
                if position is None:
                    raise ValueError("Unsupported syllabic reading: " + token)
                accent = ["\u0304", "\u0301", "\u030c", "\u0300"][tone - 1]
                syllable = syllable[:position + 1] + accent + syllable[position + 1:]
            else:
                char = marks[lower[position]][tone - 1]
                if syllable[position].isupper():
                    char = char.upper()
                syllable = syllable[:position] + char + syllable[position + 1:]
        result.append(syllable)
    return unicodedata.normalize("NFC", " ".join(result))


def planned_entries(plan):
    result, tuples = [], set()
    for form in plan["forms"]:
        for item in form["dictionary"]:
            identity = (item["traditional"], item["simplified"], item["numberedPinyin"])
            if identity in tuples:
                raise ValueError("Ambiguous duplicate dictionary identity")
            tuples.add(identity)
            entry_id = str(uuid.uuid5(uuid.NAMESPACE_URL, "mandarin-mastery/shared-spoken-cedict/" + json.dumps(identity, ensure_ascii=False)))
            source_id = sha(json.dumps(identity, ensure_ascii=False).encode())
            source = {"sourceName": "CC-CEDICT", "sourceVersion": "snapshot-" + CEDICT_SHA[:16], "sourceId": source_id}
            result.append({"id": entry_id, **source, "simplified": item["simplified"], "traditional": item["traditional"],
                "pinyinDisplay": numbered_pinyin(item["numberedPinyin"]), "tokens": [], "meanings": item["meanings"],
                "entryKind": "word", "hskLevel": None, "hskVersion": None, "hsk_index": None, "hskSource": None,
                "categoryId": None, "categoryIds": [], "partOfSpeech": None, "partOfSpeechSource": None, "tags": [],
                "contentStatus": "draft", "audio": None, "examples": [], "createdAt": plan["preparedAt"], "updatedAt": plan["preparedAt"],
                "studyMetadata": {"source": source, "sourceSha256": CEDICT_SHA, "taxonomyVersion": "unclassified",
                    "primaryTopicId": "", "topicIds": [], "primaryPosId": "", "posIds": [], "posLabels": [], "posNote": None,
                    "verificationStatus": "exact_dictionary_source_import", "classificationStatus": "unclassified",
                    "meaningSource": {**plan["dictionary"], "source_entry": item["sourceEntry"], "source_numbered_pinyin": item["numberedPinyin"]}}})
    payload = [{"id": e["id"], "text": e["simplified"], "pinyin": e["pinyinDisplay"], "reviewed": False} for e in result]
    aligned = subprocess.run(["node", str(ROOT / "scripts/align-tatoeba-word-examples.mjs"), "--allow-unpaired"],
        input=json.dumps(payload, ensure_ascii=False).encode(), capture_output=True, cwd=ROOT, check=False)
    if aligned.returncode:
        raise ValueError(aligned.stderr.decode("utf-8"))
    tokens = json.loads(aligned.stdout)
    for entry in result:
        entry["tokens"] = tokens[entry["id"]]
    return result


def load_plan():
    plan = json.loads(PLAN.read_bytes())
    manifest_hash, subtlex, chipola, dictionary = inputs()
    if manifest_hash != plan["frequencyManifestSha256"] or plan["dictionary"]["sha256"] != CEDICT_SHA or sha(QUEUE.read_bytes()) != plan["queueSha256"]:
        raise ValueError("Changed pinned expansion inputs")
    for row in plan["forms"]:
        form = row["form"]
        if row["subtlex"] != subtlex[form] or row["chipola"] != chipola[form] or row["dictionary"] != dictionary[form]:
            raise ValueError("Changed source form or dictionary evidence")
        if max(row["subtlex"]["rank"], row["chipola"]["rank"]) > plan["cutoffInBothSources"]:
            raise ValueError("Selected form exceeds the agreed cutoff")
    if len({r["form"] for r in plan["forms"]}) != len(plan["forms"]):
        raise ValueError("Duplicate selected form")
    return plan


def apply(data, planned):
    # Exact reviewed English prefixes are a later enrichment, like examples/audio.
    # Compare their bound original meanings; arbitrary meaning edits still fail closed.
    from vocabulary_reference_glosses import load_review, original_meanings
    gloss_rows = {r['identity']['id']: r for r in load_review()['rows']}
    data = copy.deepcopy(data)
    existing = {e["id"]: e for e in data["entries"]}
    planned_ids = {e["id"] for e in planned}
    other_forms = {form for e in data["entries"] if e.get("entryKind") == "word" and e["id"] not in planned_ids
                   for form in (e["simplified"], e.get("traditional")) if form}
    for entry in planned:
        old = existing.get(entry["id"])
        if old:
            # Later sentence/audio enrichment must survive replay of this import.
            if any((original_meanings(old, gloss_rows) if k == 'meanings' else old.get(k)) != v
                   for k, v in entry.items() if k not in {"examples", "audio", "updatedAt"}):
                raise ValueError("Changed imported lexical record; refusing to overwrite: " + entry["id"])
        else:
            if entry["simplified"] in other_forms:
                raise ValueError("Selected form has acquired a different lexical record; reconcile before importing")
            data["entries"].append(copy.deepcopy(entry))
            existing[entry["id"]] = entry
    return data


def audit(plan, planned):
    imported_forms = {f for e in planned for f in (e['simplified'], e['traditional'])}
    with QUEUE.open(encoding='utf-8-sig') as stream:
        remaining = sum(row['headword'] not in imported_forms for row in csv.DictReader(stream))
    return {"schemaVersion": 1, "cutoffInBothSources": plan["cutoffInBothSources"], "selectedForms": len(plan["forms"]),
        "addedWordRecords": len(planned), "wordRecordIds": [e["id"] for e in planned],
        "unpairedTokenIds": [e["id"] for e in planned if not e["tokens"]],
        "dictionarySource": plan["dictionary"], "planSha256": sha(PLAN.read_bytes()), "frequencyManifestSha256": plan["frequencyManifestSha256"],
        "baselineMissingForms": plan["baseline"]["missingForms"], "remainingMissingForms": remaining,
        "scope": "New exact written forms. All CC-CEDICT script/reading tuples retained. Frequency ranks remain form-wide across senses/readings.",
        "unchanged": ["all existing lexical records/IDs/order/audio/examples", "HSK fields", "frontend code"], "newRecordings": 0, "newExamples": 0}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--prepare", action="store_true")
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    parser.add_argument("--cutoff", type=int, default=10000)
    args = parser.parse_args()
    if args.prepare:
        plan = prepare(args.cutoff)
        print(f"Prepared {len(plan['forms'])} exact missing forms ranked <= {args.cutoff} in both sources")
    else:
        plan = load_plan()
        planned = planned_entries(plan)
        current = read_vocabulary()
        updated = apply(current, planned)
        report_raw = encoded(audit(plan, planned))
        if args.write:
            write_vocabulary(updated)
            REPORT.write_bytes(report_raw)
        elif current != updated or not REPORT.exists() or REPORT.read_bytes() != report_raw:
            raise SystemExit("Stale lexical expansion or report")
        print(f"{'Imported' if args.write else 'Verified'} {len(planned)} sourced dictionary records for {len(plan['forms'])} shared ranked forms")
