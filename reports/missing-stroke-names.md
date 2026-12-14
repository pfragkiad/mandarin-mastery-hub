# Missing stroke names: material collection and audit

Completed source collection and offline audit, 2026-12-14. No runtime names, catalogue records, pronunciation, IDS, geometry or owner approvals were changed.

Downloaded **44 selected resources**, **263,017,792 bytes** (250.8 MiB). All downloads have byte/checksum verification; 13 PDFs were opened and counted, and all 2,363 original files inside the three Taiwan manual snapshots passed their individual checksums.

## Scope and current gaps

The baseline uses the actual shared library/name adapters for all **11,632 raw records** (9,575 Characters, 1,843 Components, 214 Radicals), plus **303 family-qualified form selections**. It preserves raw tuples, row positions, visibility and identities across **9,608 exact glyphs**. Pure component rows excluded from the visible Characters tab remain in this raw-record audit.

**2,729 glyphs / 3,248 raw records** need gap or uncertainty review: 2,705 Character rows, 523 Component rows and 20 Radical rows. The selected scope includes missing names, rejected count mismatches, unverified derivations, alternatives and absent outlines.

| Current exact-glyph name status | Glyphs |
| --- | ---: |
| count-mismatch | 5 |
| derived-unverified | 9 |
| recorded | 6,881 |
| recorded-alternatives | 4 |
| unrecorded | 2,709 |

**24 glyphs have no current outline.** This overlaps the name-status counts; two of those already have recorded names. Missing geometry is not evidence that no stroke-name reference exists.

## Findings by next review action

These categories are mutually exclusive. Every candidate remains offline and unapproved.

| Disposition | Glyphs | Meaning |
| --- | ---: | --- |
| exact-table-candidate | 1,815 | A detailed exact-character/glyph table has the same count; verify shape and order before binding. |
| component-derived-candidate | 535 | hanzilib can assemble a count-compatible sequence; contextual stroke changes remain unverified. |
| mapped-component-review-candidate | 258 | Current validated occurrence groups have recorded donor-name candidates; transfer is not validated. |
| regional-label-reference-only | 48 | KanjiVG has Japanese per-path labels, but no qualifying whole-character naming candidate. |
| five-class-reference-only | 31 | CNS provides broad stroke classes/context, not the detailed missing names. |
| current-sequence-count-conflict | 5 | Existing names disagree with the actual current outline count; do not align by index. |
| existing-unverified-derivation | 9 | The current form source already marks the names as derived. |
| existing-recorded-alternatives | 4 | The source records alternatives; preserve that ambiguity. |
| no-current-outline | 24 | References can be collected, but there is no current geometry to bind them to. |
| no-reference-found | 0 | No naming candidate or contextual reference was identified in this collection. |

## Source coverage of the selected targets

| Detailed naming source | Sequence available | Count agrees | Count disagrees |
| --- | ---: | ---: | ---: |
| cnchar-order | 7 | 3 | 4 |
| cnchar-trad | 1,957 | 1,793 | 163 |
| hanzilib | 2,155 | 1,995 | 155 |

These columns overlap across sources; unknown counts for missing outlines are neither matches nor mismatches. The original broad library audit remains [available separately](stroke-name-sources.md).

**893 targets have cross-source name-type disagreements** among count-compatible sequences, even after explicitly limited name-typography comparison and preserving source alternatives. This is a review queue, not proof that one source is wrong. cjklib/hanzilib share a lineage and cannot count as two independent confirmations.

CNS has exact encoded references for **2,722** targets. Its five values represent horizontal, vertical, left-falling, dot and turning categories; value 5 does not identify 横撇. All CNS identifiers, duplicate mappings, component IDs and PUA references remain explicit.

KanjiVG has per-path type references for **1,689** targets; **1,440** have a count-compatible entry. Japanese stroke types/order cannot be attached to Hanzi Writer by count alone.

**2,572** targets have at least one current recorded component donor candidate through validated occurrence groups. Tree/geometry checksums, exact paths, stroke indices, donor checksums and original standalone-fit flags are retained. Even a source fit flag does not establish a conventional name transfer or owner approval.

**30 family-qualified selections** have missing/unverified/ambiguous names, a count conflict or no outline; the JSON retains each exact family and form key separately.

## Concrete cases

- **鱻:** no exact cnchar entry, including Traditional. hanzilib derives 33 strokes but calls strokes 2, 13 and 24 横鉤. CNS agrees on 33 broad classes but cannot settle the detailed type. The three 魚 occurrences have valid current bindings and matching donor checksums; all three still record `fit-not-established` / standalone reuse false. Their reviewed 魚 names provide 横撇 review candidates, not approvals.
- **木 / 林 / 村 / 森:** the Python source has a specific 木[1] ending in 點 and uses it in 林/村, but its 森 decomposition omits that variant and derives 捺 for the lower-left final stroke. The [earlier API comparison](stroke-name-source-audit.json) preserves these complete sequences.
- **棻、濛、皙、脩:** the current ordinary-character name tables each have one fewer stroke than the Hanzi Writer file. **禸** is an additional exact-form count conflict: four recorded names against five outline strokes. It is rejected by the form adapter and must not be reported as a missing source entry.
- **莊 and related forms:** count-compatible Japanese labels can remain available as comparison even when a Chinese sequence has a different count. This does not authorize replacing Chinese geometry or labels.

## Collected material and evidence limits

The collection includes the pinned cnchar/order/Traditional packages, a full hanzilib release, historical cjklib naming/variant tables, the exact Make Me a Hanzi dictionary used by existing enrichment, Unicode 17 stroke terminology, Mainland stroke/component documents, Hong Kong component/teaching references, Taiwan manuals/name charts, the 20261028 CNS property/mapping release and KanjiVG r20260714. Unrelated fonts, speech binaries and other-language curricula are outside this bounded missing-name collection.

The downloaded GF 3002-1999 and GF 3003-1999 files are **eight-page excerpts**, not complete 20,902-character databases. GF 2001-2001 addresses turning-stroke classification in its stated printed-form context; GF 0014-2009 supplies component/naming context, not arbitrary occurrence stroke bindings. The 1997 stroke-order document is historical alongside GF 0023-2020. Taiwan teaching terminology, CNS sorting classes and Japanese path types retain their own scopes.

Mirrors and archival packaging are labeled in the acquisition manifest. Download success and official hosting do not constitute independent linguistic review or a blanket redistribution licence. Original notices and the manuals’ individual URL/checksum manifests are preserved.

| Download | Original bytes | PDF pages / verified snapshot members |
| --- | ---: | --- |
| [cn-gf0023](../importer/data/stroke-names/materials/raw/G-gf-0023-2020.pdf) | 51,412,684 | 581 pages |
| [cn-1997](../importer/data/stroke-names/materials/raw/G-stroke-order-1997.pdf) | 13,214,987 | 458 pages |
| [cn-gf3002](../importer/data/stroke-names/materials/raw/G-gf-3002-1999.pdf) | 6,730,497 | 8 pages |
| [cn-gf3003](../importer/data/stroke-names/materials/raw/G-gf-3003-1999.pdf) | 7,651,554 | 8 pages |
| [cn-gf2001](../importer/data/stroke-names/materials/raw/G-gf-2001-2001.pdf) | 5,039,255 | 11 pages |
| [cn-gf3001](../importer/data/stroke-names/materials/raw/G-gf-3001-1997.pdf) | 12,292,718 | 20 pages |
| [cn-gf0013](../importer/data/stroke-names/materials/raw/G-gf-0013-2009.pdf) | 583,875 | 7 pages |
| [cn-gf0014](../importer/data/stroke-names/materials/raw/G-gf-0014-2009.pdf) | 4,751,233 | 41 pages |
| [cn-calligraphy](../importer/data/stroke-names/materials/raw/G-calligraphy-guideline-2013.html) | 32,717 | SHA-256 verified |
| [hk-ncs](../importer/data/stroke-names/materials/raw/H-ncs-teaching-kit-part-2.pdf) | 1,770,386 | 115 pages |
| [hk-components](../importer/data/stroke-names/materials/raw/H-computer-glyph-component-guidelines.pdf) | 10,405,372 | 98 pages |
| [tw-principle](../importer/data/stroke-names/materials/raw/T-stroke-order-principles.pdf) | 377,371 | 7 pages |
| [tw-prompts](../importer/data/stroke-names/materials/raw/T-stroke-order-prompts.zip) | 16,144,520 | SHA-256 verified |
| [tw-embeds](../importer/data/stroke-names/materials/raw/T-animation-embed-urls.csv) | 975,091 | SHA-256 verified |
| [tw-teacher-errata](../importer/data/stroke-names/materials/raw/T-teacher-manual-errata.pdf) | 44,396 | 1 pages |
| [tw-teacher-strokes](../importer/data/stroke-names/materials/raw/T-teacher-stroke-names.html) | 678 | SHA-256 verified |
| [tw-stroke-names-1](../importer/data/stroke-names/materials/raw/T-fu2-1.jpg) | 127,922 | SHA-256 verified |
| [tw-stroke-names-2](../importer/data/stroke-names/materials/raw/T-fu2-2.jpg) | 124,025 | SHA-256 verified |
| [tw-cns-announcement](../importer/data/stroke-names/materials/raw/T-cns-11643-2-and-3-announcement-2007.html) | 83,091 | SHA-256 verified |
| [tw-studyweb](../importer/data/stroke-names/materials/raw/T-stroke-order-web-resources-2025.html) | 5,589 | SHA-256 verified |
| [cn-calligraphy-strokes](../importer/data/stroke-names/materials/raw/G-calligraphy-stroke-names-2013.jpg) | 44,278 | SHA-256 verified |
| [cn-calligraphy-rules](../importer/data/stroke-names/materials/raw/G-calligraphy-stroke-order-rules-2013.jpg) | 67,702 | SHA-256 verified |
| [tw-handbook-snapshot](../importer/data/stroke-names/materials/raw/T-stroke-order-handbook-online-snapshot.zip) | 62,476,676 | 1,312 members |
| [tw-teacher-snapshot](../importer/data/stroke-names/materials/raw/T-teacher-manual-online-snapshot.zip) | 29,595,931 | 698 members |
| [tw-principles-snapshot](../importer/data/stroke-names/materials/raw/T-standard-form-principles-online-snapshot.zip) | 15,149,582 | 353 members |
| [kanjivg-labeled-strokes](../importer/data/stroke-names/materials/raw/kanjivg-20260714.xml.gz) | 3,608,635 | SHA-256 verified |
| [cns-properties](../importer/data/stroke-names/materials/raw/CNS-20261028-Properties.zip) | 3,159,773 | SHA-256 verified |
| [cns-mappings](../importer/data/stroke-names/materials/raw/CNS-20261028-MapingTables.zip) | 813,039 | SHA-256 verified |
| [cns-release](../importer/data/stroke-names/materials/raw/CNS-20261028-release.txt) | 3,150 | SHA-256 verified |
| [cns-file-list](../importer/data/stroke-names/materials/raw/CNS-20261028-OpenDataFilesList.csv) | 4,464 | SHA-256 verified |
| [cns-license](../importer/data/stroke-names/materials/raw/CNS-license.html) | 13,309 | SHA-256 verified |
| [unicode-17-strokes](../importer/data/stroke-names/materials/raw/Unicode-17.0.0-U31C0.pdf) | 127,483 | 3 pages |
| [unicode-17-names](../importer/data/stroke-names/materials/raw/Unicode-17.0.0-NamesList.txt) | 2,061,500 | SHA-256 verified |
| [hanzilib-distribution](../importer/data/stroke-names/materials/raw/hanzilib-0.0.12.whl) | 10,695,741 | SHA-256 verified |
| [makemeahanzi-dictionary-txt](../importer/data/stroke-names/materials/raw/makemeahanzi-dictionary.txt) | 2,570,140 | SHA-256 verified |
| [makemeahanzi-README-md](../importer/data/stroke-names/materials/raw/makemeahanzi-README.md) | 9,268 | SHA-256 verified |
| [makemeahanzi-COPYING](../importer/data/stroke-names/materials/raw/makemeahanzi-COPYING) | 1,016 | SHA-256 verified |
| [makemeahanzi-LGPL](../importer/data/stroke-names/materials/raw/makemeahanzi-LGPL) | 9,767 | SHA-256 verified |
| [cjklib-strokeorder](../importer/data/stroke-names/materials/raw/cjklib-strokeorder.csv) | 15,698 | SHA-256 verified |
| [cjklib-strokes](../importer/data/stroke-names/materials/raw/cjklib-strokes.csv) | 1,709 | SHA-256 verified |
| [cjklib-characterdecomposition](../importer/data/stroke-names/materials/raw/cjklib-characterdecomposition.csv) | 728,792 | SHA-256 verified |
| [cjklib-localecharacterglyph](../importer/data/stroke-names/materials/raw/cjklib-localecharacterglyph.csv) | 78,126 | SHA-256 verified |
| [cjklib-radicalequivalentcharacter](../importer/data/stroke-names/materials/raw/cjklib-radicalequivalentcharacter.csv) | 6,821 | SHA-256 verified |
| [cjklib-kangxiradical](../importer/data/stroke-names/materials/raw/cjklib-kangxiradical.csv) | 7,231 | SHA-256 verified |

## Recommended stable policy

1. Keep reviewed exact-form names and their provenance first.
2. Expand exact Traditional naming lookup before using geometry estimates. Preserve source alternatives.
3. Bind any supplementary exact sequence only after checking actual Hanzi Writer count, order and shape. Keep all conflicting source candidates in the review record.
4. Treat component-derived sequences and donor transfers as a separate review tier, retaining exact glyph variants and occurrence scope. Approvals must be explicit and checksum-bound.
5. Keep correct animation with an unavailable name when support is insufficient. A broad CNS class or geometry estimate must not be presented as a recorded detailed name.

## Artifacts and regeneration

- [Full per-glyph audit JSON](missing-stroke-names.json): every selected exact glyph, candidate names, conflicts, geometry bindings, component context and family issues.
- [Per-record CSV](missing-stroke-names.csv): exact library IDs and family audit keys for filtering/review.
- [Complete baseline JSON](missing-stroke-names-baseline.json): raw tuples/order/visibility and actual current adapters.
- [Source guide](../importer/data/stroke-names/README.md), [download plan](../importer/data/stroke-names/materials/sources.json), [acquisition manifest](../importer/data/stroke-names/materials/manifest.json).

Large original downloads are present locally under the documented Git-ignored `materials/raw/` directory; the checked-in plan and manifests provide exact recovery and verification. None are deployed or loaded by the app.

Use Node plus an isolated Python environment containing `hanzilib==0.0.12`, SQLAlchemy and `pypdf[crypto]==7.4.0`. From the repository root:

```text
python scripts/acquire-stroke-name-materials.py --download
node scripts/audit-missing-stroke-names.mjs --write
python scripts/audit-stroke-name-materials.py --write
python scripts/acquire-stroke-name-materials.py --check
node scripts/audit-missing-stroke-names.mjs --check
python scripts/audit-stroke-name-materials.py --check
```

Only acquisition needs network access. The final check verifies source archives, original snapshot members, current catalogue/code inputs, every current geometry checksum and all generated report bytes.
