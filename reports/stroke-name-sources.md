# Stroke-name libraries and missing-entry policy

Research requested on 2026-12-14. This is an offline source audit; the app's
stroke-name resolver, catalogue, geometry and decomposition bindings are unchanged.

The Python library in the existing radical-family source provenance is **cjklib**.
It supplies detailed stroke abbreviations and Mandarin names, not merely counts.
**hanzilib** is its modern Python successor. The app currently obtains ordinary
character names from JavaScript **cnchar + cnchar-order**, without **cnchar-trad**.
Expanding recorded lookup sources should precede geometry-based inference.

## Which libraries supply names?

| Library/data | Detailed stroke names? | Relevant limitation |
| --- | --- | --- |
| [cnchar + cnchar-order](https://theajack.github.io/cnchar/doc/order.html) | Yes: `cnchar.stroke(glyph, 'order', 'name')`. Actual 3.2.6 API tested. | Finite recorded table; some encoded types share alternative names. |
| [cnchar-trad](https://github.com/theajack/cnchar/tree/master/src/cnchar/plugin/trad) with cnchar/order | Yes: adds recorded Traditional sequences. Actual 3.2.6 API tested. | Does not cover every Traditional character; count/order can differ from our Hanzi Writer geometry. No script conversion is needed for exact keys. |
| [cjklib](https://github.com/cburgmer/cjklib) | Yes: `getStrokeOrderAbbrev`, stroke symbols and the `Strokes` name table. Source tables and implementation inspected. | The original Python project; lookup can derive sequences from components, so a successful call need not mean an explicit whole-character record. |
| [hanzilib](https://pypi.org/project/hanzilib/) | Yes: actual 0.0.12 `CharacterLookup` stroke API tested with its original tables and C-locale glyph selection. | Shares cjklib's data lineage, not independent confirmation. Most returned sequences in this scope are component-derived. |
| [KanjiVG](https://kanjivg.tagaini.net/stroke-types.html) | Supplies per-path CJK stroke types through `kvg:type`, which can be mapped to names. | Japanese shapes/order and some ambiguous types. Cannot be attached to Hanzi Writer strokes by matching character/count alone. |
| [Hanzi Writer / Make Me a Hanzi](https://github.com/skishore/makemeahanzi#format) | No detailed per-stroke names in the supplied outline data; ordered paths/medians and component membership are separate evidence. | Geometry and membership do not themselves identify a conventional stroke name. |
| [hanzipy](https://github.com/Synkied/hanzipy) / [hanzi_chaizi](https://github.com/howl-anderson/hanzi_chaizi) | Their documented decomposition APIs are not a complete ordered name sequence service for Hanzi Writer strokes. | Graphical decomposition may retain multi-stroke components and does not establish stroke-index correspondence. |

## Measured coverage

The audit checks every exact character in the 9,574 self-hosted Hanzi Writer Data
2.0.1 files. It calls cnchar/order before loading trad, then queries exact keys in
the Traditional table after enabling that plugin. For hanzilib it builds a
temporary SQLite database from the preserved original CSVs, invokes the library's
stroke builder with its shared cache, and selects each character's C-locale glyph.
No alternate locale or similarly shaped character is substituted.

| Source | Sequence returned | Same stroke count as Hanzi Writer |
| --- | ---: | ---: |
| cnchar-order 3.2.6 | 6,811 | 6,807 |
| cnchar-trad 3.2.6 | 2,004 | 1,841 |
| hanzilib 0.0.12, C locale | 8,024 | 7,852 |

- Traditional supplies **1,803** count-compatible candidates beyond the base
  cnchar-order table; their coverage overlaps for some other characters.
- hanzilib supplies **619** count-compatible candidates missing from both cnchar
  tables.
- Of hanzilib's 7,852 count-compatible results, **395** have explicit whole-glyph
  stroke-table rows and **7,457** are component-derived.
- These are raw-library comparisons, not counts of newly repairable application
  entries. Existing radical-family records/supplements already name some glyphs.
- **Count agreement is not validation of stroke order, geometry, conventional
  naming, or correctness.** Names/alternatives retain their exact source spelling.

For example, the base cnchar table's 棻、濛、皙、脩 sequences each have one fewer
stroke than the corresponding Hanzi Writer file. The report retains these
mismatches rather than aligning labels by position.

## What the actual examples show

**魚:** the application's current exact radical heading has a separately recorded
manual sequence whose second stroke is 横撇. cnchar-trad has an exact 11-stroke
entry, but returns `横撇|横钩` at stroke 2; the source encoding does not distinguish
the alternatives. Its `点2` is a source-specific type tag already handled by our
existing adapter. hanzilib derives 魚 through `⺈ + 田 + 灬` and returns `HG`
(横鉤) at stroke 2. It therefore does not independently confirm the desired name.

**鱻:** neither cnchar table has an exact entry. hanzilib derives a 33-stroke
sequence from three 魚 components, each with the same `HG` at its second stroke.
Its strokes 2, 13 and 24 are therefore named 横鉤, not the requested 横撇.
Blindly adding hanzilib as an authoritative fallback would not resolve this case.
The existing Hanzi Writer-bound 魚 occurrence mappings can support a separate
review of transferring the application's reviewed 魚 names, but the mappings
currently explicitly leave standalone fit unestablished. They are not approvals.

**木 / 林 / 村:** hanzilib explicitly stores both `木[0] = H-S-P-N` and
`木[1] = H-S-P-D`. Its 林 and 村 decompositions name `木[1]`, so the API correctly
returns 點 for that contextual stroke. This is better evidence than a blanket
rule that all 木 components copy the standalone sequence.

**森:** the same source instead decomposes it as `⿱木⿰木木`, without selecting
`木[1]` for the lower-left occurrence. Its derived sequence returns 捺 at stroke 8;
cnchar's explicit whole-character sequence returns 点. Both have twelve strokes.
This demonstrates a concrete contextual error that count checking cannot detect.

The [machine-readable audit](stroke-name-source-audit.json) contains full actual
API results for these examples and per-character coverage, source evidence tier,
glyph selection, raw hanzilib abbreviation sequence, count status and current
geometry checksum for the complete scope.

## Recommended implementation policy

1. Keep the existing reviewed exact-form sequences and their provenance first.
2. Expand exact whole-character lookup with version-pinned **cnchar-trad** alongside
   cnchar-order. Preserve the source's ambiguous names; selecting the first token
   in `横撇|横钩` is a display convention, not a resolution of the ambiguity.
3. Use hanzilib's **explicit** whole-glyph stroke rows as supplemental source
   candidates, preserving glyph index and locale. Check count and writing-order
   correspondence against the actual Hanzi Writer asset before binding names.
4. Treat hanzilib's **component-derived** sequences as research candidates. Retain
   exact component glyph variants and the full derivation; do not silently promote
   these to recorded whole-character names. Do not mix its IDS/glyph variants with
   the application's independently sourced trees or stroke bindings.
5. For remaining entries such as 鱻, create a small reviewed, geometry-checksum-bound
   naming overlay. Component transfer can assist that review per exact occurrence,
   but must account for contextual stroke changes. Preserve donor and target
   identities and distinguish derivation from explicit owner approval.
6. If support is insufficient, keep the correct Hanzi Writer animation and leave
   the name unavailable. Any geometry-only label remains explicitly estimated.

This keeps Hanzi Writer as the source for what is drawn and uses real naming
tables for the labels. It does not require guessing names from medians as the
first missing-entry strategy.

## Sources and regeneration

Original inputs and notices are under
[importer/data/stroke-names](../importer/data/stroke-names/README.md).
The manifest pins SHA-256 checksums, distribution versions and archive members;
the acquisition script also rejects altered npm archives or hanzilib wheel bytes.
The historical `public/data/radical-families-source.json` remains unchanged.

In a separate Python environment, install `hanzilib==0.0.12` (requires SQLAlchemy),
then run from the repository root:

```text
python scripts/audit-stroke-name-sources.py --download
python scripts/audit-stroke-name-sources.py --write
python scripts/audit-stroke-name-sources.py --check
```

Only `--download` needs network access. The packages are reference inputs, not new
application dependencies. This audit was run with Python 3.14, hanzilib 0.0.12,
SQLAlchemy 2.1.10 and Node 26.5.1. Regeneration validates the preserved input bytes
and rechecks every current geometry file; it does not regenerate runtime data.
