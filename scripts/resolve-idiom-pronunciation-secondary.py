#!/usr/bin/env python3
"""Resolve the frozen secondary idiom review using attributed dictionary evidence.

Single references are accepted under the owner's revised policy. Existing
attested regional/full-tone readings are retained; unsupported text stays flagged.
"""
import argparse
from collections import Counter, defaultdict
import csv
from functools import lru_cache
import gzip
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / "importer/data/idioms"
SOURCES = BASE / "sources"
REVIEW = ROOT / "reports/idiom-pronunciation-review.tsv"
EXTRA = BASE / "secondary-dictionary-evidence.json"
WEB = SOURCES / "secondary-web-pronunciations.json"
MANUAL = BASE / "secondary-pronunciation-review.json"
ROUND4 = BASE / "round4-pronunciation-review.json"
EXCLUSIONS = BASE / "import-exclusions.json"
OUTPUT = BASE / "secondary-pronunciation-decisions.json"
TSV = ROOT / "reports/idiom-pronunciation-followup.tsv"
FLAGGED = ROOT / "reports/idiom-pronunciation-flagged.tsv"
REPORT = ROOT / "reports/idiom-pronunciation-followup.md"
TONES = "\u0304\u0301\u030c\u0300"
INVENTORY = ROOT / "src/data/pinyin/inventory.json"
BASES = {row["base"] for row in json.loads(INVENTORY.read_text(encoding="utf-8"))["syllables"]}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def key(text):
    return re.sub(r"[\s'’ʼ·,，、；;。.!！?？:：-]+", "", unicodedata.normalize("NFC", text).lower())


def display(text):
    return re.sub(r"\s+", " ", re.sub(r"[,，、；;。.!！?？:：]", " ", text)).strip()


def base(text):
    decomposed = unicodedata.normalize("NFD", text.lower())
    return unicodedata.normalize("NFC", "".join(c for c in decomposed if c not in TONES))


@lru_cache(maxsize=None)
def syllables(hanzi, pinyin):
    """Split recorded letters only; require one valid syllable per Han occurrence.

    This validates source spelling/count, never supplies or changes a reading.
    Multiple valid alignments fail closed. Bare syllabic m/n/ng cannot silently
    stand in for a truncated syllable in these multi-character headwords.
    """
    tokens = re.split(r"[\s'’ʼ·,，、；;。.!！?？:：-]+", pinyin.strip())
    if not tokens or any(not token for token in tokens):
        return None
    options = []
    for token in tokens:
        @lru_cache(maxsize=None)
        def walk(start):
            if start == len(token):
                return ((),)
            splits = []
            for end in range(start + 1, min(len(token), start + 6) + 1):
                piece = token[start:end]
                letters = base(piece)
                marks = sum(c in TONES for c in unicodedata.normalize("NFD", piece))
                erhua = letters == "r" and end == len(token) and hanzi.endswith(("儿", "兒"))
                if (marks > 1 or letters in {"m", "n", "ng"}
                        or start > 0 and letters[:1] in "aoe"
                        or letters not in BASES and not erhua):
                    continue
                for tail in walk(end):
                    splits.append((piece, *tail))
                    if len(splits) >= 32:
                        return tuple(splits)
            return tuple(splits)
        options.append(walk(0))
        if not options[-1]:
            return None
    counts = {0: [()]}
    for choices in options:
        following = defaultdict(list)
        for count, prefixes in counts.items():
            for choice in choices:
                size = count + len(choice)
                if size <= len(hanzi):
                    following[size].extend((*prefix, *choice) for prefix in prefixes[:2])
        counts = following
    aligned = list(dict.fromkeys(counts.get(len(hanzi), [])))
    return aligned[0] if len(aligned) == 1 else None


def expand_reference(reference):
    """Keep Cross-Strait Mainland fields separate from its Taiwan base field."""
    raw = reference["pinyin"]
    if reference.get("match") == "recorded_clause":
        yield reference
    elif reference["source"] == "cross_strait":
        for index, part in enumerate(raw.split("<br>")):
            mainland = part.startswith("陸⃝")
            if index and not mainland:
                continue
            yield {**reference, "pinyin": part.removeprefix("陸⃝"),
                   "region": "Mainland Mandarin" if mainland else "Taiwan Mandarin"}
    else:
        yield {**reference, "region": "Taiwan Mandarin" if reference["source"].startswith("moe_") else "unspecified"}


@lru_cache(maxsize=1)
def compound_dictionary():
    path = ROOT / "importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz"
    spec = importlib.util.spec_from_file_location("chengyu_readings", ROOT / "scripts/populate-chengyu-english.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return set(gzip.decompress(path.read_bytes()).decode("utf-8").splitlines()), module.accented_pinyin


def validate_compounds(row, manual):
    """Validate authored lexical-word occurrences, never default character tones.

    Only the explicitly reviewed compound occurrences can change. Every other
    syllable must retain its supplied pronunciation; dictionary senses and raw
    source tuples remain attached to the scoped decision.
    """
    original = syllables(row["simplified"], row["supplied_pinyin"])
    revised = syllables(row["simplified"], manual["pinyin"])
    if not original or not revised:
        raise ValueError(f"Unaligned contextual compound review: {row['id']}")
    lines, accented = compound_dictionary()
    covered = set()
    for binding in manual["bindings"]:
        start, word = binding["start"], binding["word"]
        match = re.match(r"^(\S+) (\S+) \[([^]]+)\] /", binding["rawLine"])
        if (len(word) < 2 or binding["rawLine"] not in lines or not match
                or word not in match.group(1, 2)
                or row["simplified"][start:start + len(word)] != word
                or key(accented(match[3])) != key(binding["pinyin"])
                or key(" ".join(revised[start:start + len(word)])) != key(binding["pinyin"])):
            raise ValueError(f"Stale contextual compound binding: {row['id']}")
        covered.update(range(start, start + len(word)))
    if any(key(a) != key(b) and index not in covered for index, (a, b) in enumerate(zip(original, revised))):
        raise ValueError(f"Unbound contextual pronunciation change: {row['id']}")


def validate_headword(row, manual):
    """Require the owner's exact paired correction and a complete CEDICT tuple.

    Raw supplied identities remain immutable in this review. A separate exact-ID
    exclusion controls whether the corrected duplicate is exported to runtime.
    """
    lines, accented = compound_dictionary()
    binding = manual.get("headwordBinding", {})
    raw = binding.get("rawLine", "")
    match = re.match(r"^(\S+) (\S+) \[([^]]+)\] /", raw)
    target, traditional = manual.get("correctedHanzi"), manual.get("correctedTraditional")
    pinyin = manual.get("pinyin", "")
    if (manual.get("ownerApprovedHeadword") is not True or not target or not traditional
            or (target, traditional) == (row["simplified"], row["traditional"])
            or raw not in lines or not match
            or (traditional, target) != match.group(1, 2)
            or key(accented(match[3])) != key(pinyin) or not syllables(target, pinyin)):
        raise ValueError(f"Unapproved or stale paired headword correction: {row['id']}")
    return {"source": "cc_cedict_corrected_headword", "word": target, "traditional": traditional,
            "pinyin": pinyin, "rawLine": raw, "url": binding.get("url"),
            "scope": "Exact owner-approved corrected headword; raw supplied tuple and record ID retained in provenance."}


def choose(row, refs, manual=None):
    """Apply CEDICT priority, explicit contextual review, then available sources.

    A secondary recommendation is only a proposal. It must match actual valid
    source evidence before it can change runtime pinyin.
    """
    valid = [ref for ref in refs if syllables(row["simplified"], ref["pinyin"])]
    supplied = key(row["supplied_pinyin"])
    cedict = [ref for ref in valid if ref["source"] in {"cc_cedict_punctuation", "cc_cedict_clause"}]
    if cedict:
        choices = {key(ref["pinyin"]) for ref in cedict}
        selected = supplied if supplied in choices else next(iter(choices)) if len(choices) == 1 else None
        if selected:
            ref = next(ref for ref in cedict if key(ref["pinyin"]) == selected)
            return display(ref["pinyin"]), ref["source"], valid, ""
        return None, "ambiguous_cedict_readings", valid, "Distinct CEDICT readings need contextual review."
    if manual:
        if manual["decision"] == "correct_headword":
            supported = validate_headword(row, manual)
            return manual["pinyin"], "reviewed_headword_correction", valid + [supported], manual["reason"]
        if manual["decision"] == "hold":
            return None, "headword_or_source_conflict", valid, manual["reason"]
        target = manual.get("pinyin", row["supplied_pinyin"])
        if manual.get("bindings"):
            validate_compounds(row, manual)
            scoped = {"source": "reviewed_compound_alignment", "word": row["simplified"], "pinyin": target,
                      "scope": "Only explicitly bound changed lexical-word occurrences were checked; other syllables retained from the supplied record.",
                      "bindings": manual["bindings"]}
            return target, "contextual_compound_review", valid + [scoped], manual["reason"]
        # Explicit review citations retain their exact whole-word scope. They
        # are not added as generic readings for any individual character.
        cited = [ref for ref in manual.get("references", [])
                 if ref["word"] in {row["simplified"], row["traditional"]}
                 and key(ref["pinyin"]) == key(target) and syllables(row["simplified"], ref["pinyin"])]
        if any(key(ref["pinyin"]) == key(target) for ref in valid) or cited:
            return target, "contextual_source_review", valid + cited, manual["reason"]
        return None, "manual_review_needs_evidence", valid, manual["reason"]
    matching = [ref for ref in valid if key(ref["pinyin"]) == supplied]
    proposed = key(row["recommended_pinyin"])
    target_refs = [ref for ref in valid if key(ref["pinyin"]) == proposed]
    # Existing valid regional/citation readings do not change just because a
    # Taiwan dictionary or a neutral-tone source presents another alternative.
    if row["assessment"] in {"supplied_correct", "attested_variation"} and matching:
        return row["supplied_pinyin"], "retained_attested_reading", valid, "Retained an attested existing reading; regional/full-tone alternatives stay in evidence."
    if row["assessment"] in {"supplied_correct", "attested_variation"}:
        return None, "reviewed_source_discrepancy", valid, "The existing review identifies a source error or valid variation; retain supplied pinyin until a contextual citation settles this source discrepancy."
    if row["assessment"] == "correction_needed" and target_refs:
        # A competing authoritative reading can demonstrate that an alleged
        # error is actually an attested alternative. Keep it pending unless an
        # explicit contextual decision resolves the conflict.
        authoritative_current = [ref for ref in matching if ref["source"].startswith("moe_") or ref["source"] == "cross_strait"]
        if authoritative_current:
            return row["supplied_pinyin"], "retained_attested_alternative", valid, "The secondary proposal conflicts with an attested existing dictionary reading; no regional substitution."
        return display(target_refs[0]["pinyin"]), "reviewed_recorded_reading", valid, "Secondary proposal checked against a recorded whole-headword reading."
    if matching:
        return row["supplied_pinyin"], "retained_single_or_corroborated_source", valid, "Single-source evidence is accepted under the owner's revised policy."
    # Prefer explicitly recorded Mainland variants for an unsupported supplied
    # reading. Regional scope is preserved, rather than silently flattened.
    mainland = [ref for ref in valid if ref.get("region") == "Mainland Mandarin"]
    original = [ref for ref in valid if ref["source"] in {"chinese_xinhua", "wiktionary"}]
    candidates = mainland or original or valid
    choices = {key(ref["pinyin"]) for ref in candidates}
    if len(choices) == 1:
        return display(candidates[0]["pinyin"]), "single_recorded_source", valid, "Only one usable lexical reading is recorded; no claim of independent corroboration."
    return None, "source_conflict" if valid else "no_usable_source", valid, "No unambiguous supported whole-headword reading; supplied pinyin retained."


def build_outputs():
    with REVIEW.open(encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream, delimiter="\t"))
    if len(rows) != 2461 or len({row["id"] for row in rows}) != len(rows):
        raise ValueError("Secondary scope must retain all 2461 exact original identities")
    extras = json.loads(EXTRA.read_text(encoding="utf-8"))
    manifest_path = SOURCES / "secondary-dictionaries.json"
    if extras["manifestSha256"] != sha(manifest_path):
        raise ValueError("Stale secondary dictionary manifest")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest["scopeSha256"] != sha(REVIEW):
        raise ValueError("Secondary review baseline changed")
    original_evidence_path = BASE / "chengyu_pronunciation_provenance.jsonl"
    originals = {"idiom-" + row["id"]: row for row in map(json.loads, original_evidence_path.read_text(encoding="utf-8").splitlines())}
    round4 = json.loads(ROUND4.read_text(encoding="utf-8"))
    round4_path = ROOT / round4["sourceReview"]
    if round4_path != ROOT / "reports/idiom-pronunciation-audit_r4.tsv" or sha(round4_path) != round4["sourceReviewSha256"]:
        raise ValueError("Stale round-four pronunciation review")
    with round4_path.open(encoding="utf-8", newline="") as stream:
        round4_rows = list(csv.DictReader(stream, delimiter="\t"))
    round4_by_id = {row["id"]: row for row in round4_rows}
    if len(round4_by_id) != 282 or len(round4_rows) != len(round4_by_id):
        raise ValueError("Incomplete or duplicate round-four review scope")
    exclusion_review = json.loads(EXCLUSIONS.read_text(encoding="utf-8"))
    exclusion_source = BASE / "chengyu_all8519_english_review.tsv"
    if exclusion_review["source"] != str(exclusion_source.relative_to(ROOT)).replace("\\", "/") or sha(exclusion_source) != exclusion_review["sourceSha256"]:
        raise ValueError("Stale idiom exclusion source")
    exclusions = {row["id"]: row for row in exclusion_review["entries"]}
    if len(exclusions) != len(exclusion_review["entries"]):
        raise ValueError("Duplicate idiom import exclusions")
    inputs = [REVIEW, EXTRA, WEB, MANUAL, ROUND4, EXCLUSIONS, exclusion_source, round4_path, manifest_path, INVENTORY, original_evidence_path]
    dictionaries = {}
    for item in manifest["dictionaries"]:
        path = SOURCES / item["file"]
        if sha(path) != item["sha256"]:
            raise ValueError(f"Changed dictionary subset: {path.name}")
        dictionaries[item["id"]] = json.loads(gzip.decompress(path.read_bytes()))
        inputs.append(path)
    for filename, expected in extras["originalSourceSha256"].items():
        path = ROOT / filename
        if sha(path) != expected:
            raise ValueError(f"Changed original dictionary source: {filename}")
        inputs.append(path)
    extra_by_id = {row["id"]: row for row in extras["entries"]}
    web = json.loads(WEB.read_text(encoding="utf-8"))
    manual = json.loads(MANUAL.read_text(encoding="utf-8"))["entries"]
    manual_by_id = {row["id"]: row for row in manual}
    if len(manual_by_id) != len(manual):
        raise ValueError("Duplicate contextual review decisions")
    baseline = {row["id"]: row for row in rows}
    for item in exclusions.values():
        original = baseline.get(item["id"])
        if not original or (item["hanzi"], item["traditional"], item["suppliedPinyin"]) != (
                original["simplified"], original["traditional"], original["supplied_pinyin"]):
            raise ValueError(f"Stale idiom exclusion tuple: {item['id']}")
    for row in round4_rows:
        original = baseline.get(row["id"])
        if not original or (row["simplified"], row["traditional"], row["runtime_pinyin"]) != (
                original["simplified"], original["traditional"], original["supplied_pinyin"]):
            raise ValueError(f"Stale round-four source tuple: {row['id']}")
    reviewed_ids = set()
    for item in round4["entries"]:
        original = round4_by_id.get(item["id"])
        if item["id"] in reviewed_ids or not original or (
                item["hanzi"], item["traditional"], item["suppliedPinyin"]) != (
                original["simplified"], original["traditional"], original["runtime_pinyin"]):
            raise ValueError(f"Stale or duplicate round-four correction tuple: {item['id']}")
        if item["decision"] == "correct_headword":
            if item["id"] not in round4["ownerApprovedHeadwordIds"] or original["verdict"] != "HEADWORD_TYPO":
                raise ValueError(f"Unapproved round-four headword correction: {item['id']}")
        elif original["verdict"] != "READING_ERROR" or key(item["pinyin"]) != key(original["audited_pinyin_syllable_spaced"]):
            raise ValueError(f"Unmatched round-four reading correction: {item['id']}")
        manual_by_id[item["id"]] = item
        reviewed_ids.add(item["id"])
    expected_ids = {row["id"] for row in round4_rows if row["verdict"] in {"READING_ERROR", "HEADWORD_TYPO"}}
    if reviewed_ids != expected_ids or set(round4["ownerApprovedHeadwordIds"]) != {
            row["id"] for row in round4["entries"] if row["decision"] == "correct_headword"}:
        raise ValueError("Incomplete round-four correction coverage")
    if not set(manual_by_id) <= set(baseline) or set(extra_by_id) != set(baseline):
        raise ValueError("Unmatched secondary identities")
    audit, decisions = [], []
    counts, methods = Counter(), Counter()
    for row in rows:
        extra = extra_by_id[row["id"]]
        if (extra["hanzi"], extra["traditional"], extra["suppliedPinyin"]) != (row["simplified"], row["traditional"], row["supplied_pinyin"]):
            raise ValueError(f"Stale secondary tuple: {row['id']}")
        refs = []
        for source in ("chinese_xinhua", "wiktionary"):
            recorded = {ref["pinyin"] for ref in originals[row["id"]]["readings"]
                        if ref["source"] == source and ref["word"] in {row["simplified"], row["traditional"]}
                        and not ref.get("phonetic") and not ref.get("regional")}
            if set(filter(None, row[source].split(" | "))) != recorded:
                raise ValueError(f"Stale source readings in secondary review: {row['id']} / {source}")
            refs.extend({"source": source, "word": row["simplified"], "pinyin": p, "region": "unspecified"}
                        for p in row[source].split(" | ") if p)
        for ref in extra["references"]:
            if ref["source"] in dictionaries:
                record = dictionaries[ref["source"]][ref["index"]]
                if (record["title"] != ref.get("sourceWord", ref["word"])
                        or ref["rawPinyin"] not in {h.get("pinyin", "") for h in record.get("heteronyms", [record])}):
                    raise ValueError(f"Stale exact dictionary record binding: {row['id']}")
            refs.extend(expand_reference(ref))
        refs.extend({"source": "zdic", **ref} for ref in web["readings"]
                    if ref["word"] in {row["simplified"], row["traditional"]})
        override = manual_by_id.get(row["id"])
        if override and (override["hanzi"], override["suppliedPinyin"]) != (row["simplified"], row["supplied_pinyin"]):
            raise ValueError(f"Stale contextual tuple: {row['id']}")
        pinyin, method, valid, note = choose(row, refs, override)
        changed = pinyin is not None and key(pinyin) != key(row["supplied_pinyin"])
        excluded = exclusions.get(row["id"])
        status = "excluded_duplicate" if excluded else "corrected" if changed else "retained_supported" if pinyin is not None else "flagged_for_review"
        if excluded:
            note += f" Excluded from runtime on every import; retain canonical record {excluded['canonicalId']}."
        selected = pinyin if changed else row["supplied_pinyin"]
        counts[status] += 1
        methods[method] += 1
        decisions.append({"id": row["id"], "hanzi": row["simplified"], "traditional": row["traditional"],
                          "suppliedPinyin": row["supplied_pinyin"], "pinyin": selected if pinyin is not None else None,
                          "status": status, "method": method, "reason": note,
                          "references": refs + (override.get("references", []) if override else []),
                          "support": [ref for ref in valid if key(ref["pinyin"]) == key(selected)]})
        corrected_forms = {"correctedHanzi": override["correctedHanzi"],
                           "correctedTraditional": override["correctedTraditional"]} if method == "reviewed_headword_correction" else {}
        decisions[-1].update(corrected_forms)
        if excluded:
            decisions[-1]["canonicalId"] = excluded["canonicalId"]
        audit.append({"id": row["id"], "simplified": row["simplified"], "traditional": row["traditional"],
                      "old_assessment": row["assessment"], "status": status, "method": method,
                      "supplied_pinyin": row["supplied_pinyin"], "previous_recommendation": row["recommended_pinyin"],
                      "runtime_pinyin": "" if excluded else selected,
                      "runtime_simplified": "" if excluded else corrected_forms.get("correctedHanzi", row["simplified"]),
                      "runtime_traditional": "" if excluded else corrected_forms.get("correctedTraditional", row["traditional"]),
                      "canonical_id": excluded["canonicalId"] if excluded else "",
                      "source_count": len({ref["source"] for ref in valid}), "notes": note})
    payload = {"schemaVersion": 1, "scope": "Original 2461 flagged records; original secondary review preserved unchanged.",
               "policy": "CC-CEDICT remains first. Accept single lexical references, including Wiktionary. Retain attested existing regional/citation readings; preserve Mainland/Taiwan and sandhi distinctions. Contextual decisions require recorded evidence. Unsupported cases stay flagged.",
               "inputSha256": {str(path.relative_to(ROOT)).replace("\\", "/"): sha(path) for path in dict.fromkeys(inputs)},
               "counts": dict(counts), "methods": dict(methods), "entries": decisions}
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=list(audit[0]), delimiter="\t", lineterminator="\n")
    writer.writeheader()
    writer.writerows(audit)
    flagged_buffer = io.StringIO(newline="")
    flagged_fields = ["id", "simplified", "traditional", "runtime_pinyin", "method", "notes"]
    flagged_writer = csv.DictWriter(flagged_buffer, fieldnames=flagged_fields, delimiter="\t", lineterminator="\n")
    flagged_writer.writeheader()
    flagged_writer.writerows({field: row[field] for field in flagged_fields}
                            for row in audit if row["status"] == "flagged_for_review")
    report = f"""# Additional idiom pronunciation review

All **2,461** original flagged records were checked against additional MOE Revised,
MOE Concise, MOE Idiom and Cross-Strait dictionary snapshots, preserved original
CEDICT/Xinhua punctuation-only headwords, and targeted public dictionary lookups.
The original [secondary report](idiom-pronunciation-review.md) and its TSV remain
unchanged; their recommendations are proposals, not automatically accepted facts.

| Outcome | Entries |
| --- | ---: |
| Additional pinyin corrections | {counts['corrected']:,} |
| Supported existing readings retained | {counts['retained_supported']:,} |
| Still flagged, supplied text retained | {counts['flagged_for_review']:,} |
| Excluded corrected duplicate, canonical record retained | {counts['excluded_duplicate']:,} |

The owner subsequently accepted single dictionary references, including
Wiktionary. Single-source support is labelled as such, not independently verified.
CC-CEDICT remains first. Taiwan, Mainland and phonetic/sandhi fields stay separate;
existing attested readings are retained rather than replaced just for regional or
full/neutral-tone differences. MOE's three dictionaries share an editorial origin.
Web aggregators may share upstream material, so counts do not prove independence.
When only one usable dictionary reading exists, it is accepted with its regional
scope under the owner's later instruction. Such changes are source preferences,
not a claim that the supplied reading is wrong in every Mandarin variety.

The [complete follow-up TSV](idiom-pronunciation-followup.tsv) retains all 2,461
IDs, original assessment, previous recommendation, actual decision and notes.
The [remaining flagged entries](idiom-pronunciation-flagged.tsv) file contains
only the {counts['flagged_for_review']:,} unresolved rows, with current pinyin and review reasons.
The [machine-readable decisions](../importer/data/idioms/secondary-pronunciation-decisions.json)
retain source-specific pinyin and regions, matching scope and checksum bindings.
Whole-word punctuation-only matches keep their original dictionary headwords;
complete clause matches keep their original headword and clause boundary. Explicit
compound decisions validate only the changed word occurrences, retaining other
supplied syllables. No script or lexical identities are normalized. Missing
coverage remains explicit.

The [round-four import decisions](../importer/data/idioms/round4-pronunciation-review.json)
apply nine source-checked reading fixes and the owner's explicit paired correction
of 严于律已/嚴於律已 to 严于律己/嚴於律己 with yǐ to jǐ on `idiom-8090`.
The owner subsequently requested removing that corrected duplicate. Persistent
[import exclusions](../importer/data/idioms/import-exclusions.json) exclude
`idiom-8090` on every runtime import and keep the already-correct `idiom-649`
with unchanged rank/meaning. Raw source forms and the canonical ID remain in the
audit; excluded runtime fields are blank. No records are merged or renumbered. Remaining
flags describe missing/conflicting evidence, not confirmed pronunciation errors.

This review found erroneous or incomplete earlier recommendations, including
君子好逑 (retain hǎo), 为国为民 (retain wèi), 纯属骗局 (retain shǔ),
求过于供 (retain gōng), and 一言中的 (zhòng dì). Headword/source contradictions
are held when evidence cannot safely settle the complete reading.

Generate/check with `python scripts/resolve-idiom-pronunciation-secondary.py --write / --check`,
then run both pronunciation and runtime idiom importers. See the
[source guide](../importer/data/idioms/sources/README.md) for attribution and limits.
"""
    return {OUTPUT: json.dumps(payload, ensure_ascii=False, indent=2) + "\n", TSV: buffer.getvalue(),
            FLAGGED: flagged_buffer.getvalue(), REPORT: report}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--write", action="store_true")
    group.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for path, text in build_outputs().items():
        data = text.encode("utf-8")
        if args.write:
            path.write_bytes(data)
        elif not path.exists() or path.read_bytes() != data:
            raise ValueError(f"Stale secondary pronunciation output: {path.name}")
    print("OK: 2461 source-bound secondary pronunciation decisions")


if __name__ == "__main__":
    main()
