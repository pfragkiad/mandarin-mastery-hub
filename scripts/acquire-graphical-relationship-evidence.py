"""Extract exact evidence lines for the complete graphical inventory.

Provide original Unihan 17 and the pinned BabelStone IDS files with --unihan and
--babelstone. No network request or runtime mutation is made. Original line bytes
(including line endings), archive/member hashes and dictionary notices are kept.
"""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = "importer/data/components/graphical-reference-evidence.json"
UNIHAN_SHA = "f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e"
IDS_SHA = "cc2a0a97e6a51ed6ebe59870ef2af66e83f3c3c27387d79b4441bb2d791d78b1"


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def extract(unihan_path, ids_path):
    audit = read("reports/graphical-relationships-audit.json")
    ids = {x["id"] for x in audit["inventory"]} | {x["id"] for x in audit["browserIndexDifferences"]}
    parts = {chr(int(key.split(":")[1], 16)) for key in ids if key.startswith("Unicode:")}
    parents = {g for x in audit["inventory"] for g in x["parents"]}
    for difference in audit["browserIndexDifferences"]:
        parents.update(difference["indexOnly"])
    # Also retain dictionary assignments for radical headings using these parts.
    parents.update(row[0] for row in read("public/data/radicals.json")["radicals"])
    raw_unihan = unihan_path.read_bytes()
    raw_ids = ids_path.read_bytes()
    if sha(raw_unihan) != UNIHAN_SHA or sha(raw_ids) != IDS_SHA:
        raise ValueError("Original Unicode/BabelStone source checksum mismatch")
    fields = {g: [] for g in sorted(parts, key=ord)}
    radical_fields = {}
    sources = {}
    with zipfile.ZipFile(unihan_path) as archive:
        for member in ["Unihan_Readings.txt", "Unihan_Variants.txt", "Unihan_IRGSources.txt"]:
            raw = archive.read(member)
            sources[member] = {"sha256": sha(raw), "bytes": len(raw),
                               "header": "".join(line for line in raw.decode("utf-8").splitlines(True) if line.startswith("#"))}
            for number, line in enumerate(raw.decode("utf-8").splitlines(True), 1):
                columns = line.rstrip("\r\n").split("\t")
                if len(columns) != 3 or not columns[0].startswith("U+"):
                    continue
                glyph = chr(int(columns[0][2:], 16))
                prop, value = columns[1:]
                selected = (member == "Unihan_Readings.txt" and prop == "kDefinition"
                            or member == "Unihan_Variants.txt"
                            or member == "Unihan_IRGSources.txt" and prop == "kRSUnicode")
                record = {"member": member, "lineNumber": number, "rawLine": line,
                          "lineSha256": sha(line.encode("utf-8")), "field": prop, "value": value}
                if glyph in parts and selected:
                    fields[glyph].append(record)
                if glyph in parents and prop == "kRSUnicode":
                    radical_fields[glyph] = record
    standalone = {}
    for number, line in enumerate(raw_ids.decode("utf-8-sig").splitlines(True), 1):
        columns = line.rstrip("\r\n").split("\t")
        if len(columns) >= 3 and columns[1] in parts and columns[0].startswith("U+"):
            standalone[columns[1]] = {"lineNumber": number, "rawLine": line,
                                     "lineSha256": sha(line.encode("utf-8")), "sourceCells": columns[2:]}
    cedict_path = "importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz"
    cedict_raw = (ROOT / cedict_path).read_bytes()
    cedict_text = gzip.decompress(cedict_raw).decode("utf-8")
    dictionary = {}
    for number, line in enumerate(cedict_text.splitlines(True), 1):
        columns = line.split(" ", 2)
        if line.startswith("#") or len(columns) != 3:
            continue
        for glyph in set(columns[:2]) & parts:
            dictionary.setdefault(glyph, []).append({"lineNumber": number, "rawLine": line,
                                                    "lineSha256": sha(line.encode("utf-8"))})
    return {
        "schemaVersion": 1,
        "captureMethod": "Selected unmodified UTF-8 lines with original line endings from checksum-verified sources; absent fields remain absent.",
        "policy": "Standalone definitions, variant records, graphical structures and parent dictionary radicals remain separate; no inherited pronunciation, historical identity or geometry is approved.",
        "unihan": {"version": "17.0.0", "sourceUrl": "https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip",
                   "sha256": sha(raw_unihan), "bytes": len(raw_unihan), "members": sources,
                   "componentFields": fields, "parentRadicalFields": dict(sorted(radical_fields.items()))},
        "babelstone": {"sourceUrl": "https://www.babelstone.co.uk/CJK/IDS.TXT", "sha256": sha(raw_ids),
                       "bytes": len(raw_ids), "header": raw_ids.decode("utf-8-sig").split("\nU+")[0],
                       "standaloneRecords": standalone},
        "cedict": {"sourceFile": cedict_path, "sha256": sha(cedict_raw),
                   "sourceUrl": "https://www.mdbg.net/chinese/dictionary?page=cedict", "license": "CC BY-SA 4.0",
                   "header": "".join(line for line in cedict_text.splitlines(True) if line.startswith("#")),
                   "entries": dictionary},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--unihan", type=Path, required=True)
    parser.add_argument("--babelstone", type=Path, required=True)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    result = extract(args.unihan, args.babelstone)
    text = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.write:
        (ROOT / OUTPUT).write_text(text, encoding="utf-8", newline="\n")
    elif (ROOT / OUTPUT).read_text(encoding="utf-8") != text:
        raise SystemExit("Graphical source evidence is out of date")
    print(f"Exact evidence extracted for {len(result['unihan']['componentFields'])} Unicode parts")


if __name__ == "__main__":
    main()
