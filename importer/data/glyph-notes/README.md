# Independent glyph-note source inputs

This import has two distinct destinations: **Make Me a Hanzi mnemonic hints go
to Facts**; **Wiktionary glyph origins go to Etymology**. Source annotations are
unreviewed and do not change catalogue meanings, lexical readings, source trees,
radical identities or handwriting geometry.

| File / reused input | Purpose and consumer |
| --- | --- |
| `manifest.json` | Frozen acquisition metadata, upstream revisions, original-archive checksum, subset checksum, exact original JSONL line numbers and complete-notice file bindings. Consumed by the importer and its tests. |
| `wiktionary-single-character.jsonl.gz` | Lossless subset of the existing [Kaikki Chinese archive](../idioms/sources/README.md): every exact one-code-point headword with nonempty `etymology_text`, including rows held from runtime. Complete original JSONL bytes and source order are retained; deterministic gzip (`mtime=0`). |
| `wiktionary-soft-redirects.jsonl.gz` | Lossless subset of the existing Kaikki Chinese archive: every exact one-code-point `zh` headword with `pos=soft-redirect` and nonempty `redirects`, in unchanged source order with deterministic gzip (`mtime=0`). |
| `CC-BY-SA-4.0.txt` | Original full Creative Commons license notice downloaded from the URL in the manifest. Checksum-bound bytes; embedded in every Wiktionary runtime envelope. |
| [Make Me a Hanzi dictionary and notices](../stroke-names/materials/README.md) | Reuses the existing pinned `raw/makemeahanzi-dictionary.txt`, `raw/makemeahanzi-COPYING` and `raw/makemeahanzi-LGPL`. No duplicate dictionary or modified upstream input. |
| `GPL-3.0.txt` | Byte-preserved copy of the existing complete [GPL notice](../../../public/data/character-enrichment/notices/GPL_V3.txt) incorporated by LGPL v3. Frozen here to avoid checkout line-ending changes; embedded alongside COPYING/LGPL. Not an alternative license for the dictionary. |
| `.gitattributes` | Preserves source and compressed-subset bytes and LF manifest bytes across checkouts. |

Generator: [scripts/import-glyph-notes.py](../../../scripts/import-glyph-notes.py).
Tests: [scripts/import-glyph-notes.test.py](../../../scripts/import-glyph-notes.test.py).

```sh
python scripts/import-glyph-notes.py --write
python scripts/import-glyph-notes.py --check
python scripts/import-glyph-notes.test.py
```

Normal generation/checks are offline and need only the committed compact subset,
existing dictionary/notices and current shared application identities. The
optional `jsonschema` Python package enables full schema validation in the tests;
all source-preservation and scope tests use the standard library.

`--prepare` was a one-time extraction from the existing 2026-11-25 acquisition,
whose SHA-256 is checked against the idiom acquisition manifest before scanning.
It refuses to overwrite a frozen manifest. Its preparation timestamp is separate
from both original acquisition dates. New upstream snapshots require an
intentional manifest/subset review, not an ordinary `--write`.

## Selection and scope

The upstream Make Me a Hanzi `etymology` object is retained unchanged as
`mnemonic`, including `type`, `hint`, `phonetic` and `semantic` when recorded.
Its field name does not authorize calling these historical etymology. Dictionary
license: LGPL-3.0-or-later, separate from the graphics' Arphic license.

Wiktionary runtime rows must have exact one-code-point headwords, `lang_code=zh`,
`pos=character`, nonempty text and an explicit recorded glyph-origin template
from the importer's small allowlist (`GLYPH_TEMPLATES`), except for a narrow
fallback pass: when an existing `Characters` entry has **no etymologies at all**
(no Howell, Shuowen, templated Wiktionary, inherited Traditional, or
related-form entry), cleaned `pos=character` Chinese (`zh`) entries without
`GLYPH_TEMPLATES` that produce non-empty display text are admitted under
`textScope=chinese-etymology-without-glyph-template` and flagged with an
asterisk (`*`) note in the UI. Broken scrapes (`zh-pron`, `q`, definition-only
`;`-lines) and entries that filter empty under `wiktionaryDisplayText` stay
held, as do all non-`GLYPH_TEMPLATES` rows for characters that already have any
etymology. All held subset rows stay available here and are listed with exact
locators/reasons in the [offline audit](../../../reports/glyph-notes-import.json).

The full selected `etymology_text` and every `etymology_templates` record are
unchanged. Templates qualifying a row are additionally identified as
`glyphOriginEvidence`. `textScope=origin-section-with-additional-context` means
the extract includes prose outside those expansions; it may combine glyph
history with lexical/dialect history. Never silently present that extra prose as
Mandarin glyph origin or discard qualifying/uncertain narrative. Template
evidence proves neither scholarly correctness nor component-to-stroke bindings.

The acquired archive contains Chinese (`zh`) sections, not a Translingual (`mul`)
collection. Missing Translingual-only glyph-origin explanations are **unavailable
in this snapshot**, not confirmed absent from Wiktionary. No live pages or new
Translingual dump were substituted during import. Individual page/history links
provide attribution; they are live navigation, not claims of a pinned page
revision. Exact reproducibility uses the archive hash and original line locator.

The generated [mnemonic dataset](../../../public/data/character-mnemonics/README.md),
[Wiktionary dataset](../../../public/data/etymology/wiktionary/README.md) and
[frontend handoff](../../../reports/glyph-notes-frontend-handoff.md) explain lazy
lookup and contextual gates. Retain source-specific licenses and notices when
redistributing; these sources do not inherit Howell's MIT license.

The separate [missing-entry audit](../../../reports/wiktionary-missing-characters.md)
uses this same frozen subset and scope gate to compare exact headwords and
written references with library identities. It keeps held rows out of the selected
origin universe, retains 〇 and newer ideographs without normalization, and records
raw Mandarin/Pinyin-tagged sound fields and gloss availability separately from
etymology. These are review candidates, not an authorized import or inferred
reading-to-meaning mapping. Generate/check using
`python scripts/audit-wiktionary-character-gaps.py --write` / `--check`.

The follow-up [lexical-source report](../../../reports/wiktionary-gap-lexical-sources.md)
uses this same preserved subset for explicit Mandarin sounds and English senses,
including lexical rows held out of glyph-origin selection. It combines source
availability with CC-CEDICT and the separately pinned Unicode 17 archive, while
retaining exact source rows and leaving glyph-origin selection unchanged.
Generate/check with
`python scripts/audit-wiktionary-gap-lexical-sources.py --write` / `--check`;
the report documents the required local Unihan input.
