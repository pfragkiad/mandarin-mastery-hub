# Wiktionary glyph-origin source handoff

Owner-requested destination: **Etymology**, labeled **Wiktionary glyph origin**,
with unreviewed source status. This source is independent of Howell and Shuowen.
The frontend loads it through `src/lib/glyph-notes.ts`; `resolveDisplayEtymology` adds it to the shared Etymology presentation without changing the original Howell/Shuowen evidence resolver.

| File / directory | Purpose / consumer |
| --- | --- |
| `index.json` | Exact-record/family-form routing, source-only headwords, full attribution/notices and integrity hashes for lazy shards. Independent source layer in the shared Etymology display adapter. |
| [glyphs/](glyphs/README.md) | Selected original explanations, source templates and exact associations. |
| [../../glyph-notes.schema.json](../../glyph-notes.schema.json) | Schema version 1 for both independent source-note handoffs. |

Generate/check with `python scripts/import-glyph-notes.py --write` / `--check`;
run `python scripts/import-glyph-notes.test.py`. Sources, scope selection and
held prose-only records are documented in the
[source guide](../../../../importer/data/glyph-notes/README.md); see the complete
[frontend handoff](../../../../reports/glyph-notes-frontend-handoff.md).

Fetch `/data/etymology/wiktionary/index.json` lazily. Shards retain every selected
row separately, including multiple exact headword records, original source line
locators, unchanged `text`, `etymologyNumber`, all `etymologyTemplates` and the
specific `glyphOriginEvidence` templates used for scope selection. Row IDs bind
to this archive snapshot's original line, not a guessed modern sense/reading.

`textScope=glyph-origin-only` means recorded glyph-template expansions account
for the complete text apart from whitespace/punctuation. Otherwise the value is
`origin-section-with-additional-context`: retain the entire narrative and make
its broader source scope explicit. Do not silently call word/dialect origins
Mandarin glyph origins. No source reconstruction or template argument becomes
catalogue pinyin, a linked lexical component identity, IDS or stroke geometry.

Use the common exact-identity gates described in the handoff. Only Characters
with `exact-headword` may expose their `entryIds`; component/radical targets are
review candidates and family-qualified contextual conflicts remain blocked.
There is no automatic inheritance or override of existing source explanations.

Every envelope includes English Wiktionary contributor attribution, Kaikki /
Wiktextract credit, CC BY-SA 4.0 terms and the full license notice. Every row has
its own Wiktionary page/history links. Preserve attribution, change indication,
license and share-alike terms when redistributing this source layer.
