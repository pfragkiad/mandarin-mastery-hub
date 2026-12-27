# Source-attested stroke constructions

This separate review adds **70 drawable Characters records** to native Draw,
Trace and Recall: **69 repeated forms and 冇's removal of 有's inner horizontals**.
Source membership supports the construction; the geometry and writing convention
remain explicitly inferred. The owner selected repeated-part order top to bottom,
then left to right. AI review of each case is not owner or scholarly certification.

| File | Purpose / consumer |
| --- | --- |
| `construction-review.json` | Frozen exact catalogue rows, original source entry/text hashes/locators, graphical construction, reviewed layout slots, source outlines and selected stroke indices. Imported by `scripts/source_derived_strokes.py`; never automatically refreshed to conceal changed evidence. |
| `audit.json` | Generated inventory, source metadata, exact input fingerprints, practice counts and retained exceptions. Offline audit; its portable fingerprint is bound by the runtime index. |
| `audit.md` | Generated human-readable results and reproduction commands. |
| `geometry.html` | Paired exact-code-point font and exported practice paths for all additions. Open locally; fonts load from the existing repository. The font is a review aid, never identity or stroke evidence by itself. |

The generator is `scripts/source_derived_strokes.py`, called by
`python scripts/audit-babelstone-stroke-candidates.py --write` / `--check`.
It augments the existing [runtime handoff](../../public/data/INFERRED_STROKE_ORDERS.md)
and writes separate [geometry assets](../../public/data/inferred-stroke-outlines/README.md).
The [BabelStone occurrence audit](../babelstone-stroke-candidates/README.md)
retains its own 53 cases and direct-G rules unchanged.

All source paths come from exact original recorded outlines. Repeated parts use
positive scaling/translation; every recorded curve command, control point and
median vertex survives. Stroke order inside a source part is unchanged. For 冇,
only the reviewed two inner horizontal strokes are removed. A derived glyph
never supplies another glyph's geometry: 𣡾 uses original 果 four times, 𡦪 uses
original 子 six times, and 𩙡 uses original 風 four times.

Contextual forms stay exact: 𠆧 uses separately recorded 亻 on the left and 人
on the right. The review binds 亻's family 9 / form key `9-1`; this grants no
standalone identity alias. Original catalogue, family, source-tree, etymology
and geometry records are unchanged.

The runtime retains count differences for 䖃 (24 practice / 27 catalogue) and
𤆁 (36 / 35), plus the recorded cnchar-order name alternatives for 燚 and 犇.
Native scoring refers to the inferred practice form.

Repository-owned text fingerprints canonicalize UTF-8 CRLF to LF **only**.
Tests verify LF and CRLF checkouts. Original source archives, geometry, fonts,
indexed source shards and runtime geometry assets retain exact byte SHA-256;
no upstream hash or bytes are normalized or refreshed.

Wiktionary text retains individual source/history links and full dataset notices
in the runtime index/audit (English Wiktionary contributors, Kaikki/Wiktextract;
CC BY-SA 4.0). Geometry carries its independent original source/license. See
[the source notes guide](../../public/data/etymology/wiktionary/README.md) and
[Hanzi Writer Data attribution](../../public/data/hanzi-writer-data/README.md).

Tests: `python scripts/source-derived-strokes.test.py`,
`npx vitest run src/lib/inferred-stroke-orders.test.ts`, and
`node scripts/inferred-stroke-practice.test.mjs` (246 native rounds over all
123 inferred forms).
