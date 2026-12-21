# Make Me a Hanzi mnemonic hints — Facts handoff

Owner-requested destination: **Facts**, with the label **Make Me a Hanzi mnemonic
hint**. This dataset is independent of historical etymology. It is generated,
loaded lazily by `src/lib/glyph-notes.ts` and shown in the record card’s Facts by `src/components/tutor/glyph-notes.tsx`.

| File / directory | Purpose / consumer |
| --- | --- |
| `index.json` | Exact record and family-qualified radical-form routing, source-only headword lookup, byte sizes/SHA-256 of lazy shards, source attribution and full license notices. Shared Facts adapter (`src/lib/glyph-notes.ts`). |
| [glyphs/](glyphs/README.md) | Original mnemonic objects and exact associations, grouped by 256-code-point blocks. Detail-only fetches. |
| [../glyph-notes.schema.json](../glyph-notes.schema.json) | Published JSON Schema for both independent handoffs. |
| `.gitattributes` | LF JSON bytes keep recorded shard checksums stable across platforms. |

Generated/checked by `python scripts/import-glyph-notes.py --write` / `--check`;
test with `python scripts/import-glyph-notes.test.py`. See the
[preserved sources](../../../importer/data/glyph-notes/README.md) and
[frontend handoff](../../../reports/glyph-notes-frontend-handoff.md).

An entry's `mnemonic` is the unchanged upstream `etymology` object; `text` is its
recorded `hint`, or the empty string when no hint was supplied. Type, semantic
and phonetic fields are source mnemonic annotations. They are not lexical
pronunciation, reviewed historical claims, IDS trees or stroke bindings. Do not
manufacture a sentence from absent fields or draw component geometry from them.

Fetch `/data/character-mnemonics/index.json` lazily, then only its selected shard.
Verify format/schema/source, exact IDs/glyphs, source-specific notices and raw
response SHA-256/length before resolving entries. Family/form lookup precedes
ordinary record lookup. Only `exact-headword` Characters targets expose
`entryIds`. Components/radicals retain review candidates; blocked contextual
identities remain blocked. Missing forms stay missing; no script/family aliases.

Every envelope includes LGPL-3.0-or-later attribution and the complete upstream
COPYING/LGPL and incorporated GPL notices. Preserve those notices independently
from the graphics' Arphic license and from the etymology sources' terms.
