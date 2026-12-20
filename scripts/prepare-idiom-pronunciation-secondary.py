#!/usr/bin/env python3
"""Freeze additional whole-headword dictionary evidence for the 2,461-case review.

Original dictionaries remain local, checksum-bound source archives; compact
subsets keep every selected dictionary record intact for offline verification.
"""
import csv
from functools import lru_cache
import gzip
import hashlib
import importlib.util
import json
import lzma
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / "importer/data/idioms"
SOURCES = BASE / "sources"
REVIEW = ROOT / "reports/idiom-pronunciation-review.tsv"
MANIFEST = SOURCES / "secondary-dictionaries.json"
EVIDENCE = BASE / "secondary-dictionary-evidence.json"
PINNED = [
    ("moe_revised", "moe-revised-a6dc997.json.xz", "https://raw.githubusercontent.com/g0v/moedict-data/a6dc997417507eb510fc29822bc514de2c92728c/dict-revised.json.xz"),
    ("moe_idioms", "moe-idioms-eb82bd5.json.gz", "https://raw.githubusercontent.com/kemdict/kemdict-data-ministry-of-education/eb82bd5c8666d30966eb62ef23fba3b39c3e03c5/dict_idioms.json"),
    ("moe_concised", "moe-concised-eb82bd5.json.gz", "https://raw.githubusercontent.com/kemdict/kemdict-data-ministry-of-education/eb82bd5c8666d30966eb62ef23fba3b39c3e03c5/dict_concised.json"),
    ("cross_strait", "cross-strait-dictionary.json.gz", "https://raw.githubusercontent.com/g0v/moedict-data-csld/a1e91196f84cd2f3456570906191615f477278c8/dict-csld.json"),
]


def sha(data):
    return hashlib.sha256(data).hexdigest()


@lru_cache(maxsize=262144)
def punctuation_key(text):
    # This is solely a lookup candidate key. Chinese letters never normalize or
    # substitute: the original source title and exact matched app form are kept.
    return "".join(c for c in text if not c.isspace() and not unicodedata.category(c).startswith("P"))


@lru_cache(maxsize=262144)
def clauses(text):
    return tuple(part.strip() for part in re.split(r"[,，;；。]", text))


def main():
    with REVIEW.open(encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream, delimiter="\t"))
    heads = {head for row in rows for head in (row["simplified"], row["traditional"]) if head}
    candidate_heads = {punctuation_key(head) for head in heads}
    dictionaries = []
    matched = []
    for source, filename, url in PINNED:
        path = SOURCES / filename
        if not path.exists():
            path = SOURCES / (filename + ".local")
        original = path.read_bytes()
        raw = lzma.decompress(original) if ".xz" in filename else gzip.decompress(original)
        text = raw.decode("utf-8")
        # Preserve the selected original JSON object text, including its source
        # spelling, readings, qualifiers and complete definitions, without edits.
        decoder = json.JSONDecoder()
        position = 1
        selected = []
        source_count = 0
        while position < len(text):
            while position < len(text) and text[position] in " \t\r\n,":
                position += 1
            if position == len(text) or text[position] == "]":
                break
            record, end = decoder.raw_decode(text, position)
            recorded_forms = {record["title"]} | {h["alt"] for h in record.get("heteronyms", []) if h.get("alt")}
            if (any(punctuation_key(form) in candidate_heads for form in recorded_forms)
                    or any(clause in heads for clause in clauses(record["title"]))):
                original_record = text[position:end]
                selected.append(original_record)
                matched.append({"source": source, "index": len(selected) - 1,
                                "sourceIndex": source_count, "recordSha256": sha(original_record.encode("utf-8"))})
            source_count += 1
            position = end
        subset = ("[\n" + ",\n".join(selected) + "\n]\n").encode("utf-8")
        subset_path = SOURCES / (source.replace("_", "-") + "-secondary-matched.json.gz")
        stored = gzip.compress(subset, mtime=0)
        subset_path.write_bytes(stored)
        dictionaries.append({"id": source, "url": url, "originalFile": path.name,
                             "originalSha256": sha(original), "rawSha256": sha(raw),
                             "sourceRecords": source_count, "matchedRecords": len(selected),
                             "file": subset_path.name, "sha256": sha(stored),
                             "license": "CC BY-NC-ND 4.0" if source == "cross_strait" else "CC BY-ND 3.0 TW",
                             "region": "Cross-Strait Mandarin" if source == "cross_strait" else "Taiwan Mandarin"})
        print(source, "matched records:", len(selected), "subset bytes:", len(stored))
    manifest = {"schemaVersion": 1, "scope": str(REVIEW.relative_to(ROOT)).replace("\\", "/"),
                "scopeSha256": sha(REVIEW.read_bytes()), "dictionaries": dictionaries,
                "selectedRecords": matched,
                "policy": "Original record text retained verbatim; exact characters and script forms only. Punctuation-only lookup candidates retain their source title and require explicit binding. MOE dictionaries share editorial origin and do not count as independent cross-references."}
    MANIFEST.write_bytes((json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
    records_by_source = {item["id"]: json.loads(gzip.decompress((SOURCES / item["file"]).read_bytes())) for item in dictionaries}
    evidence = []
    for row in rows:
        forms = {row["simplified"], row["traditional"]} - {""}
        references = []
        for source, records in records_by_source.items():
            for index, record in enumerate(records):
                for form in sorted(forms):
                    title = record["title"]
                    if (punctuation_key(title) != punctuation_key(form)
                            and not any(h.get("alt") == form for h in record.get("heteronyms", []))
                            and form not in clauses(title)):
                        continue
                    for heteronym in record.get("heteronyms", [record]):
                        exact_title = punctuation_key(title) == punctuation_key(form)
                        recorded_alt = heteronym.get("alt") == form
                        raw_pinyin = heteronym.get("pinyin", "")
                        # The unmodified field stays available. A following 變
                        # form is phonetic sandhi, never the lexical candidate.
                        lexical = re.split(r"[（(]變[）)]", raw_pinyin)[0].strip()
                        if exact_title or recorded_alt:
                            references.append({"source": source, "index": index, "word": title,
                                               "matchedForm": form, "match": "exact" if title == form else "recorded_script_form" if recorded_alt else "punctuation_only",
                                               "rawPinyin": raw_pinyin, "pinyin": lexical})
                        else:
                            word_clauses = clauses(title)
                            # Extract only an entire recorded clause at explicit
                            # Chinese/pinyin punctuation boundaries. No arbitrary
                            # substring pronunciation or character decomposition.
                            for region_reading in lexical.split("<br>"):
                                region = "Mainland Mandarin" if region_reading.startswith("陸⃝") else "Taiwan Mandarin"
                                pinyin_clauses = clauses(region_reading.removeprefix("陸⃝"))
                                if len(word_clauses) <= 1 or len(word_clauses) != len(pinyin_clauses):
                                    continue
                                for clause_index, (word_clause, pinyin_clause) in enumerate(zip(word_clauses, pinyin_clauses)):
                                    if word_clause == form:
                                        references.append({"source": source, "index": index, "word": word_clause,
                                                           "sourceWord": title, "matchedForm": form, "match": "recorded_clause",
                                                           "clauseIndex": clause_index, "rawPinyin": raw_pinyin,
                                                           "pinyin": pinyin_clause, "region": region})
        evidence.append({"id": row["id"], "hanzi": row["simplified"],
                         "traditional": row["traditional"], "suppliedPinyin": row["supplied_pinyin"],
                         "assessment": row["assessment"], "recommendedPinyin": row["recommended_pinyin"],
                         "references": references})
    # The first handoff matched literal headwords only. Recover punctuation-only
    # CEDICT/Xinhua entries while preserving their exact source spelling and IDs.
    spec = importlib.util.spec_from_file_location("chengyu", ROOT / "scripts/populate-chengyu-english.py")
    chengyu = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(chengyu)
    cedict_path = ROOT / "importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz"
    extra = []
    for line_number, line in enumerate(gzip.decompress(cedict_path.read_bytes()).decode("utf-8").splitlines(), 1):
        match = re.match(r"^(\S+) (\S+) \[([^]]+)\] /", line)
        if match and (any(punctuation_key(head) in candidate_heads for head in match.group(1, 2))
                      or any(clause in heads for head in match.group(1, 2) for clause in clauses(head))):
            extra.append({"source": "cc_cedict_punctuation", "words": list(dict.fromkeys(match.group(1, 2))),
                          "rawPinyin": match[3], "pinyin": chengyu.accented_pinyin(match[3]),
                          "line": line_number, "rawLine": line})
    xinhua_path = SOURCES / "chinese-xinhua-idiom.json.gz"
    for index, record in enumerate(json.loads(gzip.decompress(xinhua_path.read_bytes()))):
        if punctuation_key(record["word"]) in candidate_heads:
            extra.append({"source": "chinese_xinhua_punctuation", "words": [record["word"]],
                          "rawPinyin": record["pinyin"], "pinyin": record["pinyin"], "index": index})
    for row in evidence:
        forms = {row["hanzi"], row["traditional"]} - {""}
        for item in extra:
            for word in item["words"]:
                for form in sorted(forms):
                    if word != form and punctuation_key(word) == punctuation_key(form):
                        row["references"].append({**{k: v for k, v in item.items() if k != "words"},
                                                  "word": word, "matchedForm": form, "match": "punctuation_only"})
                    if item["source"] == "cc_cedict_punctuation":
                        word_clauses, pinyin_clauses = clauses(word), clauses(item["pinyin"])
                        if len(word_clauses) > 1 and len(word_clauses) == len(pinyin_clauses):
                            for clause_index, (word_clause, pinyin_clause) in enumerate(zip(word_clauses, pinyin_clauses)):
                                if word_clause == form:
                                    row["references"].append({**{k: v for k, v in item.items() if k != "words"},
                                                              "source": "cc_cedict_clause", "sourceWord": word,
                                                              "word": word_clause, "pinyin": pinyin_clause,
                                                              "matchedForm": form, "match": "recorded_clause", "clauseIndex": clause_index})
    EVIDENCE.write_bytes((json.dumps({"schemaVersion": 1, "manifestSha256": sha(MANIFEST.read_bytes()),
                                   "originalSourceSha256": {str(path.relative_to(ROOT)).replace("\\", "/"): sha(path.read_bytes())
                                                            for path in (cedict_path, xinhua_path)}, "entries": evidence}, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
    print("Prepared", len(evidence), "exact review identities")


if __name__ == "__main__":
    main()
