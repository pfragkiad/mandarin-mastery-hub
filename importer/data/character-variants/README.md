# Character variant audit inputs

Offline primary-source files used by [`scripts/audit-character-variants.py`](../../../scripts/audit-character-variants.py) to audit and classify all 2,006 Simplified–Traditional pairs in [`public/data/character-variants-v1.4.0.json`](../../../public/data/character-variants-v1.4.0.json).

## Files and sources

- `tghb-2013/wikisource-tghb.html` — Rendered Wikisource HTML of the 2013 PRC State Council 《通用规范汉字表》 (including Appendix 1: 《规范字与繁体字、异体字对照表》, 3,120 rows and 52 footnotes).
- `tghb-2013/appendix1.json` — Parsed Appendix 1 rows and footnotes (`SHA-256: 219dea7796ad9f04f39556b1c4ff166805d214f4f0460fa25e562f18b6f3830f`).
- `tghb-2013/characters.json` — Official 8,105-character list from `jaywcjlove/table-of-general-standard-chinese-characters` (`ea539bfb164946a7aa71048954ac2bd4833098e7`, `SHA-256: 7f160db9811a7eee5a6cb5dc0ad5284eaa116a3ef674771dec79309dfce943ea`).
- `opencc-1.4.2/` — OpenCC `ver.1.4.2` dictionaries (`STCharacters.txt`, `TSCharacters.txt`, `STPhrases.txt`, `TSPhrases.txt`, `TWVariants.txt`, `TWVariantsRevPhrases.txt`, `HKVariants.txt`, `HKVariantsRevPhrases.txt`).
- [`../etymology/unihan/Unihan_Variants.txt`](../etymology/unihan/Unihan_Variants.txt) — Unicode Unihan 17.0.0 variant properties (`SHA-256: faf4a6b7484ef85203fcabd41317af47003754da86e485171448561f4a59b97d`).
- [`official-lexical-review.json`](official-lexical-review.json) — Browser-checked short extracts and factual summaries from exact Taiwan MOE/CNS11643 entries and a qualified Hong Kong committee document. Separates official Chinese/readings/variant identities from editorial English proposals and held secondary senses. Consumed by `audit-regional-character-import-sources.py`; its raw file hash is retained in the generated report. `.gitattributes` preserves these collected evidence bytes across checkouts. It contains no imported records, raw full-page snapshot claim or owner approvals.

## Regenerating / verifying

```bash
python scripts/audit-character-variants.py --write
python scripts/audit-character-variants.py --check
```

## Taiwan / Hong Kong coverage

The pair audit covers only existing application groups. Regional forms outside
those groups are inventoried separately by
[`scripts/audit-regional-character-coverage.py`](../../../scripts/audit-regional-character-coverage.py).
It compares every exact key from `TWVariants.txt` and `HKVariants.txt`, retaining
ordered alternatives and source lines, then locates exact catalogue rows and
related association notes. It writes the offline
[coverage report](../../../reports/taiwan-hong-kong-character-coverage.md) and its
[JSON evidence](../../../reports/taiwan-hong-kong-character-coverage.json).
It does not change runtime data or certify regional standards or lexical equivalence.

```bash
python scripts/audit-regional-character-coverage.py --write
python scripts/audit-regional-character-coverage.py --check
```

Upstream table checksums bind exact source bytes. The audit's JSON/TypeScript
fingerprints use CRLF-to-LF canonicalization only, so Git checkout newlines do not
produce false Windows/Unix mismatches. Other content changes still invalidate the
audit. Regression checks: `python scripts/audit-regional-character-coverage.test.py`.

The separate
[`audit-regional-character-import-sources.py`](../../../scripts/audit-regional-character-import-sources.py)
checks missing exact forms against the pinned Unicode 17 archive, the reading
manifest's CC-CEDICT export and the preserved Wiktionary subset. It writes the
[lexical-source report](../../../reports/regional-character-import-sources.md) and
[exact evidence](../../../reports/regional-character-import-sources.json), plus
[the official alternatives review](../../../reports/regional-character-official-review.md), with
each source's actual readings/English, aggregate-vs-per-reading scope and review
findings shown explicitly. Its read-only Node bridge,
[`export-regional-review-context.mjs`](../../../scripts/export-regional-review-context.mjs),
uses shared hydration/reading adapters to show existing source-mentioned Characters
records with current readings and validated per-reading meanings. These records
are context only, never borrowed definitions for a missing glyph. The editorial
findings bind the unchanged Unihan archive and CC-CEDICT release; source changes
require rechecking them. The audit requires the existing
ignored Unicode archive at
`../stroke-names/component-review/raw/Unihan-17.0.0.zip` and never imports records.

```bash
python scripts/audit-regional-character-import-sources.py --write
python scripts/audit-regional-character-import-sources.py --check
```

The official alternatives cover all six formerly missing descriptions using
direct Chinese definitions or exact variant descriptions. English translated from
those pages is labelled editorial, never official English. The Taiwan entries
retain regional scope; the Hong Kong document is a preliminary analysis quoting
a character-query system, not a final standard. Additional per-reading senses
remain held where evidence is incomplete. This audit never imports records,
rewrites a base source, assigns geometry or copies a related glyph's full lexicon.
