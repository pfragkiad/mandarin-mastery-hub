# Supplementary handwriting outlines

Sixty-four exact-code-point Mainland (`svgsZhHans`) character files for
Characters missing from Hanzi Writer Data (including `齉`, `茝`, `齁`, `拤`,
and `熥`) are generated independently by
`python scripts/import-character-stroke-supplements.py --write` / `--check`
from committed, checksum-pinned AnimCJK SVGs under
[character-review](../../../importer/data/stroke-names/character-review/README.md)
and indexed by `src/data/character-stroke-outlines.json`.

Eleven additional exact component files are generated independently by
`python scripts/import-component-stroke-supplements.py --write` / `--check` from
committed, checksum-pinned AnimCJK SVGs. They are indexed by the small
`src/data/component-stroke-outlines.json` manifest; the original manifest and
the ten previously reviewed files below remain unchanged. Six use Mainland
style and five explicitly use Japanese style. These are source-reviewed exact
code points, not new owner-approved look-alike links. See the
[complete component audit](../../../reports/component-stroke-name-audit.md) for
all source selections, naming versions, fallback-only forms and withheld count
conflicts. The converter changes only coordinate orientation and preserves
original path/median numbering. Regeneration is offline; `--verify-raw` also
rechecks the original Unicode, CNS and KanjiVG archives.

These public JSON files hold owner-reviewed exact-form geometry for selected forms missing from Hanzi Writer Data. `2ebf.json` covers the explicitly approved radical form U+2EBF (Taiwan-style 艹 linked by review). `2e86.json` (⺆), `725c.json` (牜), `2eb6.json` (⺶), `2ecf.json` (⻏) and `2ed7.json` (⻗) are AnimCJK Mainland outlines recorded under the same exact code point, found by scanning all radical-family forms Hanzi Writer Data lacks; their stroke counts match the radical file. `2eb4.json` (⺴, CJK RADICAL NET FOUR) is AnimCJK's Mainland 冗, linked by owner review because Unicode's EquivalentUnifiedIdeograph 17.0.0 maps U+2EB4 to U+5197 冗 and the radical file records ⺴ with 冗's four strokes. `2eaa.json` (⺪ → 𤴔), `2eb7.json` (⺷ → 𦍌) and `2eca.json` (⻊ → 𧾷, the left-side foot ending in 提) are AnimCJK Mainland outlines of the ideograph Unicode's EquivalentUnifiedIdeograph 17.0.0 maps each symbol to, linked by owner review after their strokes matched the radical file's recorded names one by one. ⺁ ⺧ 𧢲 have no reviewed outline and stay unrecorded; ⺁ is not linked to 厂 because its recorded first stroke is 撇 while 厂's outline starts with 横.

`src/data/supplementary-outlines.json` is the small imported manifest mapping covered glyphs to these URLs. `src/lib/character-enrichment.ts` consults it when loading geometry and preserves the actual outline source and style for Practice.

Generate files and the manifest with `python scripts/import-supplementary-outlines.py` from the repository root. The script uses its explicit owner-reviewed entries, downloads the recorded AnimCJK SVGs, converts coordinates into Hanzi Writer space, and checks the stroke count against the exact form's count in the generated `radical-strokes.json`. Regeneration requires network access to the recorded upstream source.

Preserve geometry, medians, source glyph, regional style, and license metadata together. Only the listed owner-reviewed mapping may connect a source outline to a form. Never fill a missing form with a similar glyph or infer paths from IDS structure.

These JSON files are checksum-bound geometry. `public/data/.gitattributes` keeps
their original bytes on every checkout, including recorded line endings. Do not
normalize them while validating a stroke binding.

See [the public data guide](../README.md), [the TypeScript data guide](../../../src/data/README.md), and [catalog.md](../catalog.md) for the surrounding loading contract.
