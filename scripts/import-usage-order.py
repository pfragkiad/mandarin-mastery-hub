"""Builds public/data/usage-order.json from the supplied usage-order export (Jun Da Modern
frequency list + derived component/radical exposure). Usage: python3 scripts/import-usage-order.py <usage-order dir> [component-classes dir]"""
import json, sys, pathlib, runpy
root = pathlib.Path(sys.argv[1])
component_root = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
out = {"schemaVersion": 2, "scopes": {}}
for scope, key in (("all-forms", "all"), ("non-traditional", "simplified")):
    load = lambda k: json.load(open(root / scope / f"{k}.json"))
    chars, comps, rads = load("characters"), load("components"), load("radicals")
    classes = None
    if component_root:
        comps = json.load(open(component_root / scope / "components.json"))
        classes = json.load(open(component_root / scope / "classes.json"))
    out["source"] = {k: chars["source"][k] for k in ("provider", "version", "sourceUrl", "license")}
    out["method"] = comps.get("structuralMethodology", comps["methodology"])["status"]
    radical_total = sum(r["weightedExposure"] or 0 for r in rads["records"])
    out["scopes"][key] = {
        "characters": {r["glyph"]: r["frequency"]["sourceRank"] for r in chars["records"] if r.get("frequency")},
        "components": {r["glyph"]: r["derivedRank"] for r in comps["records"] if r["derivedRank"]},
        "radicals": {str(r["radicalNumber"]): r["derivedRank"] for r in rads["records"] if r["derivedRank"]},
        "cumulative": {
            "characters": {r["glyph"]: r["frequency"]["cumulativePercent"] for r in chars["records"] if r.get("frequency")},
            "components": {r["glyph"]: r["cumulativeExposurePercent"] for r in comps["records"] if r.get("cumulativeExposurePercent") is not None},
        },
        "individual": {
            "radicals": {str(r["radicalNumber"]): r["weightedExposure"] / radical_total * 100 for r in rads["records"] if r["weightedExposure"] is not None},
            "characters": {r["glyph"]: r["frequency"]["perMillion"] / 10000 for r in chars["records"] if r.get("frequency") and r["frequency"].get("perMillion") is not None},
            "components": {r["glyph"]: r["exposurePercent"] for r in comps["records"] if r.get("exposurePercent") is not None},
        },
        "groupCumulative": {
            "radicals": {f'{lo}-{hi if hi is not None else "plus"}': sum(r["weightedExposure"] or 0 for r in rads["records"] if r["derivedRank"] and r["derivedRank"] <= (hi or 214)) / radical_total * 100 for lo, hi in ((1, 10), (11, 25), (26, 50), (51, 100), (101, 150), (151, 200), (201, None))},
            "characters": {
                f"{lo}-{hi}": max((r["frequency"] for r in chars["records"] if r.get("frequency") and r["frequency"]["sourceRank"] <= hi), key=lambda f: f["sourceRank"])["cumulativePercent"]
                for lo, hi in ((1, 100), (101, 300), (301, 500), (501, 1000), (1001, 2000), (2001, 3500), (3501, 5000), (5001, 9933))
            },
            "components": {f'{b["minRank"]}-{b["maxRank"] if b["maxRank"] is not None else "plus"}': b["cumulativeExposurePercent"] for b in classes["bins"]} if classes else {},
        },
    }
# Spoken character counts are independent of this supplied written/exposure
# export. Preserve them on base reimports and refresh the mirrored written view.
output_path = pathlib.Path("public/data/usage-order.json")
if output_path.exists():
    previous = json.loads(output_path.read_bytes())
    if "characterFrequencySources" in previous:
        frequency = runpy.run_path(str(pathlib.Path(__file__).with_name("import-character-frequency-sources.py")))
        out = frequency["preserve_character_sources"](previous, out)
output_path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")
