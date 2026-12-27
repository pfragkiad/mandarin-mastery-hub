# BabelStone-derived stroke candidate audit

**Derived from character occurrences (unverified).** This audit and its separate runtime metadata handoff change no catalogue, source trees, occurrence bindings, recorded outlines or frontend behavior.

64 exact target glyphs / 64 record identities; 247 direct-G occurrences. 53 candidate sequences.

The [JSON audit](audit.json) retains every source tuple, path, rejected/secondary occurrence, exact record kind and checksum. [Candidates](candidates.json) contain the derived subset only. [Geometry inspection](geometry.html) renders the original compound paths, medians and zero-based stroke numbers; blue selections are occurrence-scoped.

Each inferred case carries its own `inferred: true` flag and `inferenceNote`, naming its supporting parent examples and retaining any exceptions. The other cases receive no inferred-order note.

The frontend data handoff is [`/data/inferred-stroke-orders.json`](../../public/data/inferred-stroke-orders.json); its [contract](../../public/data/INFERRED_STROKE_ORDERS.md) describes exact-ID lookup and required parent-binding checks. UI implementation is separate.

## 𠂆 test case

BabelStone records **反 → ⿸𠂆又** (direct-G). Its Hanzi decomposition is **⿸厂又**. **厂 and 𠂆 remain different exact glyphs.** The 厂 mapping is not renamed, transferred or treated as identity evidence. Candidate strokes require independent inspection of the original compound geometry, with 又 and the other parent parts accounted for. 戶 → ⿸𠂆{50} retains opaque token {50}; the 尸 mapping does not define 𠂆’s boundary.

Result: **derived-candidate-with-exceptions**, with a **2-stroke** candidate **撇 → 撇** from 反/斤/盾/质. Both strokes travel leftward/downward: a short upper sweep followed by the long descending left stroke. These are descriptions of compound medians, not standalone paths.

| Parent | Direct-G expression / qualifiers | Selected indices (zero-based) | Recorded names | Finding |
| --- | --- | --- | --- | --- |
| 㐆 | ⿸⿸𠂆𫜹𠃌 / GTJ | [0, 1] | 撇 · 竖撇 | recorded-stroke-name-disagreement |
| 反 | ⿸𠂆又 / GHPV | [0, 1] | 撇 · 撇 | candidate-reference-occurrence |
| 戶 | ⿸𠂆{50} / GHTKP | None | — | ambiguous-boundary |
| 斤 | ⿸𠂆丅 / GHTJKPV | [0, 1] | 撇 · 撇 | same-recorded-names-order-and-median-direction-within-tolerance |
| 盾 | ⿸𠂆𥃭 / GHTJKPV | [0, 1] | 撇 · 撇 | same-recorded-names-order-and-median-direction-within-tolerance |
| 虒 | ⿸𠂆虎 / GHTJKP | [0, 1] | 撇 · 竖撇 | recorded-stroke-name-disagreement |
| 质 | ⿸𠂆⿱十贝 / G | [0, 1] | 撇 · 撇 | same-recorded-names-order-and-median-direction-within-tolerance |

㐆 and 虒 retain **撇 → 竖撇** as recorded name exceptions. 戶 stays **ambiguous-boundary**: its 尸 mapping already consumes [1,2,3], leaving only [0]. A putative [0,3] span would split that mapping and change the upper-stroke direction; it is not accepted. All clear occurrences are in an upper-left enclosure, so **compound-position bias remains**.

## Results

| Target | Record identities | Status | Candidate strokes | Clear / all occurrences |
| --- | --- | --- | --- | --- |
| 㕣 U+3563 | Characters:㕣 | conflict | — | 2 / 2 |
| 㗊 U+35CA | Characters:㗊 | derived-candidate-single-parent | 竖 · 横折 · 横 · 竖 · 横折 · 横 · 竖 · 横折 · 横 · 竖 · 横折 · 横 | 1 / 1 |
| 㚒 U+3692 | Characters:㚒 | derived-candidate-single-parent | 横 · 撇 · 点 · 撇 · 点 · 撇 · 捺 | 1 / 1 |
| 㚘 U+3698 | Characters:㚘 | derived-candidate-with-exceptions | 横 · 横 · 撇 · 点 · 横 · 横 · 撇 · 捺 | 3 / 3 |
| 㡀 U+3840 | Characters:㡀 | derived-candidate-unanimous | 点 · 撇 · 竖 · 横折钩 · 竖 · 撇 · 点 | 2 / 2 |
| 㦰 U+39B0 | Characters:㦰 | derived-candidate-single-parent | 竖撇 · 捺 · 竖撇 · 捺 · 横 · (name unavailable) · (name unavailable) · (name unavailable) | 1 / 1 |
| 㸒 U+3E12 | Characters:㸒 | derived-candidate-single-parent | 撇 · 点 · 点 · 撇 · 撇 · 横 · 竖 · 横 | 1 / 1 |
| 㸚 U+3E1A | Characters:㸚 | derived-candidate-unanimous | 撇 · 点 · 撇 · 点 · 撇 · 点 · 撇 · 点 | 2 / 2 |
| 㹜 U+3E5C | Characters:㹜 | derived-candidate-single-parent | 横 · 竖撇 · 捺 · 点 · 横 · 竖撇 · 捺 · 点 | 1 / 1 |
| 㽞 U+3F5E | Characters:㽞 | derived-candidate-with-exceptions | 竖 · 横折 · 横 · 竖 · 横折 · 横 · 竖 · 横折 · 横 · 竖 · 横 | 2 / 2 |
| 䀠 U+4020 | Characters:䀠 | derived-candidate-single-parent | 竖 · 横折 · 横 · 横 · 横 · 竖 · 横折 · 横 · 横 · 横 | 1 / 1 |
| 䏍 U+43CD | Characters:䏍 | derived-candidate-single-parent | 撇折 · 点 · 竖 · 横折钩 · 横 · 横 | 1 / 1 |
| 䒑 U+4491 | Characters:䒑 | derived-candidate-with-exceptions | 点 · 撇 · 横 | 13 / 13 |
| 䖒 U+4592 | Characters:䖒 | derived-candidate-single-parent | 竖 · 横 · 横撇 / 横钩 · 竖撇 / 撇 · 横 · 竖弯钩 · 横 · 竖 · 横折 · 横 · 点 · 撇 · 提 | 1 / 1 |
| 䖝 U+459D | Characters:䖝 | derived-candidate-with-exceptions | 撇 · 竖 · 横折 · 横 · 竖 · 横 · 点 | 3 / 3 |
| 䖵 U+45B5 | Characters:䖵 | derived-candidate-unanimous | 竖 · 横折 · 横 · 竖 · 横 · 点 · 竖 · 横折 · 横 · 竖 · 横 · 点 | 7 / 7 |
| 䡛 U+485B | Characters:䡛 | derived-candidate-single-parent | 横 · 竖 · 横折 · 横 · 横 · 横 · 竖 · 横 · 竖 · 横折 · 横 · 横 · 横 · 竖 | 1 / 1 |
| 仒 U+4ED2 | Characters:仒 | derived-candidate-single-parent | 撇 · 捺 · 点 · 点 | 1 / 1 |
| 凷 U+51F7 | Characters:凷 | derived-candidate-single-parent | 横 · 竖 · 横 · 竖弯 / 竖折 · 竖 | 1 / 1 |
| 卝 U+535D | Characters:卝 | conflict | — | 3 / 3 |
| 夐 U+5910 | Characters:夐 | ambiguous-boundary | — | 0 / 1 |
| 夒 U+5912 | Characters:夒 | derived-candidate-single-parent | 横 · (name unavailable) · (name unavailable) · 横折 · 横 · (name unavailable) · (name unavailable) · 竖 · 横 · (name unavailable) · 提 · 横折 · 横 · 竖弯钩 · 撇 · 点 · 撇 · 横撇\|横钩 · 捺 | 1 / 1 |
| 奞 U+595E | Characters:奞 | derived-candidate-with-exceptions | 横 · 竖撇 / 撇 · 捺 · 撇 · 竖 · 点 · 横 · 横 · 横 · 竖 · 横 | 2 / 2 |
| 奻 U+597B | Characters:奻 | derived-candidate-single-parent | 撇点 · 撇 · 横 · 撇点 · 撇 · 横 | 1 / 1 |
| 寍 U+5BCD | Characters:寍 | derived-candidate-single-parent | 点 · 点 · 横撇 / 横钩 · 点 · 扁斜钩 / 斜钩 / 卧钩 · 点 · 点 · 竖 · 横折 · 竖 · 竖 · 横 | 1 / 1 |
| 尓 U+5C13 | Characters:尓 | ambiguous-boundary | — | 0 / 1 |
| 沝 U+6C9D | Characters:沝 | derived-candidate-single-parent | 竖钩 · 横撇\|横钩 · 撇 · 点 · 竖钩 · 横撇\|横钩 · 撇 · 捺 | 1 / 1 |
| 笓 U+7B13 | Characters:笓 | derived-candidate-single-parent | 撇 · 横 · 点 · 撇 · 横 · 点 · 横 · 竖提 · 撇 · 竖弯钩 | 1 / 1 |
| 萈 U+8408 | Characters:萈 | derived-candidate-single-parent | (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) | 1 / 1 |
| 𠂆 U+20086 | Characters:𠂆 | derived-candidate-with-exceptions | 撇 · 撇 | 6 / 7 |
| 𠂔 U+20094 | Characters:𠂔 | derived-candidate-with-exceptions | 撇 · 竖折折钩 · 竖 · 撇 | 3 / 3 |
| 𠂢 U+200A2 | Characters:𠂢 | conflict | — | 4 / 4 |
| 𠂤 U+200A4 | Characters:𠂤 | derived-candidate-with-exceptions | 撇 · 竖 · 横折 · 横 · 横折 · 横 | 6 / 6 |
| 𠃓 U+200D3 | Characters:𠃓 | derived-candidate-with-exceptions | 横折折折钩\|横撇弯钩 · 撇 · 撇 | 12 / 12 |
| 𠤎 U+2090E | Characters:𠤎 | derived-candidate-with-exceptions | 撇 · 竖弯钩 | 4 / 4 |
| 𠬝 U+20B1D | Characters:𠬝 | derived-candidate-with-exceptions | 横折钩 · 竖 · 横撇\|横钩 · 捺 | 4 / 4 |
| 𠬤 U+20B24 | Characters:𠬤 | derived-candidate-with-exceptions | 横撇\|横钩 · 捺 · 横 · 横 · 竖 | 9 / 9 |
| 𠬶 U+20B36 | Characters:𠬶 | derived-candidate-with-exceptions | 横折 · 横 · 横 · 点2 · 横撇\|横钩 · 横撇\|横钩 · 捺 | 5 / 5 |
| 𡈼 U+2123C | Characters:𡈼 | derived-candidate-single-parent | 撇 · 横 · 竖 · 横 | 1 / 1 |
| 𡗗 U+215D7 | Characters:𡗗 | derived-candidate-unanimous | 横 · 横 · 横 · 撇 · 捺 | 6 / 6 |
| 𡨄 U+21A04 | Characters:𡨄 | derived-candidate-with-exceptions | 点 · 点2 · 横撇\|横钩 · 横 · 横 · 竖 · 竖 · 横 · 撇 · 捺 | 11 / 11 |
| 𡴎 U+21D0E | Characters:𡴎 | derived-candidate-single-parent | 竖折 · 竖 · 竖撇 · 撇 · 竖 · 横折 · 横 · 横折 · 横 | 1 / 1 |
| 𡿺 U+21FFA | Characters:𡿺 | derived-candidate-unanimous | 撇点 · 撇点 · 撇点 · 撇 · 竖 · 横折 · 撇 · 点 · 横 | 3 / 3 |
| 𢀖 U+22016 | Characters:𢀖 | derived-candidate-with-exceptions | 横撇\|横钩 · 点 · 横 · 竖 · 横 | 17 / 17 |
| 𢇇 U+221C7 | Characters:𢇇 | conflict | — | 2 / 2 |
| 𢦏 U+2298F | Characters:𢦏 | derived-candidate-with-exceptions | 横 · 竖 · 横 · 斜钩\|卧钩 · 撇 · 点 | 7 / 7 |
| 𢼸 U+22F38 | Characters:𢼸 | conflict | — | 2 / 2 |
| 𣏟 U+233DF | Characters:𣏟 | derived-candidate-with-exceptions | 横 · 竖 · 撇 · 点 · 横 · 竖 · 撇 · 捺 | 2 / 2 |
| 𣪠 U+23AA0 | Characters:𣪠 | derived-candidate-with-exceptions | (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) · (name unavailable) | 3 / 3 |
| 𤇾 U+241FE | Characters:𤇾 | conflict | — | 12 / 12 |
| 𤔔 U+24514 | Characters:𤔔 | conflict | — | 2 / 2 |
| 𥁕 U+25055 | Characters:𥁕 | conflict | — | 8 / 8 |
| 𥝢 U+25762 | Characters:𥝢 | derived-candidate-with-exceptions | 撇 · 横 · 竖 · 撇 · 点 · 撇 · 横折钩 · 撇 | 3 / 3 |
| 𦐇 U+26407 | Characters:𦐇 | derived-candidate-unanimous | 竖 · 横折 · 横 · 横 · 横折钩 · 点 · 提 · 横折钩 · 点 · 提 | 7 / 7 |
| 𦥑 U+26951 | Components:𦥑 | derived-candidate-with-exceptions | 撇 · 竖 · 横 · 横 · 横折 · 横 · 横 | 9 / 9 |
| 𦥯 U+2696F | Characters:𦥯 | derived-candidate-with-exceptions | 撇 · 竖 · 横 · 横 · 撇 · 点 · 撇 · 点 · 横折 · 横 · 横 · 点 · 横撇 / 横钩 | 3 / 3 |
| 𧴪 U+27D2A | Characters:𧴪 | derived-candidate-unanimous | 竖 · 点 · 撇 · 竖 · 横折 · 横 · 横 · 横 · 撇 · 点 | 3 / 3 |
| 𪧷 U+2A9F7 | Characters:𪧷 | derived-candidate-single-parent | 撇 · 横撇\|横钩 · 点 · 横 · 竖钩 · 点 | 1 / 1 |
| 𫇦 U+2B1E6 | Characters:𫇦 | derived-candidate-with-exceptions | 横 · 竖 · 竖 · 点2 · 横撇\|横钩 | 12 / 12 |
| 𫔭 U+2B52D | Characters:𫔭 | derived-candidate-single-parent | 点 · 竖 · 横折钩 · 横 · 横 · 撇 · 竖 | 1 / 1 |
| 𬛸 U+2C6F8 | Characters:𬛸 | conflict | — | 3 / 3 |
| 𬜯 U+2C72F | Characters:𬜯 | derived-candidate-unanimous | 横 · 竖 · 竖 · 横 · 竖 · 横折钩 · 撇 · 点 · 撇 · 点 | 5 / 5 |
| 𰀡 U+30021 | Characters:𰀡 | derived-candidate-with-exceptions | 竖 · 竖 · 横撇\|横钩 · 捺 | 5 / 5 |
| 𰃮 U+300EE | Characters:𰃮 | derived-candidate-with-exceptions | 点 · 点 · 撇 · 点2 · 横撇\|横钩 | 6 / 6 |

## Method and limits

Zero-based ordered stroke indices. Normalize x/y separately to the whole selected occurrence bounds (writer y-up), retain original median vertices and resample 17 arc-length points. Require verbatim recorded names and relative order, endpoint directions within 20 degrees and per-stroke RMS <= 0.18 in normalized coordinates; readable eight-sector direction labels are retained. This tolerance is an audit heuristic, not certification of exact shape. Names are exact-glyph/count-matched source sequences; obvious basic-name/median-direction contradictions are retained as recordedName but leave candidate name null. Complex type labels retain their source uncertainty; no replacement type is inferred. Missing/ambiguous names prevent unanimous classification; missing names alone never establish a conflict. One vote per distinct parent; no strict majority is conflict. One clear parent is single-parent. Additional usable ambiguous occurrences are exceptions.

A reviewed boundary is an AI audit finding, never owner approval. Graphical membership alone cannot establish boundaries. Original mapping labels and unknown strokes remain in the inspection evidence. All other strokes must be accounted for before accepting a boundary; overlapping or partly consumed neighboring components stay ambiguous. Parent kinds are separate identities, but one glyph never supplies two independent parent votes.

Only exact recorded standalone parent geometry with matching tree, raw geometry SHA-256, count and a valid full recorded mapping partition is usable. Missing/derived parent geometry cannot feed another derivation. Secondary non-direct-G expressions contribute no primary votes. Numbered/PUA tokens remain opaque. Source-only tokens without an exact catalogue/family-form record remain in the eligibility inventory.

Checksums for repository-owned text use UTF-8 with CRLF converted to LF **only**; Unicode, meaningful whitespace and ordering remain exact. Downloaded/pinned archives and all recorded geometry use original bytes. A stale review fails generation/checking; neither geometry nor historical bindings are normalized or refreshed.

Derived from recorded compound occurrences, not a recorded standalone stroke-order standard. Parent-extracted paths and medians support Trace/Recall with the inference note and retained exceptions. No missing paths, lexical identity, pronunciation or radical assignments are invented.

## Reproduce

From the repository root:

```sh
python scripts/audit-babelstone-stroke-candidates.py --write
python scripts/audit-babelstone-stroke-candidates.py --check
python scripts/audit-babelstone-stroke-candidates.test.py
```

Requires local repository data, Node and the installed cnchar-order 3.2.6 bytes matching the pinned npm archive. No network, runtime regeneration or source downloads occur.
