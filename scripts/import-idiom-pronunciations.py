#!/usr/bin/env python3
"""Review every idiom under the owner's CC-CEDICT-first pronunciation policy.

Generate exact-record corrections and a complete offline audit without editing
the supplied handoff, dictionary snapshots or original pronunciation comparison.
"""
import argparse
from collections import Counter
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / "importer/data/idioms"
INPUT = BASE / "chengyu_all8519_english_review.tsv"
EVIDENCE = BASE / "chengyu_pronunciation_provenance.jsonl"
SECONDARY = BASE / "secondary-pronunciation-decisions.json"
EXCLUSIONS = BASE / "import-exclusions.json"
CORRECTIONS = BASE / "pronunciation-corrections.json"
AUDIT = ROOT / "reports/idiom-pronunciation-audit.tsv"
REPORT = ROOT / "reports/idiom-pronunciation-audit.md"
SOURCES = ("cc_cedict", "chinese_xinhua", "wiktionary")
POLICY = (
    "Use CC-CEDICT lexical readings first, including when Xinhua disagrees. "
    "The additional review accepts single lexical references, including Wiktionary, "
    "and explicitly bound whole source clauses. Mainland/Taiwan and phonetic/sandhi "
    "readings remain separate. Retain attested existing regional/citation readings; "
    "flag unsupported or contradictory cases and preserve their pinyin. "
    "The initial agreement pass excludes phonetic/sandhi forms, regional-only "
    "fields and other headwords. Contextual compound decisions require exact "
    "source bindings; headword corrections require the owner's exact paired approval. "
    "Honor persistent exact-ID duplicate exclusions on every runtime import. "
    "Ignore spaces, apostrophes, hyphens and case only when comparing pinyin; "
    "tones remain significant. Preserve supplied spacing when no reading changes."
)


def reading_key(text: str) -> str:
    """Compare lexical tones without treating layout or name case as a reading."""
    return re.sub(r"[\s'’ʼ·-]+", "", unicodedata.normalize("NFC", text).lower())


def decide(row: dict, evidence: dict) -> tuple[str | None, str, list[dict]]:
    """Select only recorded whole-headword evidence under the owner's policy."""
    if (evidence["id"], evidence["simplified"], evidence["suppliedPinyin"]) != (
        row["id"], row["simplified"], row["pinyin"]
    ):
        raise ValueError(f"Stale pronunciation evidence: {row['id']}")
    heads = {row["simplified"], row.get("traditional", "")} - {""}
    lexical = [item for item in evidence["readings"]
               if item["source"] in SOURCES and item["word"] in heads
               and not item.get("phonetic") and not item.get("regional")
               and item["pinyin"].strip()]
    by_source = {source: {reading_key(item["pinyin"]) for item in lexical
                          if item["source"] == source} for source in SOURCES}
    supplied = reading_key(row["pinyin"])
    if by_source["cc_cedict"]:
        candidates = by_source["cc_cedict"]
        method = "cc_cedict"
    else:
        candidates = by_source["chinese_xinhua"] & by_source["wiktionary"]
        method = "xinhua_wiktionary_agreement"
    if not candidates:
        return None, "no_lexical_reference" if not lexical else "no_required_agreement", lexical
    # Never choose arbitrarily between distinct recorded readings. An attested
    # supplied alternative is retained; otherwise ambiguity needs context review.
    selected = supplied if supplied in candidates else next(iter(candidates)) if len(candidates) == 1 else None
    if selected is None:
        return None, "ambiguous_reference_readings", lexical
    primary = "cc_cedict" if method == "cc_cedict" else "chinese_xinhua"
    pinyin = next(item["pinyin"].strip() for item in lexical
                  if item["source"] == primary and reading_key(item["pinyin"]) == selected)
    if method == "cc_cedict" and selected in by_source["chinese_xinhua"]:
        method = "cedict_xinhua_agreement"
    return pinyin, method, lexical


def build_outputs() -> dict[Path, str]:
    with INPUT.open(encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream, delimiter="\t"))
    evidence_rows = [json.loads(line) for line in EVIDENCE.read_text(encoding="utf-8").splitlines()]
    evidence_by_id = {row["id"]: row for row in evidence_rows}
    secondary = json.loads(SECONDARY.read_text(encoding="utf-8"))
    secondary_by_id = {row["id"]: row for row in secondary["entries"]}
    if len(secondary_by_id) != 2461 or len(secondary_by_id) != len(secondary["entries"]):
        raise ValueError("Incomplete or duplicate secondary pronunciation decisions")
    for filename, expected in secondary["inputSha256"].items():
        if hashlib.sha256((ROOT / filename).read_bytes()).hexdigest() != expected:
            raise ValueError(f"Stale secondary pronunciation input: {filename}")
    excluded_ids = {row["id"] for row in json.loads(EXCLUSIONS.read_text(encoding="utf-8"))["entries"]}
    if excluded_ids != {row["id"] for row in secondary["entries"] if row["status"] == "excluded_duplicate"}:
        raise ValueError("Secondary duplicate exclusions do not match the persistent markers")
    if (len(rows) != 8519 or len({row["id"] for row in rows}) != len(rows)
            or len(evidence_by_id) != len(evidence_rows)
            or set(evidence_by_id) != {row["id"] for row in rows}):
        raise ValueError("Incomplete or duplicate idiom pronunciation identities")
    corrections, audit = [], []
    counts, methods = Counter(), Counter()
    for row in rows:
        pinyin, method, lexical = decide(row, evidence_by_id[row["id"]])
        secondary_entry = secondary_by_id.get(f"idiom-{row['id']}")
        if secondary_entry:
            if pinyin is not None:
                raise ValueError(f"Secondary decision overlaps the first source-policy pass: {row['id']}")
            if (secondary_entry["hanzi"], secondary_entry["traditional"], secondary_entry["suppliedPinyin"]) != (
                row["simplified"], row["traditional"], row["pinyin"]
            ):
                raise ValueError(f"Stale secondary pronunciation tuple: {row['id']}")
            pinyin, method = secondary_entry["pinyin"], secondary_entry["method"]
        excluded = secondary_entry is not None and secondary_entry["status"] == "excluded_duplicate"
        changed = not excluded and pinyin is not None and reading_key(pinyin) != reading_key(row["pinyin"])
        status = "excluded_duplicate" if excluded else "corrected" if changed else "retained_supported" if pinyin is not None else "flagged_for_review"
        selected = pinyin if changed else row["pinyin"]
        counts[status] += 1
        methods[method] += 1
        supporting = secondary_entry["support"] if secondary_entry else [
            item for item in lexical if reading_key(item["pinyin"]) == reading_key(selected)]
        if changed:
            correction = {
                "id": f"idiom-{row['id']}", "hanzi": row["simplified"],
                **({"traditional": row["traditional"]} if row.get("traditional") else {}),
                "suppliedPinyin": row["pinyin"], "pinyin": pinyin,
                "reviewStatus": "owner_source_policy", "method": method,
                "evidence": {"file": SECONDARY.name if secondary_entry else EVIDENCE.name,
                             "id": secondary_entry["id"] if secondary_entry else row["id"], "readings": supporting},
            }
            if secondary_entry and "correctedHanzi" in secondary_entry:
                correction.update({"correctedHanzi": secondary_entry["correctedHanzi"],
                                   "correctedTraditional": secondary_entry["correctedTraditional"],
                                   "headwordReviewStatus": "owner_approved_exact_tuple"})
            corrections.append(correction)
        runtime_hanzi = secondary_entry.get("correctedHanzi", row["simplified"]) if secondary_entry else row["simplified"]
        runtime_traditional = secondary_entry.get("correctedTraditional", row.get("traditional", "")) if secondary_entry else row.get("traditional", "")
        audit.append({
            "id": f"idiom-{row['id']}", "simplified": row["simplified"],
            "traditional": row.get("traditional", ""), "status": status, "method": method,
            "supplied_pinyin": row["pinyin"], "runtime_pinyin": "" if excluded else selected,
            "runtime_simplified": "" if excluded else runtime_hanzi,
            "runtime_traditional": "" if excluded else runtime_traditional,
            "canonical_id": secondary_entry["canonicalId"] if excluded else "",
            **{source: " | ".join(dict.fromkeys(item["pinyin"] for item in lexical
                                                if item["source"] == source)) for source in SOURCES},
        })
    hashes = {str(path.relative_to(ROOT)).replace("\\", "/"): hashlib.sha256(path.read_bytes()).hexdigest()
              for path in (INPUT, EVIDENCE, SECONDARY)}
    hashes.update(secondary["inputSha256"])
    payload = {"schemaVersion": 1, "policy": POLICY, "inputSha256": hashes,
               "totalReviewed": len(rows), "counts": dict(counts), "methods": dict(methods),
               "entries": corrections}
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=list(audit[0]), delimiter="\t", lineterminator="\n")
    writer.writeheader()
    writer.writerows(audit)
    flagged = Counter(row["method"] for row in audit if row["status"] == "flagged_for_review")
    report = f"""# Idiom pronunciation audit

Generated by `python scripts/import-idiom-pronunciations.py --write`.

All **{len(rows):,}** exact idiom records were checked against their preserved
whole-headword pronunciation evidence using the owner's source policy:

{POLICY}

| Outcome | Entries |
| --- | ---: |
| Corrected runtime reading | {counts['corrected']:,} |
| Supplied reading supported by the selected reference(s), retained | {counts['retained_supported']:,} |
| Insufficient evidence under this policy, flagged and retained | {counts['flagged_for_review']:,} |
| Excluded corrected duplicate, canonical record retained | {counts['excluded_duplicate']:,} |

## Source decisions

| Method | Entries |
| --- | ---: |
"""
    report += "".join(f"| `{method}` | {count:,} |\n" for method, count in sorted(methods.items()))
    report += "\n## Review flags\n\n| Reason | Entries |\n| --- | ---: |\n"
    report += "".join(f"| `{method}` | {count:,} |\n" for method, count in sorted(flagged.items()))
    report += """
The [complete TSV](idiom-pronunciation-audit.tsv) contains every ID, both script
forms, supplied/runtime readings, decision and lexical readings from each source.
Filter `status=flagged_for_review` for the remaining worklist. A flag means the
required reference coverage/agreement is missing, **not** that the supplied
reading is wrong. Unsupported readings are not guessed or certified as correct.

The [additional-source follow-up](idiom-pronunciation-followup.md) resolves the
original 2,461 flags under the owner's later single-source policy. Original
secondary recommendations remain preserved and are checked against dictionary
evidence before use. Regional source preference does not make another regional
reading universally incorrect.

The [generated corrections](../importer/data/idioms/pronunciation-corrections.json)
bind exact IDs, script forms and original pinyin to their supporting source
headwords, readings, URLs and input SHA-256 checksums. `reviewStatus` records the
owner's source-selection policy, not individual human approval or independent
linguistic certification. Regional/phonetic alternatives remain in the original
evidence. Source agreement need not mean independent editorial origin.

The owner approved 严于律已/嚴於律已 to 严于律己/嚴於律己 with yǐ to jǐ, then requested
removing the corrected duplicate. Persistent [import exclusions](../importer/data/idioms/import-exclusions.json)
exclude `idiom-8090` on every runtime import and retain already-correct `idiom-649`
with its original rank, meaning and metadata. The excluded source tuple remains
in this audit with blank runtime fields and its canonical ID; no records are
merged or renumbered. The runtime handoff has 8,518 unique simplified headwords.

The supplied handoff, original pronunciation comparisons, dictionary snapshots,
English, IDs, ordering, frequencies, topics and audio remain unchanged. Runtime
corrections are applied only by `scripts/import-idioms.py`, and idioms stay lazy
loaded at `/data/idioms.json` through `src/lib/idioms.ts`.

Regenerate/check the secondary decisions, complete audit and runtime handoff:

```powershell
python scripts/resolve-idiom-pronunciation-secondary.py --write
python scripts/resolve-idiom-pronunciation-secondary.py --check
python scripts/import-idiom-pronunciations.py --write
python scripts/import-idiom-pronunciations.py --check
python scripts/import-idioms.py --write
python scripts/import-idioms.py --check
python scripts/import-idiom-pronunciations.test.py
python scripts/resolve-idiom-pronunciation-secondary.test.py
```

See the [idiom source guide](../importer/data/idioms/README.md) for attribution
and immutable input provenance.
"""
    return {CORRECTIONS: json.dumps(payload, ensure_ascii=False, indent=2) + "\n", AUDIT: buffer.getvalue(), REPORT: report}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--write", action="store_true")
    group.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for path, content in build_outputs().items():
        if args.write:
            path.write_bytes(content.encode("utf-8"))
        elif not path.exists() or path.read_bytes() != content.encode("utf-8"):
            raise ValueError(f"Stale idiom pronunciation output: {path.relative_to(ROOT)}")
    print("OK: 8519 idiom pronunciation decisions and exact-record corrections")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
