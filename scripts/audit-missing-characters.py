"""Audit exact CC-CEDICT Han headwords absent from the selectable Characters library.

Writes reports only. Recorded source headwords, textual mentions, graphical parts,
family forms and corpus measurements remain separate; none authorizes an import.
Run the catalogue ID exporter with --check before this script.
"""
import argparse
import csv
import gzip
import hashlib
import io
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PREFIX = "reports/missing-character-usage"
DICTIONARY = "importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz"
INITIAL_FILES = [
    "catalog.json", "characters.json", "radicals.json", "components.json",
    "radical-identities.json", "radical-strokes.json", "usage-order.json",
    "character-variants-v1.4.0.json", "strokes.json",
    "character-meaning-normalizations.json", "translation-sense-leads.json",
]
LABELS = {
    "etymology_headword": "Own Howell/Shuowen source headword in shipped shards",
    "etymology_routed_headword": "Source-only headword routed by the etymology index",
    "etymology_original_mention": "Mention in original Howell/Shuowen text",
    "etymology_translation_mention": "Mention in a Shuowen English draft",
    "etymology_displayed_original_mention": "Mention in original notes of a navigable etymology headword",
    "etymology_displayed_translation_mention": "Mention in an English draft of a navigable etymology headword",
    "etymology_related_form": "Recorded related-form suggestion",
    "hanzi_decomposition_part": "Exact part in a recorded Make Me a Hanzi tree",
    "babelstone_g_part": "Exact token in an exported current direct-G tree",
    "vocabulary_headword": "Character in a Vocabulary word/phrase headword",
    "vocabulary_example": "Character in a Vocabulary example's Chinese text",
    "vocabulary_note": "Mention in Vocabulary meanings/notes",
    "idiom_headword": "Character in an Idioms headword",
    "lesson_content": "Occurrence in an active lesson JSON string",
    "sentence_content": "Occurrence in supplemental character sentence text",
    "catalogue_meaning_mention": "Mention in recorded/reviewed catalogue meanings",
    "script_association": "Occurrence in runtime script-association data",
    "radical_family_form": "Exact recorded radical family form or alias",
    "babelstone_table_mention": "Mention in numbered-component source descriptions",
    "other_app_data": "Occurrence in other small src/data JSON content",
}
# These are references in app content, not merely a shipped unused source headword.
REFERENCE_CATEGORIES = set(LABELS) - {
    "etymology_headword", "etymology_original_mention", "etymology_translation_mention"}
PRIORITY_CATEGORIES = {"vocabulary_headword", "vocabulary_example", "idiom_headword",
                       "lesson_content", "sentence_content", "babelstone_g_part",
                       "etymology_routed_headword"}


def han(glyph):
    return len(glyph) == 1 and unicodedata.name(glyph, "").startswith(
        ("CJK UNIFIED IDEOGRAPH-", "CJK COMPATIBILITY IDEOGRAPH-"))


def pointer(value):
    return str(value).replace("~", "~0").replace("/", "~1")


def tree_encoding(node):
    """The existing browser treeEncoding format; never infer or reorder parts."""
    if node is None:
        return None
    if node.get("children"):
        return [node["glyph"], *[tree_encoding(child) for child in node["children"]]]
    return None if node["glyph"] in {"?", "？"} else node["glyph"]


def strings(value, path="", include_keys=False):
    """Yield JSON pointers; skip URL/media/source metadata, not learner prose."""
    if isinstance(value, str):
        if not value.startswith(("http://", "https://", "/__l5e/", "data:")):
            yield path, value
    elif isinstance(value, list):
        for i, item in enumerate(value):
            yield from strings(item, f"{path}/{i}", include_keys)
    elif isinstance(value, dict):
        for key, item in value.items():
            child = f"{path}/{pointer(key)}"
            if include_keys:
                yield child + "/@key", key
            if key not in {"source", "sources", "sourceRecord", "sourceUrl", "url", "audio",
                           "provenance", "binding", "tokens", "dataset_metadata", "inputs"}:
                yield from strings(item, child, include_keys)


def build():
    inputs = {"scripts/audit-missing-characters.py": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}

    def read(name):
        raw = (ROOT / name).read_bytes()
        inputs[name] = hashlib.sha256(raw).hexdigest()
        return json.loads(raw)

    archive = (ROOT / DICTIONARY).read_bytes()
    inputs[DICTIONARY] = hashlib.sha256(archive).hexdigest()
    dictionary = defaultdict(list)
    for number, line in enumerate(gzip.decompress(archive).decode("utf8").splitlines(), 1):
        if not line or line.startswith("#"):
            continue
        match = re.fullmatch(r"(\S+) (\S+) \[([^]]+)\] /(.+)/", line)
        if not match:
            raise ValueError(f"Unsupported CC-CEDICT row {number}")
        traditional, simplified, reading, gloss = match.groups()
        for glyph in set((traditional, simplified)):
            if han(glyph):
                dictionary[glyph].append({"line": number, "traditional": traditional,
                                          "simplified": simplified, "reading": reading, "gloss": gloss})
    selected = set(read("public/data/catalog_ids.json")["characters"])
    sections = {kind: {r[0] for r in read(f"public/data/{kind}.json")[kind]}
                for kind in ("characters", "components", "radicals", "strokes")}
    stored = set().union(*sections.values())
    missing = set(dictionary) - selected
    absent = missing - stored
    evidence = {glyph: defaultdict(dict) for glyph in missing}

    def exact(glyph, category, file, field, text):
        if glyph in missing:
            # One field counts once even when the same character repeats in it.
            evidence[glyph][category][(file, field)] = {"file": file, "pointer": field, "text": text[:240]}

    def mention(text, category, file, field):
        for glyph in set(text) & missing:
            at = text.index(glyph)
            excerpt = text[max(0, at - 70):at + 120]
            exact(glyph, category, file, field, excerpt)

    def scan(value, category, file, path="", include_keys=False):
        for field, text in strings(value, path, include_keys):
            mention(text, category, file, field)

    catalog = read("public/data/catalog.json")

    def tree(node, owner, path):
        glyph = node.get("glyph", "")
        exact(glyph, "hanzi_decomposition_part", "public/data/catalog.json", path + "/glyph", owner)
        for i, child in enumerate(node.get("children", [])):
            tree(child, owner, f"{path}/children/{i}")

    for owner, node in catalog["trees"].items():
        tree(node, owner, f"/trees/{pointer(owner)}")
    for kind in sections:
        file = f"public/data/{kind}.json"
        for i, row in enumerate(read(file)[kind]):
            mention(row[2], "catalogue_meaning_mention", file, f"/{kind}/{i}/2")
    scan(catalog.get("readingMeanings", {}), "catalogue_meaning_mention", "public/data/catalog.json", "/readingMeanings")

    index_file = "public/data/etymology/index.json"
    index = read(index_file)
    navigable_etymology = {target["glyph"] for record_id, target in index["records"].items()
                          if record_id.startswith("Characters:") and target["status"] == "exact-headword"
                          and target["glyph"] in selected} | set(index.get("sourceHeadwords", {}))
    for glyph, file in index.get("sourceHeadwords", {}).items():
        exact(glyph, "etymology_routed_headword", index_file, f"/sourceHeadwords/{pointer(glyph)}", file)
    for shard in sorted(index["shards"]):
        file = "public/data/etymology/" + shard
        data = read(file)
        raw = (ROOT / file).read_bytes()
        assert len(raw) == index["shards"][shard]["bytes"]
        assert inputs[file] == index["shards"][shard]["sha256"], file
        for glyph, item in data["characters"].items():
            base = f"/characters/{pointer(glyph)}"
            for i, entry in enumerate(item["entries"]):
                path = f"{base}/entries/{i}"
                assert entry["headword"] == glyph
                exact(glyph, "etymology_headword", file, path + "/headword", entry["id"])
                mention(entry["text"], "etymology_original_mention", file, path + "/text")
                mention(entry.get("translation", {}).get("text", ""), "etymology_translation_mention", file, path + "/translation/text")
                if glyph in navigable_etymology:
                    mention(entry["text"], "etymology_displayed_original_mention", file, path + "/text")
                    mention(entry.get("translation", {}).get("text", ""), "etymology_displayed_translation_mention", file, path + "/translation/text")
            for i, related in enumerate(item["relatedFormSuggestions"]):
                exact(related["glyph"], "etymology_related_form", file,
                      f"{base}/relatedFormSuggestions/{i}/glyph", f"owner {glyph}")
            structure = item.get("babelstone")
            if structure and structure["status"] == "current":
                assert structure["currentTreeChecksum"] == structure["recordedTreeChecksum"]
                current = (json.dumps(tree_encoding(catalog["trees"].get(glyph)), ensure_ascii=False,
                                      separators=(",", ":")) + "\n").encode("utf8")
                assert hashlib.sha256(current).hexdigest() == structure["currentTreeChecksum"], glyph
                for i, alternative in enumerate(structure["alternatives"]):
                    if alternative["parseStatus"] != "parsed":
                        continue
                    for j, occurrence in enumerate(alternative["occurrences"]):
                        if occurrence["tokenKind"] == "exact-form":
                            exact(occurrence["token"], "babelstone_g_part", file,
                                  f"{base}/babelstone/alternatives/{i}/occurrences/{j}/token",
                                  f"owner {glyph}; {alternative['expression']}; qualifiers {alternative['qualifiers']}; path {occurrence['path']}")

    vocab_index = read("src/data/vocabulary/index.json")
    for part in vocab_index["parts"]:
        file = "src/data/vocabulary/" + part
        for i, entry in enumerate(read(file)):
            for field in ("simplified", "traditional"):
                mention(entry.get(field) or "", "vocabulary_headword", file, f"/{i}/{field}")
            scan(entry.get("meanings", []), "vocabulary_note", file, f"/{i}/meanings")
            for j, example in enumerate(entry.get("examples", [])):
                for field in ("simplified", "traditional", "hanzi", "chinese"):
                    mention(example.get(field) or "", "vocabulary_example", file, f"/{i}/examples/{j}/{field}")
                for field in ("english", "notes"):
                    mention(example.get(field) or "", "vocabulary_note", file, f"/{i}/examples/{j}/{field}")

    file = "public/data/idioms.json"
    for i, entry in enumerate(read(file)["entries"]):
        for field in ("hanzi", "traditional"):
            mention(entry.get(field) or "", "idiom_headword", file, f"/entries/{i}/{field}")
    summaries = read("src/data/study_lessons/lessons/lesson-summaries.json")
    for path in sorted(summaries["lessons"]):
        file = path.removeprefix("/")
        scan(read(file), "lesson_content", file)
    for file in ("public/data/character-tatoeba-examples.json", "public/data/character-hsk-examples.json"):
        for key, example in read(file)["examples"].items():
            # Source/provenance duplicates are deliberately excluded.
            scan({k: v for k, v in example.items() if k in {"sentence", "simplified", "traditional", "translation"}},
                 "sentence_content", file, f"/examples/{pointer(key)}")

    file = "public/data/character-variants-v1.4.0.json"
    scan(read(file), "script_association", file, include_keys=True)
    file = "public/data/radical-strokes.json"
    radical_data = read(file)
    for i, family in enumerate(radical_data["families"]):
        for j, form in enumerate(family["forms"]):
            for field, value in [("character", form["character"])]+[(f"aliases/{k}", a) for k, a in enumerate(form["aliases"])]:
                exact(value, "radical_family_form", file, f"/families/{i}/forms/{j}/{field}", f"family {family['id']}, form {form['key']}")
    file = "src/data/babelstone-components.json"
    scan(read(file)["components"], "babelstone_table_mention", file, "/components")
    for p in sorted((ROOT / "src/data").glob("*.json")) + sorted((ROOT / "src/data/pinyin").glob("*.json")):
        file = p.relative_to(ROOT).as_posix()
        if file != "src/data/babelstone-components.json":
            scan(read(file), "other_app_data", file, include_keys=True)

    usage = read("public/data/usage-order.json")["characterFrequencySources"]
    frequency_missing = set().union(*(set(source["characters"]) for source in usage.values())) - stored
    frequency_records = []
    for glyph in sorted(frequency_missing):
        frequency_records.append({"glyph": glyph, "codePoint": f"U+{ord(glyph):04X}",
                                  "hasCedictHeadword": glyph in dictionary,
                                  "dictionaryEntries": dictionary.get(glyph, []),
                                  "inOriginalPriorityGaps": bool(set(evidence.get(glyph, {})) & PRIORITY_CATEGORIES),
                                  "frequency": {key: source["characters"].get(glyph) for key, source in usage.items()}})
    frequency_summary = {
        "sources": {key: {"recordedForms": len(source["characters"]),
                          "missingCharactersTab": len(set(source["characters"]) - selected),
                          "absentAllSections": len(set(source["characters"]) - stored),
                          "absentWithCedictHeadword": len((set(source["characters"]) - stored) & set(dictionary))}
                    for key, source in usage.items()},
        "uniqueAbsentAllSections": len(frequency_missing),
        "absentWithCedictHeadword": sum(r["hasCedictHeadword"] for r in frequency_records),
        "absentWithoutCedictHeadword": sum(not r["hasCedictHeadword"] for r in frequency_records),
        "presentInBothSpokenSources": len((set(usage["subtlex"]["characters"]) & set(usage["chipola"]["characters"])) - stored),
        "note": "Written mirrors only the supplied existing Jun Da subset, not the complete upstream list. Spoken tables preserve all exact recorded source characters; competition ranks/ties are unchanged. Corpus occurrence does not establish Mandarin lexical identity. Forms without a CC-CEDICT headword were outside the original usage-audit universe; no absence of other app references is inferred."}
    read("public/data/hanzi-writer-data/manifest.json")
    # Geometry availability is checked by exact local filename, never another form.
    geometry_files = {p.stem for p in (ROOT / "public/data/hanzi-writer-data").glob("*.json") if p.stem != "manifest"}
    records = []
    for glyph in sorted(missing):
        categories = evidence[glyph]
        records.append({"glyph": glyph, "codePoint": f"U+{ord(glyph):04X}",
                        "absentFromAllSections": glyph in absent,
                        "presentSections": [kind for kind, glyphs in sections.items() if glyph in glyphs],
                        "dictionaryEntries": dictionary[glyph],
                        "appReference": bool(set(categories) & REFERENCE_CATEGORIES),
                        "priorityGap": bool(set(categories) & PRIORITY_CATEGORIES),
                        "evidence": {key: {"fields": len(values), "samples": list(values.values())[:5]}
                                     for key, values in sorted(categories.items())},
                        "frequency": {key: source["characters"].get(glyph) for key, source in usage.items()},
                        "hasExactHanziWriterFile": f"{ord(glyph):x}" in geometry_files})
    assert len(records) == len(missing) and len({r["glyph"] for r in records}) == len(missing)
    primary = [r for r in records if r["absentFromAllSections"]]
    category_counts = {key: sum(key in r["evidence"] for r in primary) for key in LABELS}
    referenced = [r for r in primary if r["appReference"]]
    initial = []
    for name in INITIAL_FILES:
        file = "public/data/" + name
        read(file)
        raw = (ROOT / file).read_bytes()
        initial.append({"file": file, "bytes": len(raw), "gzipBytes": len(gzip.compress(raw, mtime=0))})
    char_raw = (ROOT / "public/data/characters.json").read_bytes()
    # Mechanical size illustration: exact numeric CEDICT readings/glosses, no
    # chosen primary reading, script classification, provenance layer or geometry.
    sample_rows = [[r["glyph"], " / ".join(dict.fromkeys(e["reading"] for e in r["dictionaryEntries"])),
                    "; ".join(dict.fromkeys(e["gloss"] for e in r["dictionaryEntries"])), ""] for r in primary]
    expanded = json.loads(char_raw)
    expanded["characters"].extend(sample_rows)
    simulated = (json.dumps(expanded, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf8")
    current_compact = (json.dumps(json.loads(char_raw), ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf8")
    sizes = {"currentBytes": len(char_raw), "currentGzipBytes": len(gzip.compress(char_raw, mtime=0)),
             "currentCompactBytes": len(current_compact), "sampleExpandedCompactBytes": len(simulated),
             "sampleExpandedGzipBytes": len(gzip.compress(simulated, mtime=0)),
             "sampleAddedCompactBytes": len(simulated) - len(current_compact),
             "sampleAddedRows": len(sample_rows),
             "note": "Size illustration only, using numeric source readings and all source glosses. Not import-ready rows; excludes new provenance, reviewed meanings, trees and audio bindings. gzip sizes are local compression, not observed network transfers."}
    return {"schemaVersion": 1, "dictionarySnapshot": "2026-11-24",
            "dictionaryAttribution": {"name": "CC-CEDICT, MDBG and community contributors; based on CEDICT by Paul Denisowski",
                                      "url": "https://www.mdbg.net/chinese/dictionary?page=cedict",
                                      "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
                                      "scope": "Recorded CC-CEDICT readings/glosses and adaptations; other source material retains its own notices."},
            "inputs": dict(sorted(inputs.items())),
            "scope": {"dictionaryHanGlyphs": len(dictionary), "selectableCharacters": len(selected),
                      "missingCharactersTab": len(missing), "presentOtherSections": len(missing - absent),
                      "absentAllSections": len(absent), "absentWithAppReference": len(referenced),
                      "absentWithAnyEvidence": sum(bool(r["evidence"]) for r in primary),
                      "absentWithSourceHeadwordOnly": sum(set(r["evidence"]) == {"etymology_headword"} for r in primary),
                      "priorityGaps": sum(r["priorityGap"] for r in primary),
                      "categoryCounts": category_counts},
            "frequencyGaps": {"summary": frequency_summary, "records": frequency_records},
            "categoryLabels": LABELS, "initialCatalogueFiles": initial, "rowSizeIllustration": sizes,
            "records": records}


def render(report):
    scope = report["scope"]
    main = [r for r in report["records"] if r["absentFromAllSections"]]
    used = [r for r in main if r["appReference"]]
    headwords = [r for r in main if "etymology_headword" in r["evidence"]]
    lines = ["# Missing character usage audit", "",
             "Exact single-codepoint CJK unified/compatibility ideograph headwords in the pinned 2026-11-24 CC-CEDICT export; distinct script forms count separately. No normalization, inferred readings, lexical inheritance or catalogue changes.", "",
             "CC-CEDICT readings/glosses: MDBG and community contributors, based on CEDICT by Paul Denisowski, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); [source](https://www.mdbg.net/chinese/dictionary?page=cedict). Other source text retains its individual upstream notices.", "",
             f"- CC-CEDICT Han forms: **{scope['dictionaryHanGlyphs']:,}**.",
             f"- Missing from Characters: **{scope['missingCharactersTab']:,}**; **{scope['presentOtherSections']}** already have another glyph-section record.",
             f"- Entirely absent from glyph sections: **{scope['absentAllSections']:,}**.",
             f"- Of those, **{len(used):,}** occur in the scanned app references; **{scope['absentWithAnyEvidence']:,}** have some shipped evidence, including unused source headwords.", "",
             f"- **{scope['priorityGaps']:,} priority gaps** occur in Vocabulary/Idiom headwords, lesson/sentence content, parsed direct-G breakdowns or routed source-only etymology headwords. Narrative mentions remain a separate follow-up pool.", "",
             "## Where the entirely absent forms occur", "",
             "Counts overlap. A text mention is not a recorded lexical identity or proof that a particular UI renders that field. Navigable etymology means an existing selectable exact-headword Characters target or an indexed source-only headword; Advanced/collapsed text can still be hidden. Shipped headwords can be unreachable through the current index. Graphical membership never establishes etymology or stroke bindings.", "",
             "| Evidence | Unique missing forms |", "| --- | ---: |"]
    lines += [f"| {LABELS[key]} | {count:,} |" for key, count in scope["categoryCounts"].items()]
    lines += ["", "## Direct learner-content and breakdown gaps", "",
              "These are exact code points, not substitute forms. Source-only traditional/orthographic variants stay separate identities. Dictionary readings below remain numeric source notation, not newly approved app readings.", ""]
    for category in ("vocabulary_headword", "idiom_headword", "babelstone_g_part"):
        group = [r for r in main if category in r["evidence"]]
        lines += [f"### {LABELS[category]} ({len(group)})", "",
                  "| Missing glyph | CC-CEDICT reading(s) | First recorded use |", "| --- | --- | --- |"]
        for r in group:
            readings = ", ".join(dict.fromkeys(e["reading"] for e in r["dictionaryEntries"]))
            sample = r["evidence"][category]["samples"][0]["text"].replace("|", "\\|").replace("\n", " ")
            lines.append(f"| {r['glyph']} | {readings} | {sample} |")
        lines.append("")
    routed = [r for r in main if "etymology_routed_headword" in r["evidence"]]
    lines += ["### Routed source-only etymology headwords", "",
              f"**{len(routed)}** exact forms already route to their own attributed source notes without a catalogue record:", "",
              "".join(r["glyph"] for r in routed), ""]
    frequency = report["frequencyGaps"]["summary"]
    lines += ["## Corpus-ranked characters absent from the catalogue", "",
              "This comparison uses all exact source keys, independently of the CC-CEDICT headword universe above. The complete [frequency-gap CSV](missing-character-usage-frequency.csv) preserves each source rank/count separately.", "",
              "| Source | Recorded forms | Missing from Characters | Absent from all glyph sections | Absent with CC-CEDICT headword |",
              "| --- | ---: | ---: | ---: | ---: |"]
    for key, row in frequency["sources"].items():
        lines.append(f"| {key} | {row['recordedForms']:,} | {row['missingCharactersTab']:,} | {row['absentAllSections']:,} | {row['absentWithCedictHeadword']:,} |")
    lines += ["", f"**{frequency['uniqueAbsentAllSections']} unique forms** are entirely absent; {frequency['presentInBothSpokenSources']} occur in both spoken sources. {frequency['absentWithCedictHeadword']} have CC-CEDICT headwords; **{frequency['absentWithoutCedictHeadword']}** were outside the earlier dictionary-only scope.", "",
              frequency["note"], "",
              "The independent spoken-source importer check verifies exact pinned source checksums and runtime table reproduction: `python scripts/import-character-frequency-sources.py --check`.", ""]
    lines += ["", "## Etymology source headwords without catalogue entries", "",
              f"**{len(headwords):,}** missing forms own source entries in the shipped shards. Only those in `sourceHeadwords` are routed as source-only variants; other headwords are stored source coverage, not currently selectable records.", "",
              "".join(r["glyph"] for r in headwords) or "None.", "",
              "## Entirely absent forms referenced elsewhere", "",
              "Complete per-character list; see CSV for categories and JSON for source lines and up to five exact file/JSON-pointer evidence samples per category.", "",
              "".join(r["glyph"] for r in used) or "None.", "",
              "## Loading", "",
              "`src/lib/catalog-store.ts:loadCatalog` fetches all eleven section/metadata/sidecar files concurrently and waits for every response before hydration. `workspace.tsx` starts it at mount. Characters are in one section file, not paged shards. Etymology, full translation-sense review and stroke geometry remain separate lazy loads.", "",
              "| Initial catalogue file | Raw bytes | Local gzip bytes |", "| --- | ---: | ---: |"]
    lines += [f"| `{r['file']}` | {r['bytes']:,} | {r['gzipBytes']:,} |" for r in report["initialCatalogueFiles"]]
    sizes = report["rowSizeIllustration"]
    lines += [f"| **Total** | **{sum(r['bytes'] for r in report['initialCatalogueFiles']):,}** | **{sum(r['gzipBytes'] for r in report['initialCatalogueFiles']):,}** |", "",
              f"A mechanical {sizes['sampleAddedRows']:,}-row expansion adds {sizes['sampleAddedCompactBytes']:,} uncompressed compact JSON bytes. Current characters.json is {sizes['currentBytes']:,} bytes ({sizes['currentGzipBytes']:,} locally gzipped); the compact sample expansion is {sizes['sampleExpandedCompactBytes']:,} bytes ({sizes['sampleExpandedGzipBytes']:,} locally gzipped).",
              "", sizes["note"], "",
              "More rows also increase hydration, search and entry materialization work. The existing hydration indexes reading revisions and valid reading-audio attachments once; it does not scan all audio bindings for each new entry. No phone/browser/network benchmark or guarantee is implied by these size measurements.", "",
              "## Scope, evidence and reproduction", "",
              "Canonical Vocabulary parts, active lesson files listed by lesson-summaries, Idioms headwords, supplemental sentence display text, recorded trees, validated etymology shard bytes and current-tree direct-G exports, catalogue meanings, script associations, radical family forms, numbered-component descriptions and small src/data JSON are scanned. URL/media/source-metadata values and duplicate public vocabulary/lesson copies are excluded. This does not scan arbitrary TypeScript strings, ignored/offline historical imports, source-only CC-CEDICT word entries, or prove that every stored mention is visible in the current UI.", "",
              "Frequency measurements and exact Hanzi Writer file availability are separate JSON/CSV columns and do not count as app references. Forms outside this CC-CEDICT headword universe are not included. English drafts/source accounts retain their existing unreviewed status.", "",
              "```text", "node scripts/export-catalog-ids.mjs --check",
              "python scripts/audit-missing-characters.py --write",
              "python scripts/audit-missing-characters.py --check", "```", "",
              "The JSON records SHA-256 for every read input; sampled pointers refer to those exact input versions. `--check` rebuilds all report contents without writing source or runtime data.", ""]
    stream = io.StringIO(newline="")
    columns = ["glyph", "codePoint", "absentFromAllSections", "presentSections", "priorityGap", "appReference", "categories",
               "dictionaryReadings", "dictionaryGlosses", "writtenRank", "subtlexRank", "chipolaRank", "hasExactHanziWriterFile"]
    writer = csv.DictWriter(stream, fieldnames=columns, lineterminator="\n")
    writer.writeheader()
    for r in report["records"]:
        row = {key: r[key] for key in columns if key in r}
        row.update(presentSections=" | ".join(r["presentSections"]), categories=" | ".join(r["evidence"]),
                   dictionaryReadings=" | ".join(dict.fromkeys(e["reading"] for e in r["dictionaryEntries"])),
                   dictionaryGlosses=" | ".join(dict.fromkeys(e["gloss"] for e in r["dictionaryEntries"])))
        for source in ("written", "subtlex", "chipola"):
            row[source + "Rank"] = (r["frequency"][source] or {}).get("rank", "")
        writer.writerow(row)
    frequency_stream = io.StringIO(newline="")
    frequency_columns = ["glyph", "codePoint", "hasCedictHeadword", "inOriginalPriorityGaps",
                         "writtenRank", "subtlexRank", "subtlexCount", "chipolaRank", "chipolaCount"]
    frequency_writer = csv.DictWriter(frequency_stream, fieldnames=frequency_columns, lineterminator="\n")
    frequency_writer.writeheader()
    for r in report["frequencyGaps"]["records"]:
        row = {key: r[key] for key in frequency_columns if key in r}
        for source in ("written", "subtlex", "chipola"):
            row[source + "Rank"] = (r["frequency"][source] or {}).get("rank", "")
            if source != "written":
                row[source + "Count"] = (r["frequency"][source] or {}).get("count", "")
        frequency_writer.writerow(row)
    return {PREFIX + ".md": "\n".join(lines), PREFIX + ".csv": stream.getvalue(),
            PREFIX + "-frequency.csv": frequency_stream.getvalue(),
            PREFIX + ".json": json.dumps(report, ensure_ascii=False, indent=2) + "\n"}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    report = build()
    for name, text in render(report).items():
        path = ROOT / name
        if args.write:
            path.write_bytes(text.encode("utf8"))
        elif path.read_bytes() != text.encode("utf8"):
            raise SystemExit(f"Stale report: {name}")
    print(json.dumps(report["scope"], ensure_ascii=True, indent=2))
