"""Export exact vocabulary word frequencies from pinned SUBTLEX-CH and Chipola.

Produces a runtime-ready sidecar and an offline import audit. Never writes lexical
records, HSK metadata, readings, audio, examples or frontend code. No network.
"""
from __future__ import annotations

import argparse
import copy
import csv
import importlib.util
import io
import json
from pathlib import Path

from vocabulary_store import read_vocabulary

ROOT = Path(__file__).resolve().parents[1]
VOCABULARY = ROOT / "src/data/vocabulary"
RUNTIME = ROOT / "public/data/word-frequency.json"
REPORT = ROOT / "reports/spoken-frequency"
LIMIT = 10_000_000
SOURCE_IDS = ("subtlex", "chipola")
MEASUREMENTS = ("rank", "count", "percent", "perMillion", "cumulativePercent",
                "contextCount", "contextPercent", "sourceRow")
EXAMPLES = ("是", "说", "做", "吃", "学习", "喜欢", "什么", "其实", "爸爸", "苹果", "铅笔", "啥", "哎")
spec = importlib.util.spec_from_file_location("spoken_frequency_builder", Path(__file__).with_name("build-spoken-frequency.py"))
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


def load_vocabulary(path: Path) -> tuple[list[dict], dict]:
    """Use the shared split/combined reader, retaining exact IDs and record order."""
    if path.suffix == ".json":
        files = [path]
    else:
        index = json.loads((path / "index.json").read_bytes())
        if any(Path(part).name != part or Path(part).suffix != ".json" for part in index["parts"]):
            raise ValueError("Invalid vocabulary part path")
        files = [path / "index.json", *(path / part for part in index["parts"])]
    hashes = {}
    for file in files:
        name = file.relative_to(ROOT).as_posix() if file.is_relative_to(ROOT) else file.as_posix()
        hashes[name] = {"sha256": builder.sha256(file.read_bytes()), "bytes": file.stat().st_size}
    return read_vocabulary(path)["entries"], hashes


def word_bindings(entries: list[dict]) -> tuple[dict, list[dict]]:
    """Only explicit word records qualify; length and source POS never decide kind."""
    bindings = {}
    words = []
    for entry in entries:
        if entry.get("entryKind") != "word":
            continue
        record_id = entry.get("id")
        if not isinstance(record_id, str) or not record_id or record_id in bindings:
            raise ValueError("Missing or duplicate vocabulary word ID")
        simplified, traditional = entry.get("simplified"), entry.get("traditional")
        if not isinstance(simplified, str) or not simplified or (traditional is not None and (not isinstance(traditional, str) or not traditional)):
            raise ValueError(f"Invalid recorded word forms: {record_id}")
        bindings[record_id] = {"simplified": simplified, "traditional": traditional}
        words.append(entry)
    return bindings, words


def select_source(rows: list[dict], total: int, contexts: int, forms: set[str], bindings: dict) -> tuple[dict, dict]:
    """Rank the full corpus first, then select app forms without changing any metric."""
    index = {row["form"]: row for row in rows}
    matched = forms & index.keys()
    stats = builder.statistics(rows, total, contexts)
    stats.update(topPercent=rows[0]["percent"], exportedTypes=len(matched),
                 exportedMaxRank=max((index[form]["rank"] for form in matched), default=0))
    coverage = {
        "uniqueVocabularyForms": len(forms), "matchedForms": len(matched),
        "matchedFormPercent": round(len(matched) / len(forms) * 100, 8) if forms else 0,
        "unmatchedForms": sorted(forms - index.keys()),
        "matchedRecordIds": sum(any(form in index for form in record.values() if form is not None) for record in bindings.values()),
        "unmatchedRecordIds": [record_id for record_id, record in bindings.items()
                               if not any(form in index for form in record.values() if form is not None)],
        "corpusTokenCoveragePercent": round(sum(index[form]["count"] for form in matched) / total * 100, 8),
    }
    return {"statistics": stats,
            "words": {row["form"]: {key: row[key] for key in MEASUREMENTS}
                      for row in rows if row["form"] in matched}}, coverage


def generate(vocabulary: Path = VOCABULARY) -> dict[Path, bytes]:
    manifest_raw, manifest, raw = builder.load_source_snapshot()
    entries, vocabulary_inputs = load_vocabulary(vocabulary)
    bindings, words = word_bindings(entries)
    forms = {form for record in bindings.values() for form in record.values() if form is not None}
    contexts = len(list(csv.DictReader(io.StringIO(raw["chipola-texts.csv"].decode("utf-8-sig")))))
    method = {
        "rank": "Full-source word counts, descending numeric order, competition ties (1,2,2,4). Vocabulary and POS filters do not renumber ranks.",
        "percent": "Recorded word count / full source word token denominator * 100. No character-frequency calculation or HSK/index proxy.",
        "cumulative": "Full corpus coverage through the entire tied count group, before selecting application headwords.",
        "identity": "Exact recorded simplified/traditional word forms only, with unchanged vocabulary record IDs. No Unicode normalization, script conversion, substring matching or inferred segmentation.",
        "scope": "Explicit entryKind=word records, including verbs and all other recorded parts of speech. Not phrases or idioms. Measurements aggregate all source POS/readings/senses of the written form; never assign them to a particular verb use or reading.",
        "missing": "Absent source entry means unavailable, not zero. Never substitute the other source or a character rank.",
        "written": "No written word source is supplied. Jun Da is character-only. HSK level/index remain curriculum metadata, never empirical frequency.",
        "coverage": "Form coverage counts each exact headword once; record-ID coverage preserves homographs. Source corpus token coverage has a separate denominator.",
    }
    runtime = {"schemaVersion": 1, "unit": "word", "snapshotDate": manifest["snapshotDate"],
               "sourceManifestSha256": builder.sha256(manifest_raw), "method": method,
               "vocabularyInputs": vocabulary_inputs, "entries": bindings, "wordFrequencySources": {}}
    audit = {"schemaVersion": 1, "snapshotDate": manifest["snapshotDate"], "method": method,
             "vocabularyRecordCount": len(words), "uniqueVocabularyForms": len(forms),
             "vocabularyInputs": vocabulary_inputs, "sourceManifestSha256": runtime["sourceManifestSha256"],
             "coverage": {}, "examples": {}, "unchanged": ["vocabulary parts/index", "HSK fields", "record IDs/order", "meanings", "readings", "audio", "examples", "character usage-order.json", "frontend code"]}
    for source in SOURCE_IDS:
        filename = f"{source}-words" + (".tsv" if source == "subtlex" else ".csv")
        rows, total, context_total = (builder.parse_subtlex(raw[filename], "words") if source == "subtlex"
                                      else builder.parse_chipola(raw[filename], "words", contexts))
        if len(rows) != builder.EXPECTED_TYPES[(source, "words")]:
            raise ValueError(f"Unexpected source word count: {source}")
        selected, coverage = select_source(rows, total, context_total, forms, bindings)
        runtime["wordFrequencySources"][source] = {
            "label": "SUBTLEX" if source == "subtlex" else "Chipola", "unit": "word",
            "source": copy.deepcopy(manifest["sources"][source]),
            "provenance": {"wordFile": copy.deepcopy(manifest["files"][filename]),
                           **({"contextFile": copy.deepcopy(manifest["files"]["chipola-texts.csv"])} if source == "chipola" else {})},
            "contextUnit": "film/TV episode" if source == "subtlex" else "podcast transcript",
            **selected,
        }
        audit["coverage"][source] = {"sourceTypes": len(rows), "tokenDenominator": total,
                                     "contextDenominator": context_total, **coverage}
        index = {row["form"]: row for row in rows}
        for form in EXAMPLES:
            row = index.get(form)
            example = audit["examples"].setdefault(form, {"inVocabulary": form in forms, "sources": {}})
            example["sources"][source] = {key: row[key] for key in MEASUREMENTS} if row else None
    runtime_bytes = (json.dumps(runtime, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n").encode("utf-8")
    if len(runtime_bytes) >= LIMIT:
        raise ValueError("Word frequency sidecar exceeds the 10 MB per-file limit; introduce documented shards")
    audit["runtime"] = {"path": RUNTIME.relative_to(ROOT).as_posix(), "sha256": builder.sha256(runtime_bytes), "bytes": len(runtime_bytes)}
    return {RUNTIME: runtime_bytes, REPORT / "word-import.json": builder.json_bytes(audit),
            REPORT / "word-import.md": report(audit)}


def report(audit: dict) -> bytes:
    lines = ["# Vocabulary word-frequency import", "", "Two independent word-frequency sources: SUBTLEX-CH and Chipola. There is no Written/Jun Da word-frequency source. HSK metadata is unchanged.", "",
             f"The runtime export binds {audit['vocabularyRecordCount']:,} existing word record IDs and {audit['uniqueVocabularyForms']:,} distinct recorded written forms. Verbs are included; ranks remain global word ranks, not verb-only ranks.", "",
             "## Coverage", "", "| Source | Full source word types | Word token denominator | Matched exact forms | Form coverage | Matched record IDs | Corpus token coverage |",
             "| --- | ---: | ---: | ---: | ---: | ---: | ---: |"]
    for source, stats in audit["coverage"].items():
        lines.append(f"| {source} | {stats['sourceTypes']:,} | {stats['tokenDenominator']:,} | {stats['matchedForms']:,} | {stats['matchedFormPercent']:.4f}% | {stats['matchedRecordIds']:,} | {stats['corpusTokenCoveragePercent']:.6f}% |")
    lines += ["", "Form coverage uses distinct recorded written forms; record counts keep duplicate headwords/readings as separate IDs. Corpus token coverage counts each matched form once, divided by the full corpus token denominator.", "",
              "## Selected word ranks", "", "These are measured word ranks. Character ranks, HSK levels and HSK indices are not interchangeable with them. A word absent from Vocabulary is shown for comparison only and is not added by this import.", "",
              "| Written form | Existing vocabulary form | SUBTLEX rank | Chipola rank |", "| --- | --- | ---: | ---: |"]
    for form, item in audit["examples"].items():
        ranks = [f"{item['sources'][source]['rank']:,}" if item["sources"][source] else "—" for source in SOURCE_IDS]
        lines.append(f"| {form} | {'Yes' if item['inVocabulary'] else 'No'} | {' | '.join(ranks)} |")
    lines += ["", "## Data contract and limits", ""]
    lines.extend(f"- **{key}:** {value}" for key, value in audit["method"].items())
    lines += ["", "The runtime file exports only exact app headword matches, keeping it below 10 MB. All full-source ranks, denominators, top-rank coverage and top-word anchor values are calculated before that selection. Complete word tables remain in the offline reports/source snapshots. This import adds no vocabulary records or dictionary content.", "",
              "The supplied context's approximate claims should not be used as data: for example, 啥 is word rank #726 in SUBTLEX and #326 in Chipola, not top 50–300. See measured values above rather than assuming any relationship between HSK ordering and corpus ordering.", "",
              f"Runtime: `public/data/word-frequency.json` ({audit['runtime']['bytes']:,} bytes), SHA-256 `{audit['runtime']['sha256']}`.", "",
              "Source metadata and original attribution/reuse notices remain in the runtime JSON. Full input bindings, missing forms/record IDs and examples are in [word-import.json](word-import.json). The frontend contract is in [WORD_FREQUENCY.md](../../public/data/WORD_FREQUENCY.md).", "",
              "```sh", "python scripts/import-word-frequency.py --write", "python scripts/import-word-frequency.py --check", "python scripts/import-word-frequency.test.py", "```", "",
              "No frontend changes. Load the new sidecar lazily only when implementing word-frequency features; do not eagerly import it into vocabulary/page bundles.", ""]
    return "\n".join(lines).encode("utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--vocabulary", type=Path, default=VOCABULARY, help="Split directory or combined importer fixture JSON")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    outputs = generate(args.vocabulary)
    if args.write:
        for path, raw in outputs.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
        print("Wrote word-frequency.json and word import audits; vocabulary and frontend untouched")
    else:
        stale = [str(path.relative_to(ROOT)) for path, raw in outputs.items() if not path.exists() or path.read_bytes() != raw]
        if stale:
            raise SystemExit("Stale or missing word frequency outputs: " + ", ".join(stale))
        print("Verified word frequency outputs, exact vocabulary bindings and source checksums (offline)")


if __name__ == "__main__":
    main()
