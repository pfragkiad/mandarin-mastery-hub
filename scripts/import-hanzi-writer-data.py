"""Self-host all original Hanzi Writer Data 2.0.1 geometry, byte for byte.

Use --write or --check; --package accepts an offline npm tarball. Otherwise the
checksum-pinned release is downloaded once from npm. Geometry stays lazy runtime
data, outside JavaScript bundles. Hex filenames preserve exact Unicode identities.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import tarfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
URL = "https://registry.npmjs.org/hanzi-writer-data/-/hanzi-writer-data-2.0.1.tgz"
SHA = "72baf3d82b114e60d6e40ea05f24d2262a05cd39d544e2f322ba2fceb7beff15"
OUT = ROOT / "public/data/hanzi-writer-data"
NOTICES = {
    "package/README.md": "upstream-README.md",
    "package/ARPHICPL.TXT": "ARPHICPL.TXT",
    "package/APL/english/ARPHICPL.TXT": "ARPHICPL-English.TXT",
}


def build(raw, out, write):
    if hashlib.sha256(raw).hexdigest() != SHA:
        raise ValueError("Hanzi Writer source archive checksum mismatch")
    files, geometry = {}, {}
    with tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz") as archive:
        for member in archive.getmembers():
            if not member.isfile():
                continue
            path = PurePosixPath(member.name)
            glyph = path.stem
            is_geometry = path.parent == PurePosixPath("package") and path.suffix == ".json" and len(glyph) == 1
            if not is_geometry and member.name not in NOTICES:
                continue
            original = archive.extractfile(member).read()
            if is_geometry:
                record = json.loads(original)
                if not record.get("strokes") or len(record["strokes"]) != len(record.get("medians", [])):
                    raise ValueError(f"Invalid source geometry: {member.name}")
                name = f"{ord(glyph):x}.json"
                geometry[glyph] = {"file": name, "bytes": len(original), "sha256": hashlib.sha256(original).hexdigest()}
            else:
                name = NOTICES[member.name]
            if name in files:
                raise ValueError(f"Duplicate source file: {name}")
            files[name] = original
    if len(geometry) != 9574 or not set(NOTICES.values()) <= files.keys():
        raise ValueError("Incomplete pinned source archive")
    manifest = {
        "source": "Hanzi Writer Data", "version": "2.0.1", "sourceUrl": URL,
        "archiveSha256": SHA, "license": "Arphic Public License",
        "derivedFrom": "Make Me a Hanzi", "characterCount": len(geometry),
        "geometryBytes": sum(row["bytes"] for row in geometry.values()),
        "files": dict(sorted(geometry.items())),
    }
    files["manifest.json"] = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    # Never extract archive paths; every output basename is generated or allowlisted.
    if write:
        out.mkdir(parents=True, exist_ok=True)
    for name, original in files.items():
        target = out / name
        if write:
            target.write_bytes(original)
        elif not target.exists() or target.read_bytes() != original:
            raise ValueError(f"Local source bytes differ: {name}")
    extras = {p.name for p in out.glob("*.json")} - files.keys()
    if extras:
        raise ValueError(f"Unexpected JSON files: {sorted(extras)}")
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", type=Path, help="Use an already downloaded pinned npm archive")
    parser.add_argument("--out", type=Path, default=OUT)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    raw = args.package.read_bytes() if args.package else urllib.request.urlopen(URL, timeout=60).read()
    manifest = build(raw, args.out, args.write)
    print(f'{manifest["characterCount"]} original geometry files; {manifest["geometryBytes"]:,} bytes; checksum verified')
