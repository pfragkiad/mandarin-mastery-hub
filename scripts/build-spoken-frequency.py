"""Prepare offline SUBTLEX-CH/Chipola character and word rankings; no app imports.

Download checksum-pinned archives with --download, generate with --write, and
reproduce all outputs without network access with --check. Uses only stdlib.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import io
import itertools
import json
import math
from pathlib import Path
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "importer/data/spoken-frequency"
OUTPUT = ROOT / "reports/spoken-frequency"
SNAPSHOT_DATE = "2026-12-11"
SOURCES = {
    "subtlex": {
        "name": "SUBTLEX-CH", "version": "2010", "register": "Film and TV subtitles",
        "url": "https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch/overview.htm",
        "publication": "https://doi.org/10.1371/journal.pone.0010729",
        "attribution": "Cai, Qing & Brysbaert, Marc (2010). SUBTLEX-CH: Chinese Word and Character Frequencies Based on Film Subtitles. PLOS ONE 5(6), e10729.",
        "reuseStatus": "Review before application redistribution: the publication is CC Attribution, but its dataset availability text expressly describes research use; no commercial permission is asserted here.",
    },
    "chipola": {
        "name": "Chipola", "version": "2025-05-07 OSF archive, version 1",
        "register": "Chinese podcast transcripts", "url": "https://osf.io/mu7r2/",
        "publication": "https://doi.org/10.3758/s13428-025-02697-0",
        "attribution": "Zhao, Ning & Lei, Lei (2025). Chipola: A Chinese Podcast Lexical Database for capturing spoken language nuances and predicting behavioral data. Behavior Research Methods 57, 166.",
        "reuseStatus": "No explicit license in checked OSF node metadata or GitHub repository. Public download is not treated as permission to redistribute in the application.",
    },
}
ARCHIVES = [
    {
        "source": "subtlex",
        "url": "https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch/subtlexchchr.zip",
        "sha256": "ac5f26c497bf3975bec52895cef039cdb72b667dc3c95f05e4ee35ca8cb97a1f",
        "members": {"SUBTLEX-CH-CHR": "subtlex-characters.tsv"},
    },
    {
        "source": "subtlex",
        "url": "https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch/subtlexchwf.zip",
        "sha256": "72d4b18a53488da97dd63becef429fd626f9be3f1940e5463b9cd692c2ff15f5",
        "members": {"SUBTLEX-CH-WF": "subtlex-words.tsv"},
    },
    {
        "source": "chipola", "url": "https://osf.io/download/9aj4h/?direct",
        "sha256": "ce079f0fbb9dda0471529333588a3684000f7d52edce15c35f00f7ff8d92fc21",
        "members": {
            "Chipola_data/Chipola_frequency_and_statistic_data/Chipola_char.csv": "chipola-characters.csv",
            "Chipola_data/Chipola_frequency_and_statistic_data/Chipola_word.csv": "chipola-words.csv",
            "Chipola_data/Chipola_frequency_and_statistic_data/Chipola_text.csv": "chipola-texts.csv",
        },
    },
]
EXPECTED_TYPES = {("subtlex", "characters"): 5936, ("subtlex", "words"): 99121,
                  ("chipola", "characters"): 4613, ("chipola", "words"): 88085}
FIELDS = ["form", "rank", "count", "perMillion", "percent", "cumulativePercent",
          "contextCount", "contextPercent", "sourceRow", "sourcePerMillion", "sourceContextPercent"]
THRESHOLDS = [100, 300, 500, 1000, 2000, 3500, 5000, 10000]
EXAMPLES = ["啥", "吗", "呢", "嗯", "吧", "哦", "啊", "什么", "然后", "就是", "其实", "觉得"]


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def json_bytes(value: object) -> bytes:
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def csv_bytes(rows: list[dict], fields: list[str]) -> bytes:
    stream = io.StringIO(newline="")
    writer = csv.DictWriter(stream, fieldnames=fields, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return stream.getvalue().encode("utf-8")


def download() -> None:
    """Keep exact member bytes, binding each to its original archive checksum."""
    files = {}
    pending = {}
    for spec in ARCHIVES:
        print(f"Downloading {spec['url']}", flush=True)
        with urllib.request.urlopen(spec["url"], timeout=30) as response:
            raw = response.read()
        if sha256(raw) != spec["sha256"]:
            raise ValueError(f"Upstream archive changed: {spec['url']}; review a new snapshot explicitly")
        archive = zipfile.ZipFile(io.BytesIO(raw))
        for member, filename in spec["members"].items():
            data = archive.read(member)
            pending[filename] = data
            files[filename] = {"source": spec["source"], "archiveUrl": spec["url"],
                               "archiveSha256": spec["sha256"], "archiveMember": member,
                               "sha256": sha256(data), "bytes": len(data)}
    # Validate all downloads first so a failed acquisition cannot partly replace inputs.
    INPUT.mkdir(parents=True, exist_ok=True)
    for filename, data in pending.items():
        (INPUT / filename).write_bytes(data)
    (INPUT / "sources.json").write_bytes(json_bytes({"schemaVersion": 1,
        "snapshotDate": SNAPSHOT_DATE, "sources": SOURCES, "files": files}))


def integer(value: str) -> int:
    # Counts in these exports are integral. Do not silently truncate floats.
    number = float(value)
    if not math.isfinite(number) or not number.is_integer() or number < 0:
        raise ValueError(f"Invalid count: {value!r}")
    return int(number)


def rank_rows(rows: list[dict], total: int, contexts: int, source_precision: float) -> list[dict]:
    """Competition ranks, with tie-inclusive cumulative coverage and exact identities.

    A tied group has one rank and one cumulative value (all tokens through that
    entire group). Source row order breaks display ties only, never frequency ties.
    Full source denominators apply even if a later consumer filters the records.
    """
    forms = [row["form"] for row in rows]
    if len(set(forms)) != len(forms) or any(not form for form in forms):
        raise ValueError("Duplicate or empty source form; do not aggregate identities implicitly")
    if total <= 0 or contexts <= 0 or sum(row["count"] for row in rows) > total:
        raise ValueError("Invalid corpus denominator")
    for row in rows:
        if row["count"] <= 0 or not 0 <= row["contextCount"] <= contexts:
            raise ValueError(f"Invalid occurrence/context count: {row['form']}")
        per_million = row["count"] / total * 1_000_000
        if not math.isclose(per_million, row["sourcePerMillion"], rel_tol=1e-10, abs_tol=source_precision):
            raise ValueError(f"Source per-million denominator disagrees for {row['form']}")
        context_percent = row["contextCount"] / contexts * 100
        if not math.isclose(context_percent, row["sourceContextPercent"], rel_tol=1e-10, abs_tol=source_precision):
            raise ValueError(f"Source context denominator disagrees for {row['form']}")
    ordered = sorted(rows, key=lambda row: (-row["count"], row["sourceRow"]))
    consumed = cumulative = 0
    for _, tied_iter in itertools.groupby(ordered, key=lambda row: row["count"]):
        tied = list(tied_iter)
        cumulative += sum(row["count"] for row in tied)
        for row in tied:
            row.update(rank=consumed + 1, perMillion=round(row["count"] / total * 1_000_000, 8),
                       percent=round(row["count"] / total * 100, 10),
                       cumulativePercent=round(cumulative / total * 100, 8),
                       contextPercent=round(row["contextCount"] / contexts * 100, 8))
        consumed += len(tied)
    return ordered


def parse_subtlex(raw: bytes, level: str) -> tuple[list[dict], int, int]:
    lines = raw.decode("gb18030").splitlines()
    prelude = list(csv.reader(lines[:2], delimiter="\t"))
    total = integer(prelude[0][0].split(": ")[1].replace(",", ""))
    contexts = integer(prelude[1][0].split(": ")[1].replace(",", ""))
    prefix, form_key = ("CHR", "Character") if level == "characters" else ("W", "Word")
    rows = [{"form": row[form_key], "count": integer(row[f"{prefix}Count"]),
             "contextCount": integer(row[f"{prefix}-CD"]), "sourceRow": i + 1,
             "sourcePerMillion": float(row[f"{prefix}/million"]),
             "sourceContextPercent": float(row[f"{prefix}-CD%"])}
            for i, row in enumerate(csv.DictReader(lines[2:], delimiter="\t"))]
    return rank_rows(rows, total, contexts, 0.005001), total, contexts


def parse_chipola(raw: bytes, level: str, contexts: int) -> tuple[list[dict], int, int]:
    form_key = "charform" if level == "characters" else "wordform"
    rows = [{"form": row[form_key], "count": integer(row["frequency"]),
             "contextCount": integer(row["CD_N"]), "sourceRow": i + 1,
             "sourcePerMillion": float(row["perMILL"]),
             # Chipola's column is a fraction (0..1), despite its name.
             "sourceContextPercent": float(row["CD_percent"]) * 100}
            for i, row in enumerate(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))]
    total = sum(row["count"] for row in rows)
    return rank_rows(rows, total, contexts, 1e-7), total, contexts


def statistics(rows: list[dict], total: int, contexts: int) -> dict:
    thresholds = {}
    for n in THRESHOLDS:
        included = [row for row in rows if row["rank"] <= n]
        thresholds[str(n)] = {"typesIncludingTies": len(included),
                             "cumulativePercent": round(sum(row["count"] for row in included) / total * 100, 8)}
    count_groups = [list(group) for _, group in itertools.groupby(rows, key=lambda row: row["count"])]
    return {"types": len(rows), "tokenDenominator": total, "listedTokenCount": sum(row["count"] for row in rows),
            "listedTokenPercent": round(sum(row["count"] for row in rows) / total * 100, 8),
            "contextDenominator": contexts, "maxRank": max(row["rank"] for row in rows),
            "tiedCountGroups": sum(len(group) > 1 for group in count_groups),
            "topRankCoverage": thresholds, "top20": rows[:20]}


def read_app() -> tuple[list[dict], list[dict], dict, dict]:
    """Read exact catalogue rows and vocabulary parts, without rewriting either."""
    chars = json.loads((ROOT / "public/data/characters.json").read_bytes())["characters"]
    characters = [{"id": f"Characters:{r[0]}", "form": r[0], "script": r[4] if len(r) > 4 else None, "catalogRow": i + 1} for i, r in enumerate(chars)]
    vocab_dir = ROOT / "src/data/vocabulary"
    index = json.loads((vocab_dir / "index.json").read_bytes())
    words = []
    input_hashes = {"public/data/characters.json": sha256((ROOT / "public/data/characters.json").read_bytes()),
                    "src/data/vocabulary/index.json": sha256((vocab_dir / "index.json").read_bytes())}
    for part in index["parts"]:
        path = vocab_dir / part
        if path.parent != vocab_dir or path.suffix != ".json":
            raise ValueError("Unexpected vocabulary part path")
        raw = path.read_bytes()
        input_hashes[path.relative_to(ROOT).as_posix()] = sha256(raw)
        for word in json.loads(raw):
            if word.get("entryKind") != "word":
                continue
            for field in ("simplified", "traditional"):
                if word.get(field):
                    words.append({"id": word["id"], "form": word[field], "formField": field,
                                  "hskLevel": word.get("hskLevel")})
    path = ROOT / "public/data/usage-order.json"
    baseline = json.loads(path.read_bytes())
    input_hashes[path.relative_to(ROOT).as_posix()] = sha256(path.read_bytes())
    return characters, words, baseline, input_hashes


def comparison(forms: set[str], indexes: dict, baseline: dict | None = None) -> list[dict]:
    result = []
    jun = baseline["scopes"]["all"] if baseline else None
    for form in sorted(forms):
        row = {"form": form}
        if jun:
            row["junDaRank"] = jun["characters"].get(form)
            percent = jun["individual"]["characters"].get(form)
            row["junDaPerMillion"] = round(percent * 10_000, 8) if percent is not None else None
        for source in SOURCES:
            found = indexes[source].get(form)
            for key in ("rank", "count", "perMillion", "cumulativePercent", "contextPercent"):
                row[source + key[0].upper() + key[1:]] = found[key] if found else None
            if jun:
                row[source + "RankGainVsJunDa"] = row["junDaRank"] - found["rank"] if found and row["junDaRank"] else None
                row[source + "RateRatioVsJunDa"] = round(found["perMillion"] / row["junDaPerMillion"], 6) if found and row["junDaPerMillion"] else None
        result.append(row)
    return result


def load_source_snapshot() -> tuple[bytes, dict, dict[str, bytes]]:
    """Verify preserved archive bindings before either reports or runtime import."""
    manifest_raw = (INPUT / "sources.json").read_bytes()
    manifest = json.loads(manifest_raw)
    if manifest["sources"] != SOURCES:
        raise ValueError("Source attribution metadata changed; rebuild the reviewed manifest")
    required = {filename for archive in ARCHIVES for filename in archive["members"].values()}
    if set(manifest["files"]) != required:
        raise ValueError("Incomplete source manifest")
    source_bytes = {}
    for archive in ARCHIVES:
        for member, filename in archive["members"].items():
            bound = manifest["files"][filename]
            raw = (INPUT / filename).read_bytes()
            if (bound["archiveSha256"] != archive["sha256"] or bound["archiveMember"] != member
                    or bound["archiveUrl"] != archive["url"] or bound["source"] != archive["source"]
                    or bound["sha256"] != sha256(raw) or bound["bytes"] != len(raw)):
                raise ValueError(f"Source checksum or archive binding changed: {filename}")
            source_bytes[filename] = raw
    return manifest_raw, manifest, source_bytes


def generate() -> dict[str, bytes]:
    manifest_raw, manifest, source_bytes = load_source_snapshot()
    chip_contexts = len(list(csv.DictReader(io.StringIO(source_bytes["chipola-texts.csv"].decode("utf-8-sig")))))
    tables = {}
    summary = {"schemaVersion": 1, "snapshotDate": manifest["snapshotDate"],
               "sourceManifestSha256": sha256(manifest_raw), "sources": SOURCES,
               "method": {"rank": "Descending token count, competition ranks (1, 2, 2, 4); source-row order within ties.",
                          "cumulative": "All corpus tokens through the entire tied count group, divided by the full source token denominator.",
                          "identity": "Exact written forms only. No script conversion, Unicode normalization, reading-specific inference, character-to-word aggregation, or cross-source blending.",
                          "missing": "Null/empty CSV cell means absent from that source table, not a measured zero.",
                          "contexts": "SUBTLEX: films/TV episodes. Chipola: transcript rows in Chipola_text.csv. Context percentages are not token frequencies.",
                          "wordUnits": "Each source's recorded word segmentation; word ranks are not directly interchangeable across tokenizers.",
                          "baseline": "Jun Da all-forms source ranks/percentages, unchanged; no spoken component/radical exposure is derived."},
               "datasets": {}, "warnings": [
                   "Chipola's paper abstract reports 41.7 million characters. The downloaded character table sums to 46,679,524; its supplied perMILL values agree with that sum. Use the table denominator, not the abstract estimate.",
                   "Chipola_char.csv is not sorted by numeric frequency. Source row positions are not character ranks.",
                   "Subtitles and podcasts approximate spoken exposure; neither is a representative sample of all spontaneous conversation.",
                   "Complete word rankings remain offline; exact vocabulary word matches are separately exported to public/data/word-frequency.json. Character ranks are imported into usage-order.json. Source reuse notices remain attached and do not assert additional permissions."]}
    outputs = {}
    for source in SOURCES:
        for level in ("characters", "words"):
            name = f"{source}-{level}"
            if source == "subtlex":
                rows, total, contexts = parse_subtlex(source_bytes[name + ".tsv"], level)
            else:
                rows, total, contexts = parse_chipola(source_bytes[name + ".csv"], level, chip_contexts)
            if len(rows) != EXPECTED_TYPES[(source, level)]:
                raise ValueError(f"Unexpected type count in {name}: {len(rows)}")
            if level == "characters" and any(len(row["form"]) != 1 for row in rows):
                raise ValueError(f"Non-character identity in {name}")
            tables[name] = rows
            outputs[name + ".csv"] = csv_bytes(rows, FIELDS)
            summary["datasets"][name] = statistics(rows, total, contexts)
    chars, words, baseline, hashes = read_app()
    summary["applicationInputSha256"] = hashes
    comparisons = {}
    for level, records in (("characters", chars), ("words", words)):
        indexes = {s: {r["form"]: r for r in tables[f"{s}-{level}"]} for s in SOURCES}
        forms = {r["form"] for r in records}
        # Comparison exports cover the union of both full source tables, plus all
        # exact application forms. No absence is silently removed by an inner join.
        union = forms | set(indexes["subtlex"]) | set(indexes["chipola"])
        if level == "characters":
            union |= set(baseline["scopes"]["all"]["characters"])
        compared = comparison(union, indexes, baseline if level == "characters" else None)
        comparisons[level] = {r["form"]: r for r in compared}
        outputs[f"{level}-comparison.csv"] = csv_bytes(compared, list(compared[0]))
        # An application binding is a separate exact record row, so homographs and
        # duplicate headwords retain IDs without multiplying token coverage.
        bindings = [{**record, **comparisons[level][record["form"]]} for record in records]
        outputs[f"application-{level}.csv"] = csv_bytes(bindings, list(bindings[0]))
        coverage = {}
        for source in SOURCES:
            matched = forms & set(indexes[source])
            total = summary["datasets"][f"{source}-{level}"]["tokenDenominator"]
            coverage[source] = {"exactFormMatches": len(matched), "unmatchedForms": len(forms - matched),
                                "matchedRecordIds": len({r["id"] for r in records if r["form"] in matched}),
                                "corpusTokenCoveragePercent": round(sum(indexes[source][f]["count"] for f in matched) / total * 100, 8)}
        summary.setdefault("applicationCoverage", {})[level] = {"recordIds": len({r["id"] for r in records}),
            "uniqueExactForms": len(forms), "bindingRows": len(bindings), "sources": coverage}
        summary.setdefault("examples", {})[level] = [comparisons[level][f] for f in EXAMPLES if f in comparisons[level]]
    summary["outputFiles"] = {name: {"sha256": sha256(raw), "bytes": len(raw)} for name, raw in outputs.items()}
    outputs["stats.json"] = json_bytes(summary)
    outputs["comparison.md"] = report(summary, comparisons)
    return outputs


def report(summary: dict, comparisons: dict) -> bytes:
    lines = ["# Spoken-frequency dataset comparison", "", f"Source snapshot: {summary['snapshotDate']}. Offline analysis; character data is also available in usage-order.json and exact vocabulary word matches in word-frequency.json. These data imports do not implement frontend behavior.", "",
             "Both sources provide **character and word tables**. Character counts include occurrences inside words; word counts follow each source's segmentation. Never use one as the other.", "",
             "## Corpus statistics", "", "| Source | Level | Types | Token denominator | Contexts |", "| --- | --- | ---: | ---: | ---: |"]
    for key, stats in summary["datasets"].items():
        source, level = key.split("-")
        lines.append(f"| {SOURCES[source]['name']} | {level} | {stats['types']:,} | {stats['tokenDenominator']:,} | {stats['contextDenominator']:,} |")
    sha = comparisons["characters"]["啥"]
    lines += ["", "## 啥: exact character comparison", "", "| Source | Rank | Per million characters | Contexts containing it |", "| --- | ---: | ---: | ---: |",
              f"| Current Jun Da | {sha['junDaRank']:,} | {sha['junDaPerMillion']:.2f} | Not recorded here |"]
    for source in SOURCES:
        lines.append(f"| {SOURCES[source]['name']} | {sha[source + 'Rank']:,} | {sha[source + 'PerMillion']:.2f} | {sha[source + 'ContextPercent']:.2f}% |")
    lines += ["", "## Selected word comparisons", "", "Ranks here are among words, not characters. Empty/missing measurements are shown as —.", "",
              "| Word | SUBTLEX rank | SUBTLEX per million words | Chipola rank | Chipola per million words |", "| --- | ---: | ---: | ---: | ---: |"]
    def cell(value, places=0):
        return "—" if value is None else f"{value:,.{places}f}"
    for form in EXAMPLES:
        row = comparisons["words"].get(form)
        if row:
            lines.append(f"| {form} | {cell(row['subtlexRank'])} | {cell(row['subtlexPerMillion'], 2)} | {cell(row['chipolaRank'])} | {cell(row['chipolaPerMillion'], 2)} |")
    lines += ["", "## Cumulative corpus coverage", "", "Includes every type tied at the cutoff. These percentages use each source's full corpus, independently of application matching.", "",
              "| Source / level | Top 100 | Top 500 | Top 1,000 | Top 2,000 | Top 5,000 |", "| --- | ---: | ---: | ---: | ---: | ---: |"]
    for key, stats in summary["datasets"].items():
        values = " | ".join(f"{stats['topRankCoverage'][str(n)]['cumulativePercent']:.4f}%" for n in [100, 500, 1000, 2000, 5000])
        lines.append(f"| {key} | {values} |")
    lines += ["", "## Exact application coverage", "", "Character bindings refer to raw Characters catalogue rows; pure component presentation is outside this audit. Vocabulary bindings include only explicit entryKind=word records and their recorded simplified/traditional fields. No variant spellings are manufactured. Coverage counts each written form once even when several record IDs share it.", "",
              "| Level | Unique app forms | Source | Exact matched forms | Matched record IDs | Corpus token coverage |", "| --- | ---: | --- | ---: | ---: | ---: |"]
    for level, coverage in summary["applicationCoverage"].items():
        for source, stats in coverage["sources"].items():
            lines.append(f"| {level} | {coverage['uniqueExactForms']:,} | {SOURCES[source]['name']} | {stats['exactFormMatches']:,} | {stats['matchedRecordIds']:,} | {stats['corpusTokenCoveragePercent']:.6f}% |")
    lines += ["", "## Method and limitations", ""]
    lines.extend(f"- **{key}:** {value}" for key, value in summary["method"].items())
    lines.extend(f"- {warning}" for warning in summary["warnings"])
    lines += ["", "SUBTLEX context counts refer to 6,243 films/episodes; Chipola counts refer to 5,175 transcript rows. Their context percentages describe different sampling units and should not be pooled.", "",
              "The existing public/data/usage-order.json exposes characterFrequencySources.written, .subtlex and .chipola for future frontend integration. The character rate ratio against Jun Da is descriptive of these corpora, not a universal spoken-importance score. Missing forms remain unranked, not zero-frequency. Do not derive spoken component/radical ranks without a separately validated exposure calculation.", "",
              "## Provenance and reuse", ""]
    for source in SOURCES.values():
        lines += [f"- [{source['name']}]({source['url']}): {source['attribution']} [Publication]({source['publication']}). {source['reuseStatus']}"]
    lines += ["", "The source manifest binds exact extracted member bytes to checksummed upstream archives. Chipola's GitHub README points to Releases, but no releases were present when checked; the preserved snapshot comes from OSF.", "",
              "## Outputs and reproduction", "", "See [README.md](README.md) for all CSV columns and file purposes. [stats.json](stats.json) contains complete top-rank coverage, examples, application coverage, source notices, input checksums and output checksums.", "",
              "```sh", "python scripts/build-spoken-frequency.py --write", "python scripts/build-spoken-frequency.py --check", "python scripts/build-spoken-frequency.test.py", "```", ""]
    return "\n".join(lines).encode("utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", help="Acquire and verify pinned upstream archive members")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.download:
        if args.check:
            parser.error("--check is offline; use --download --write to acquire inputs")
        download()
    outputs = generate()
    if args.write:
        OUTPUT.mkdir(parents=True, exist_ok=True)
        for filename, raw in outputs.items():
            (OUTPUT / filename).write_bytes(raw)
        print(f"Wrote {len(outputs)} offline ranking/report files to {OUTPUT}")
    else:
        stale = [name for name, raw in outputs.items() if not (OUTPUT / name).exists() or (OUTPUT / name).read_bytes() != raw]
        if stale:
            raise SystemExit("Stale or missing outputs: " + ", ".join(stale))
        print(f"Verified {len(outputs)} ranking/report files and all source checksums (offline)")


if __name__ == "__main__":
    main()
