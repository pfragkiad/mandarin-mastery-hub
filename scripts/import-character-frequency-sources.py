"""Add three character-frequency sources to the existing usage-order.json.

The legacy written scopes and component/radical statistics stay intact. This is
data preparation only: no UI, routing, catalogue records or vocabulary changes.
"""
from __future__ import annotations

import argparse
import copy
import csv
import importlib.util
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/data/usage-order.json"
SOURCE_KEY = "characterFrequencySources"
spec = importlib.util.spec_from_file_location("spoken_frequency_builder", Path(__file__).with_name("build-spoken-frequency.py"))
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


def written_source(usage: dict) -> dict:
    """Mirror exact legacy all-form measurements; absent counts remain null.

    Legacy scope maps still determine written scope eligibility. The new view
    uses their recorded all-form source ranks, never positions in this dictionary.
    """
    scope = usage["scopes"]["all"]
    individual = scope.get("individual", {}).get("characters", {})
    cumulative = scope.get("cumulative", {}).get("characters", {})
    return {
        "label": "Written", "unit": "character", "source": copy.deepcopy(usage["source"]),
        "method": {
            "rank": "Exact Jun Da source ranks from scopes.all.characters; not recomputed.",
            "percent": "Exact character token percentages from scopes.all.individual.characters.",
            "scope": "All recorded written forms. Legacy scopes still govern all/simplified eligibility.",
            "missing": "Absent glyph or null metric is unavailable, not zero.",
        },
        "statistics": {
            "rankedTypes": len(scope["characters"]),
            "maxRank": max(scope["characters"].values(), default=0),
            "tokenDenominator": None, "contextDenominator": None,
            "groupCumulative": copy.deepcopy(scope.get("groupCumulative", {}).get("characters", {})),
            "note": "Counts and full corpus denominators are not recorded in the existing written sidecar. rankedTypes counts its recorded forms, not all Jun Da corpus types.",
        },
        "characters": {
            glyph: {"rank": rank, "count": None,
                    "perMillion": individual[glyph] * 10_000 if glyph in individual else None,
                    "percent": individual.get(glyph), "cumulativePercent": cumulative.get(glyph),
                    "contextCount": None, "contextPercent": None}
            for glyph, rank in scope["characters"].items()
        },
    }


def preserve_character_sources(previous: dict, replacement: dict) -> dict:
    """Base written reimports retain independent spoken tables and refresh written."""
    if SOURCE_KEY in previous:
        replacement[SOURCE_KEY] = copy.deepcopy(previous[SOURCE_KEY])
        replacement[SOURCE_KEY]["written"] = written_source(replacement)
    return replacement


def augment_usage_order(usage: dict) -> dict:
    manifest_raw, manifest, raw = builder.load_source_snapshot()
    contexts = len(list(csv.DictReader(io.StringIO(raw["chipola-texts.csv"].decode("utf-8-sig")))))
    sources = {"written": written_source(usage)}
    for source in ("subtlex", "chipola"):
        filename = f"{source}-characters" + (".tsv" if source == "subtlex" else ".csv")
        rows, total, context_total = (builder.parse_subtlex(raw[filename], "characters") if source == "subtlex"
                                      else builder.parse_chipola(raw[filename], "characters", contexts))
        if len(rows) != builder.EXPECTED_TYPES[(source, "characters")] or any(len(row["form"]) != 1 for row in rows):
            raise ValueError(f"Invalid exact character table: {source}")
        stats = builder.statistics(rows, total, context_total)
        # Match the existing rank-group boundaries without inventing scope-specific
        # ranks or dividing corpus shares by the current catalogue subset.
        boundaries = [(1, 100), (101, 300), (301, 500), (501, 1000),
                      (1001, 2000), (2001, 3500), (3501, 5000), (5001, 9933)]
        stats["groupCumulative"] = {
            f"{lo}-{hi}": round(sum(row["count"] for row in rows if row["rank"] <= hi) / total * 100, 8)
            for lo, hi in boundaries
        }
        sources[source] = {
            "label": "SUBTLEX" if source == "subtlex" else "Chipola", "unit": "character",
            "source": copy.deepcopy(manifest["sources"][source]),
            "provenance": {"snapshotDate": manifest["snapshotDate"],
                           "sourceManifestSha256": builder.sha256(manifest_raw),
                           "characterFile": copy.deepcopy(manifest["files"][filename]),
                           **({"contextFile": copy.deepcopy(manifest["files"]["chipola-texts.csv"])} if source == "chipola" else {})},
            "method": {
                "rank": "Descending numeric character count; competition ties (1,2,2,4).",
                "percent": "count / full source character token denominator * 100.",
                "cumulative": "Corpus token share through the entire tied count group.",
                "scope": "Exact source characters, including occurrences inside words. Script filtering does not recompute ranks or corpus percentages.",
                "identity": "Exact glyph only; no normalization, script conversion, reading/sense split or word-rank substitution.",
                "missing": "Absent glyph or null metric is unavailable, not zero; never fall back to another source.",
                "contexts": "Distinct films/TV episodes." if source == "subtlex" else "Distinct podcast transcript rows; original CD_percent fraction converted to percent.",
                **({"denominatorNote": "Character table counts sum to 46,679,524 and supplied perMILL agrees. The paper abstract's 41.7 million estimate differs and is not used."} if source == "chipola" else {}),
            },
            "statistics": stats,
            "characters": {row["form"]: {key: row[key] for key in builder.FIELDS if key != "form"} for row in rows},
        }
    result = copy.deepcopy(usage)
    result[SOURCE_KEY] = sources
    return result


def encode(usage: dict) -> bytes:
    return (json.dumps(usage, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n").encode("utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    original = OUTPUT.read_bytes()
    generated = encode(augment_usage_order(json.loads(original)))
    if args.write:
        OUTPUT.write_bytes(generated)
        print("Updated usage-order.json: Written, SUBTLEX and Chipola character frequencies; legacy measurements preserved")
    elif original != generated:
        raise SystemExit("Stale character frequency sources: run python scripts/import-character-frequency-sources.py --write")
    else:
        print("Verified all three character frequency sources and source checksums (offline)")


if __name__ == "__main__":
    main()
