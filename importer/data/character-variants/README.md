# Character variant audit inputs

Offline primary-source files used by [`scripts/audit-character-variants.py`](../../../scripts/audit-character-variants.py) to audit and classify all 2,006 Simplified–Traditional pairs in [`public/data/character-variants-v1.4.0.json`](../../../public/data/character-variants-v1.4.0.json).

## Files and sources

- `tghb-2013/wikisource-tghb.html` — Rendered Wikisource HTML of the 2013 PRC State Council 《通用规范汉字表》 (including Appendix 1: 《规范字与繁体字、异体字对照表》, 3,120 rows and 52 footnotes).
- `tghb-2013/appendix1.json` — Parsed Appendix 1 rows and footnotes (`SHA-256: 219dea7796ad9f04f39556b1c4ff166805d214f4f0460fa25e562f18b6f3830f`).
- `tghb-2013/characters.json` — Official 8,105-character list from `jaywcjlove/table-of-general-standard-chinese-characters` (`ea539bfb164946a7aa71048954ac2bd4833098e7`, `SHA-256: 7f160db9811a7eee5a6cb5dc0ad5284eaa116a3ef674771dec79309dfce943ea`).
- `opencc-1.4.2/` — OpenCC `ver.1.4.2` dictionaries (`STCharacters.txt`, `TSCharacters.txt`, `STPhrases.txt`, `TSPhrases.txt`, `TWVariants.txt`, `TWVariantsRevPhrases.txt`, `HKVariants.txt`, `HKVariantsRevPhrases.txt`).
- [`../etymology/unihan/Unihan_Variants.txt`](../etymology/unihan/Unihan_Variants.txt) — Unicode Unihan 17.0.0 variant properties (`SHA-256: faf4a6b7484ef85203fcabd41317af47003754da86e485171448561f4a59b97d`).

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
