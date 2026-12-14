# Complementary stroke-name import

Imported **2350 exact glyph sequences** covering **2783 raw record IDs** and **11 previously unrecorded family selections**.

Across the original **9608 distinct exact glyphs** (including family-only selections), **9231 have existing or supplementary sequences**: **8143 have one displayed choice at every stroke**; **1088 retain at least one slash alternative**. These are naming-coverage/display counts, not counts of independently certified correct glyphs. Previously accepted alternative/derived radical presentations remain separately governed by their native records.

- hanzilib: 557 glyphs.
- cnchar-trad: 1793 glyphs.

| Tier | Glyphs |
| --- | ---: |
| exact-recorded-complement | 923 |
| component-derived-version | 535 |
| conflicting-source-version | 892 |

Existing recorded names, accepted radical alternatives and the explicitly permitted derived-radical presentation keep their priority. The supplement is lazy runtime data and is accepted only for its exact glyph, original outline checksum and complete stroke count. Family selections additionally require an exact recorded form key. Raw catalogue/family rows and geometry are unchanged.

Source records and provisional versions remain distinct; neither imports independent shape/order certification or new owner approvals. The app marks provisional versions `ver.`, basic geometry estimates `est.`, and slash alternatives with the existing ambiguity marker. Original names, source glyph index/locale where applicable, alternatives and source provenance remain in the sidecar. Stroke-label typography and the known 点2 tag are adapted for display only. Name readings use recorded catalogue/family syllables and the pinned cnchar spelling table.

## Owner-requested resolution policy

1. Keep all existing names first; do not overwrite recorded radical/character sequences.
2. Use the actual Hanzi Writer median at the bound position to arbitrate clearly straight basic directions. The conservative arbiter does not distinguish dot versus right-falling by length or claim to classify curved/compound stroke conventions.
3. Name length never validates or resolves a name. For unresolved mixed-length source conflicts, show all alternatives with the longer label first only as an explicitly estimated fallback. Original recorded names keep priority; supplementary references never overwrite them.
4. When no usable source sequence fits, show a labeled basic estimate for every drawn stroke, including radical forms and count conflicts. Missing outlines remain unavailable; no paths are invented.

The retired length convention previously selected **1131** of **2129** disputed positions by name length. Those historical counts are retained for the [frozen review](stroke-name-longer-priority-review.md), not used as current correctness or resolution counts. The current handoff has **1135 positions** with explicitly estimated mixed-length alternatives. The conservative geometry arbiter resolves **59** more; the remaining whole-character disagreements are grouped in the [batch review](stroke-name-review-batches.md) and its [visual viewer](stroke-name-review-batches.html).

The [website review](stroke-name-web-review.md) checked **531 positions** and selected matching detailed dictionary names for **398**. Those exact-position source versions retain their original alternatives, website attribution and provisional status; published alternatives and different-order forms remain unresolved.

The [smaller-group review](stroke-name-smaller-groups-web-review.md) checked another **408 positions** in 17 groups and selected **333** detailed source names. It additionally rejects website sequences with clear basic-direction/order contradictions against the bound Hanzi Writer medians. Curved/compound conventions are unassessed; lack of a detected contradiction does not certify the full sequence.

| Held reason | Glyphs |
| --- | ---: |
| no-current-outline | 24 |
| existing-unverified-derivation | 9 |
| mapped-component-review-candidate | 258 |
| five-class-reference-only | 31 |
| existing-recorded-alternatives | 4 |
| current-sequence-count-conflict | 5 |
| regional-label-reference-only | 48 |

**鱻 receives an explicitly provisional 33-stroke source version.** Its second strokes are 横钩 in hanzilib, while the three mapped 魚 donors suggest 横撇. Their fit remains unestablished. The separate mapped-component batch shows all three positions (2, 13, 24) as 横撇 / 横钩 for review; no donor transfer is silently treated as a recorded parent name.

[Full decisions](stroke-name-import.json) · [Frozen pre-import audit](missing-stroke-names.md) · [Runtime data contract](../public/data/stroke-names/README.md)

Generate/check offline with `python scripts/import-stroke-name-supplements.py --write` / `--check`. The earlier missing-name baseline and its material audit are historical pre-import snapshots; their live-adapter checks will intentionally differ after this integration. Preserve those inputs for reproducibility of the selection rather than regenerating them over the evidence.
