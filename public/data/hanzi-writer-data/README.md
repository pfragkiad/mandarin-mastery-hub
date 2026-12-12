# Self-hosted Hanzi Writer Data

All 9,574 character geometry files from **hanzi-writer-data 2.0.1** are served
from the app's own origin. Trace, Recall, animations, printing and other geometry
consumers use `src/lib/character-enrichment.ts` → `loadStrokeGeometry()` →
`src/lib/hanzi-writer-data.ts` → `fetchHanziWriterData()`.
Each character loads lazily; these files are never imported into page bundles.

| File | Purpose |
| --- | --- |
| `<lowercase Unicode code point>.json` | Original per-character npm bytes, renamed only (e.g. `4e00.json` is 一). Contains recorded paths and medians; no inferred or normalized glyphs. |
| `manifest.json` | Offline inventory: exact glyph, filename, byte count and SHA-256; original archive URL/checksum, version and attribution. Not fetched by the browser. |
| `upstream-README.md` | Unchanged upstream README, including source credits. |
| `ARPHICPL.TXT`, `ARPHICPL-English.TXT` | Unchanged upstream licence notices. Geometry derives from Make Me a Hanzi under the Arphic Public License. |

Generate or verify from the repository root:

```sh
python scripts/import-hanzi-writer-data.py --write
python scripts/import-hanzi-writer-data.py --check
```

Both commands download one checksum-pinned npm archive. Use
`--package <hanzi-writer-data-2.0.1.tgz>` to work offline. Every exported geometry
file retains its original bytes so existing enrichment geometry checksums remain
valid. [Public data attributes](../.gitattributes) disable newline conversion.
The uncompressed geometry totals 32,244,361 bytes.

Characters absent from this release still have no recorded Hanzi Writer outline;
only the existing [reviewed supplementary outlines](../supplementary-outlines/README.md)
may supply additional geometry. Local hosting removes the external stroke-data
request; it does not add outlines for unrecorded characters or cache the app offline.

See [public runtime data](../README.md) and [the importer guide](../../../scripts/README.md).
