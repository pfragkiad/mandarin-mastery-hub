"""Prepare original geometry bytes for the full-catalogue relationship validator.

Download the exact versioned URL below outside the repository, then run:
python scripts/prepare-graphical-validation-cache.py --package <file.tgz> --out <temporary-cache> --write|--check
No network requests, archive-path extraction, runtime data changes or approvals.
"""
import argparse
import hashlib
import json
from pathlib import Path
import tarfile

ROOT = Path(__file__).resolve().parents[1]
URL = "https://registry.npmjs.org/hanzi-writer-data/-/hanzi-writer-data-2.0.1.tgz"
SHA = "72baf3d82b114e60d6e40ea05f24d2262a05cd39d544e2f322ba2fceb7beff15"


def build(package, out, write):
    if hashlib.sha256(package.read_bytes()).hexdigest() != SHA:
        raise ValueError("Hanzi Writer source archive checksum mismatch")
    review = json.loads((ROOT / "importer/data/components/graphical-relationships-review.json").read_text(encoding="utf-8"))
    parents = {c["parentGlyph"] for p in review["fullComponentReview"] for c in p["parentContexts"]}
    found = {}
    if write:
        out.mkdir(parents=True, exist_ok=True)
    with tarfile.open(package, "r:gz") as archive:
        for member in archive.getmembers():
            glyph = Path(member.name).stem
            if not member.isfile() or not member.name.endswith(".json") or len(glyph) != 1 or glyph not in parents:
                continue
            raw = archive.extractfile(member).read()
            name = f"{ord(glyph):x}.json"
            found[glyph] = {"file": name, "sha256": hashlib.sha256(raw).hexdigest()}
            target = out / name  # Only generated hex basenames; never archive paths.
            if write:
                target.write_bytes(raw)
            elif not target.exists() or target.read_bytes() != raw:
                raise ValueError(f"Cached geometry differs: {name}")
    manifest = {"sourceUrl": URL, "version": "2.0.1", "archiveSha256": SHA,
                "selectedParentCount": len(parents), "files": found,
                "missingFromPackage": sorted(parents - set(found))}
    target = out / "manifest.json"
    if write:
        target.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")
    elif not target.exists() or json.loads(target.read_text(encoding="utf-8")) != manifest:
        raise ValueError("Geometry cache manifest differs")
    return len(found), len(parents - set(found))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    count, missing = build(args.package, args.out, args.write)
    print(f"{count} original geometry files; {missing} absent from the pinned package")
