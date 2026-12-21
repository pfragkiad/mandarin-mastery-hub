# Frontend handoff: Facts mnemonics and Wiktionary glyph origins

The data import is complete. **Make Me a Hanzi mnemonic hints belong in Facts.**
**Wiktionary glyph-origin explanations belong in Etymology.** Both sources now have lazy frontend integration through `src/lib/glyph-notes.ts`, with mnemonic Facts and independent Wiktionary Etymology rendering in `src/components/tutor/glyph-notes.tsx`. Existing Howell/Shuowen datasets and display
behavior remain unchanged; catalogue records, meanings, readings, source trees
and geometry were not modified.

## Runtime destinations

| Source | Lazy index URL | UI section / source label | Imported entries | Exact Characters matches |
| --- | --- | --- | ---: | ---: |
| Make Me a Hanzi | `/data/character-mnemonics/index.json` | Facts / **Make Me a Hanzi mnemonic hint** | 9,033 | 9,015 |
| English Wiktionary via Kaikki | `/data/etymology/wiktionary/index.json` | Etymology / **Wiktionary glyph origin** | 9,258 across 7,985 headwords | 5,665 |

Both use `format=mandarin-glyph-notes-index`, `schemaVersion=1`; shard format is
`mandarin-glyph-notes-shard`. Their `sourceId` values are `makemeahanzi` and
`wiktionary`. The shared [JSON Schema](../public/data/glyph-notes.schema.json)
describes their exact envelopes. Source-specific notices and intended UI section
are included in `dataset_metadata` on every index and shard.

The [source guide](../importer/data/glyph-notes/README.md),
[Facts dataset guide](../public/data/character-mnemonics/README.md) and
[Wiktionary dataset guide](../public/data/etymology/wiktionary/README.md) are the
contracts. [glyph-notes-import.json](glyph-notes-import.json) records complete
coverage and every held Wiktionary row's source locator/reason.

## Exact lookup and lazy loading

Use the existing application library/context adapters for requests. Extend the
shared Etymology data path for Wiktionary; keep Facts mnemonics separate from its
historical-source list. A common low-level loader can consume these matching
envelopes, but must validate the expected `sourceId` for each caller. Existing
`src/lib/etymology.ts` only accepts `howell` / `shuowen`; do not feed a companion
shard into that validator without explicitly extending the frontend contract.

1. Fetch the source index only when needed, outside page/catalogue bundles.
2. Resolve `radicalForms[familyId + '/' + formKey]` before `records[recordId]`.
   Preserve the exact ID, glyph, heading ID, family and form key; duplicate
   written forms in different radical families remain separate targets.
3. Fetch only the target's `file` relative to that source's base URL. Verify its
   raw response byte length and SHA-256 using `index.shards[file]` before parsing
   or exposing text. Reject unknown versions, path traversal and wrong source IDs.
4. Find `characters[exactGlyph]`, then its exact association or family/form.
   Validate its identity and status against the index. Every referenced entry
   must exist in the same character's `entries` with the exact same `headword`.
5. Only `exact-headword` Characters targets expose their `entryIds`.
   `context-review-required` and `blocked-contextual-identity` expose no entries;
   `candidateEntryIds` are review evidence, never automatic component/radical
   explanations. `no-exact-headword` is absence from this selected snapshot.

`sourceHeadwords[glyph]` also routes source-only headwords. It does not create
catalogue records or authorize a fake `Characters:<glyph>` link. Resolve any
navigation through existing exact-record adapters. Do not copy notes between
script forms or radical families. In particular, the jade-family 王 shape stays
blocked even while the Characters:王 record has its own source notes.

The mnemonic index is about 3 MB and the Wiktionary index about 3 MB, uncompressed.
Shards are grouped by 256-code-point blocks: 117 mnemonic shards (largest under
232 KB) and 332 Wiktionary shards (largest under 474 KB), including full notices.
Fetch on demand and cache by source/file. Do not fetch every shard to build a
page, or bundle the approximately 52 MB combined runtime collection. No offline
archives or review reports should be fetched by the application.

## Facts: mnemonic fields

Each entry includes:

- `contentKind=pedagogical-mnemonic`, `reviewStatus=unreviewed-source-material`.
- `mnemonic`: the **unchanged** upstream `etymology` object. Its `type` is
  `pictophonetic`, `ideographic` or `pictographic`; `hint`, `phonetic` and `semantic`
  remain optional source fields.
- `text`: exactly `mnemonic.hint`, or an empty string when no hint was recorded.
- `sourceRecord`: dictionary SHA-256, pinned upstream commit, original line and
  original JSONL-line hash; `sourceUrl` points to that line at the pinned commit.

Display the recorded hint with source attribution and an unreviewed pedagogical
label. The source's field name `etymology` and categories do **not** make a visual
mnemonic historical evidence. Do not invent text for a type-only entry or turn
component annotations into lexical pronunciation, source trees, highlighted
strokes or new geometry. Mnemonics remain useful Facts even when Howell or
Wiktionary offers a different historical interpretation elsewhere.

## Etymology: Wiktionary fields and scope

Each selected row remains a separate entry, retaining:

- `contentKind=glyph-origin-explanation`, unreviewed status and unchanged `text`.
- `sourceLanguage=zh`, `sourcePos=character`, original `etymologyNumber` and all
  `etymologyTemplates` with their source arguments/expansions.
- `glyphOriginEvidence`: the explicit glyph-origin templates qualifying that row.
- `textScope`, `textSha256`, source-archive revision hash, original archive and
  compact-subset line numbers, raw line hash, and individual page/history URLs.

`textScope=glyph-origin-only` (5,396 source rows) means the complete source text is
accounted for by glyph-origin expansions apart from punctuation/whitespace.
`origin-section-with-additional-context` (3,862 rows) means additional prose is
present. Kaikki can concatenate graphical history with word/dialect origins:
preserve the complete narrative and disclose that wider scope, for example
**Wiktionary origin notes — includes additional word-history context**. Do not
silently promote all paragraphs to Mandarin glyph origin or isolate a component
formula from surrounding qualifications and competing explanations.

For **齉**, `records['Characters:齉']` is `exact-headword`, routing to
`glyphs/009f.json`. Its one Wiktionary source entry records semantic 鼻 + phonetic
囊 and is `glyph-origin-only`. Make Me a Hanzi has no mnemonic for this exact form.
Historical reconstruction text, such as the source's Old Chinese transcription,
must never become current Mandarin pinyin or speech input.

For **嗎**, only source etymology 1 qualifies: it includes the graphical 口 + 馬
explanation and additional lexical context. Separate contraction/Tagalog rows
2 and 3 remain in the offline held queue. This is why a nonempty
`etymology_text` count is broader than imported glyph-origin coverage.

The archive subset contains 11,417 source rows; 161 non-character-POS rows and
1,998 rows without explicit glyph-origin template evidence stay offline. Some
held prose, such as 卫's narrative, may describe real glyph history; it needs a
separate source-bound scope decision rather than being treated as an invalid
etymology. Missing Translingual-only material is unavailable in this `zh` snapshot.
All source interpretations remain unreviewed; template evidence is not scholarly
approval, owner approval, graphical identification or a stroke binding.

## Attribution and source text handling

Retain source-specific labels, attribution, license links and change indication.
Make Me a Hanzi dictionary annotations carry **LGPL-3.0-or-later**; Wiktionary text
carries **CC BY-SA 4.0**, with contributor credit and individual history links.
All complete notices are embedded in each source's runtime envelopes. Neither
source inherits Howell's MIT license or the stroke graphics' Arphic license.

Render explanations and template text as text. Do not execute source HTML or
parse arbitrary text into lexical relationships. Preserve uncertainty, source
notation, duplicate source rows and attribution independently of presentation.
Use the existing shared exact-character links and independent audio controls
where a recorded application character exists; no source reconstruction supplies
an otherwise missing reading or recording.

## Rebuild and validation

```sh
python scripts/import-glyph-notes.py --write
python scripts/import-glyph-notes.py --check
python scripts/import-glyph-notes.test.py
```

Generation uses the shared `export-etymology-context.mjs` identity adapter and
offline checksum-pinned inputs. The original 156 MB Kaikki archive is unnecessary
for ordinary rebuilds; the lossless committed subset suffices. Tests cover exact
source text/objects/locators, all shard hashes, every target's identity, 214
radical headings, the 王 contextual block, 嗎 dialect/loanword exclusion, 齉,
source-specific notices and schema validation (when `jsonschema` is installed).

The missing-etymology audit now includes exact Wiktionary notes through the shared source adapter. Mnemonic coverage is reported separately and never counted as historical etymology. Grid indicators and quick-card actions use the same combined Etymology availability as record cards.
