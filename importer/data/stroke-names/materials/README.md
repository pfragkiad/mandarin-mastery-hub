# Expanded stroke-name reference material

Offline source collection for missing exact character/component stroke names.
The bounded acquisition plan covers detailed naming tables, contextual component
variants, Mainland/Taiwan/Hong Kong references and Japanese labeled-stroke
comparison. It does not collect unrelated fonts, speech recordings or curricula.

| File/directory | Purpose, generator and consumer |
| --- | --- |
| `sources.json` | Frozen acquisition plan: selected original sources and explicitly distinguished mirrors. |
| `manifest.json` | Download outcomes, original URLs/redirects, byte sizes, SHA-256 checksums and failures. Generated/checked by `scripts/acquire-stroke-name-materials.py`. |
| [raw/](raw/README.md) | Original, potentially large PDFs, reference images, compressed tables and manual snapshots. Kept local and Git-ignored; no runtime consumers. |

From the repository root, `python scripts/acquire-stroke-name-materials.py --download`
downloads missing inputs; `--check` verifies all acquired files without network
access. It rejects changes to previously pinned bytes. An unavailable source is
recorded as unavailable, never as confirmed absence of a stroke name.

Primary sources and mirror packaging are separate evidence. The pinned
`hanzi-chai/strokes` collection is a discovery/index and archival aid, not a
linguistic authority or a new licence grant for its underlying manuals. Original
notices and individual snapshot manifests remain inside their downloaded archives.
Regional stroke orders and five-class CNS sequences cannot automatically name
Hanzi Writer strokes. See [the parent guide](../README.md) and the
[missing-name audit](../../../../reports/missing-stroke-names.md).
