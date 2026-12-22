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
its broader source scope explicit. A third scope,
`chinese-etymology-without-glyph-template`, admits cleaned non-`GLYPH_TEMPLATES`
Chinese (`zh`) `pos=character` entries **only** when a `Characters` entry has
no other etymologies at all (no Howell, Shuowen, templated Wiktionary, inherited
Traditional counterpart, or related-form entry) and renders non-empty text
under `wiktionaryDisplayText`; the UI marks these with an asterisk (`*`) and
lists the recorded Wiktionary template(s) or plain Chinese prose. A fourth
scope, `chinese-soft-redirect-to-etymology`, admits Kaikki `zh`
`pos=soft-redirect` entries (e.g. `丢 → 丟`, `净 → 淨`, `举 → 舉`) only when a
`Characters` entry still has no other etymology and at least one redirect target
has exact etymology, presenting clickable target character links alongside the
`*` fallback disclosure. The frontend shows a single target's own notes in
place (attributed to that form, with a `*` soft-redirect note); several targets
keep the links. Do not silently
call word/dialect origins Mandarin glyph origins. No source reconstruction or
template argument becomes catalogue pinyin, a linked lexical component identity,
IDS or stroke geometry.

Use the common exact-identity gates described in the handoff. Only Characters
with `exact-headword` may expose their `entryIds`; component/radical targets are
review candidates and family-qualified contextual conflicts remain blocked.
There is no automatic inheritance or override of existing source explanations.

Every envelope includes English Wiktionary contributor attribution, Kaikki /
Wiktextract credit, CC BY-SA 4.0 terms and the full license notice. Every row has
its own Wiktionary page/history links. Preserve attribution, change indication,
license and share-alike terms when redistributing this source layer.

## Presentation

`src/lib/wiktionary-structure.ts` partitions only exact recorded Han-compound
expansions, paired quoted translations and explicit quoted meaning paths. The
renderer in `src/components/tutor/wiktionary-entry.tsx` uses shared source-section
spacing, larger exact-character quick hints and source-recorded Mandarin pinyin
with independent audio. Old Chinese/foreign reconstructions remain literal text.
Tests reconstruct every source passage exactly. Identical/wholly contained
passages display once; original records, templates and attribution remain intact.

Wiktionary translations use ordinary foreground text without paired outer quotes;
green meaning highlights remain exclusive to Howell’s marked Japanese meanings.

Compound Hanzi tiles reuse Howell’s exact-identity tile renderer. Missing modern
pronunciation uses the exact record’s pinyin/audio; existing source Mandarin and
word readings remain exact and are not duplicated. Reconstructions stay unspoken.

The [missing-entry audit](../../../../reports/wiktionary-missing-characters.md)
compares this selected source with the actual catalogue. `sourceHeadwords` indexes
all selected source headwords, including ones already in Characters; it is not
itself a list of missing records. The audit subtracts exact library IDs and keeps
other-section matches, explicit references, prose mentions and held rows separate.
