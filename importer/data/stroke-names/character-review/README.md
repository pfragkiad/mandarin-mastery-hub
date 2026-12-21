# Character-expansion exact AnimCJK stroke review

This directory stores the pinned, exact-code-point Mainland (`svgsZhHans`)
AnimCJK inputs for Characters records missing from Hanzi Writer Data 2.0.1
(including `齉` and four other Pinyin-coverage additions: `茝`, `齁`, `拤`,
`熥`). No font outlines, IDS-derived strokes, or non-Mainland substitutions
are included here.

| File / Directory | Purpose / consumer |
| --- | --- |
| `review.json` | Exact `Characters:<glyph>` tuple bindings, count-matched `svgsZhHans` outline paths, and stroke-name sources (`cnchar-order` runtime, `cnchar-trad`, `hanzilib`, or basic fallback). Consumed by `scripts/import-character-stroke-supplements.py`. |
| `source-manifest.json` | Pinned AnimCJK commit, raw SVG URLs, byte lengths, SHA-256 checksums, git blob SHAs, and license hashes verified offline by `scripts/import-character-stroke-supplements.py`. |
| [sources/](sources/README.md) | The 64 committed Mainland (`svgsZhHans`) AnimCJK SVG files plus preserved `ARPHICPL.txt` and `COPYING.txt` notices. |

Generate and verify runtime outputs offline from the repository root with:

```text
python scripts/import-character-stroke-supplements.py --write
python scripts/import-character-stroke-supplements.py --check
```
