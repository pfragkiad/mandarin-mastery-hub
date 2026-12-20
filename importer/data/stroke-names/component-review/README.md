# Non-character component stroke review

This phase covers exact Components records absent from the Characters library and
the radical-form inventory. Library membership is a scope filter, not a claim that
a Unicode ideograph has no lexical use. Meanings, readings and identities stay intact.

`animcjk-inventory.json` preserves complete parsed directory listings for the pinned
AnimCJK revision, including exact-code-point hits and confirmed absences across
Mainland, Taiwan, Japanese and Korean normal/special sets. No shape substitutions
or parent-to-component name transfers are allowed. Source SVGs are recorded geometry;
their medians are not a source of compound stroke terminology. Regional styles and
count/order disagreements remain separate.

All 22 scoped records have an exact tuple-bound decision in `review.json`.
Eleven count-matched source outlines and nine provisional naming versions are
imported; two outlined forms use the basic fallback only. Three count conflicts
and six missing exact outlines remain explicit. Unicode 17 confirms the original
counts in all 22 tuples, so the different CNS/AnimCJK counts do not override them.
There are no new owner approvals and no character-reading/meaning changes.

| Input | Purpose / consumer |
| --- | --- |
| `review.json` | Exact component tuples, selected original SVGs, naming-source kind and held decisions; consumed by the component importer and audit. |
| `source-manifest.json` | Pinned AnimCJK source URLs, code points, original SVG and licence hashes; the importer verifies all candidates, including withheld counts/styles. |
| `sources/` | 26 small original SVGs, copyright notices and Arphic Public License, committed byte-for-byte; see [sources/README.md](sources/README.md). |
| `kanjivg-extracts.json` | Attributed Japanese stroke-type tags in original path order, with raw archive hash and unassessed subtype suffixes. Provisional regional naming evidence only. |
| `unicode-stroke-types.json` | Exact Unicode NamesList abbreviations for the used stroke-symbol range, with raw source hash. Prevents selecting an arbitrary Chinese label where historical definitions share one printed symbol. |
| `unihan-counts.json` | Original Unicode 17 kTotalStrokes rows for every scoped glyph; preserves conflicting count evidence and original-source priority. |
| `cns-reference-coverage.json` | Exact CNS matches for 19 scoped glyphs, raw archive hashes and recorded five-class sequences; never a source of guessed compound names or filled outlines. |
| `animcjk-inventory.json` | Complete parsed normal/special directory lists for all four language sets, pinned revision and exact matches/absences. |
| `raw/` | Local large original archive snapshots; URLs/checksums are in the extracts and existing material manifest. See [raw/README.md](raw/README.md). |

Generate/check runtime files offline with
`python scripts/import-component-stroke-supplements.py --write` / `--check`.
It emits `public/data/supplementary-outlines/<hex>.json`, the small
`src/data/component-stroke-outlines.json` manifest, and the lazy
`public/data/stroke-names/component-supplements.json` sidecar. The original
supplementary manifest and native name tables stay untouched. Add `--verify-raw`
to reparse the archived Unicode, CNS and KanjiVG sources.

`node scripts/audit-component-stroke-names.mjs --write` / `--check` generates the
[complete report](../../../../reports/component-stroke-name-audit.md) and its JSON
companion through the actual shared adapters. Four importer gate tests and the
component runtime tests cover exact identities, counts, regions, stale hashes,
retry and basic fallback. The full stroke delivery runner includes all data checks.

KanjiVG stroke-type extracts/name versions retain Copyright (C) 2009–2013 Ulrich
Apel, [KanjiVG attribution](https://kanjivg.tagaini.net/) and
[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The original
hanzilib/cjklib names retain LGPL-3.0-or-later attribution; original SVG outlines
remain under the Arphic Public License. These datasets are aggregated with their
individual provenance, not relicensed as a single source.
