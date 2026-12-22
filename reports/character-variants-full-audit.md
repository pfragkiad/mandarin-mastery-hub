# Full Simplified–Traditional Variant Audit (2,006 Pairs)

Audited: 2026-12-14.
Generator/checker: [`scripts/audit-character-variants.py`](../scripts/audit-character-variants.py).
Output dataset: [`public/data/character-variants-v1.4.0.json`](../public/data/character-variants-v1.4.0.json).

## Summary

All **2,006** Simplified–Traditional pairs across **1,965** groups in `character-variants-v1.4.0.json` are now verified and classified against pinned primary sources. **0** pairs remain unverified.

| Category | Count | Storage & UI behavior |
| --- | ---: | --- |
| Previously reviewed `associationNotes` (preserved verbatim) | 114 | `associationNotes` (existing classifications & drawers preserved) |
| Verified 1-to-1 (`2013 Appendix 1` + `OpenCC 1.4.2`, no TW/HK diff) | 1,617 | `verified1to1` (`simplified → traditional → 2013 row`); suppresses the unverified-pair caveat |
| Newly added `regional_variant` | 102 | `associationNotes` (2013 printed glyph differs, Xin Zixing / 8,105-table glyph differences, bound radicals, or out-of-table glyphs) |
| Newly added `orthographic_variant` | 85 | `associationNotes` (listed in 2013 Appendix 1 `[...]` orthographic-variant column) |
| Newly added `context_dependent_not_error` | 53 | `associationNotes` (2013 Appendix 1 `～` / split / footnote, `倒霉`, `于→於`, `吣→唚`, `着→著`, or OpenCC phrase-level splits); split onto separate cards |
| Newly added `traditional` (with regional/alternate note) | 34 | `associationNotes` (2013 traditional-column form with TW/HK glyph note, OpenCC alternate form, or radical-name note) |
| Newly added `attested_alternate_form` | 1 | `associationNotes` (`彝→彞`, attested in Unihan, absent from 2013 Appendix 1 and OpenCC) |
| **Total** | **2,006** | **100% covered** |

## Three separate facts (corrected 2026-12-22)

One-to-one correspondence, relationship type and regional preference are recorded separately:

- **Official simplification pairs** (`verified1to1`, e.g. 数 ↔ 數, Appendix 1 row 2999) are one-to-one, and the traditional form is the same in Taiwan and Hong Kong.
- **Printed-shape pairs** (新旧字形, 67 `regional_variant` notes such as 兑 ↔ 兌, 黄 ↔ 黃) are also one-to-one, but are not simplifications. Regional use is stated only from the pinned OpenCC tables: for the 12 pairs where `HKVariants.txt` maps the older shape back to the mainland one (兑, 囱, 悦, 愠, 户, 榅, 氲, 温, 税, 脱, 腽, 蜕), the note says the mainland and Hong Kong standards share a shape and only Taiwan differs. "Taiwan/Hong Kong" is never asserted as one bloc for them.
- **着 ↔ 著** is `context_dependent_not_error`: both are standard mainland characters with different uses, and only Taiwan's convention writes 著 for both (`TWVariants.txt` 着 → 著). The two forms keep separate cards.

## Pinned primary sources

Regional coverage is a separate scope: all 2,006 existing pairs being classified
does not mean all Taiwan/Hong Kong differences are explained. The
[complete regional-table inventory](taiwan-hong-kong-character-coverage.md)
finds 66 differing source keys, 60 touching raw character rows; 18 of those have
no associated group at all. Existing notes also have partial or hidden regional
evidence. These are source-table differences, not independently verified official
regional standards.

1. **2013 《通用规范汉字表》 Appendix 1 (《规范字与繁体字、异体字对照表》)**
   - [`importer/data/character-variants/tghb-2013/appendix1.json`](../importer/data/character-variants/tghb-2013/appendix1.json) (`SHA-256: 219dea7796ad9f04f39556b1c4ff166805d214f4f0460fa25e562f18b6f3830f`), parsed from the Wikisource transcription of `gov.cn/tygfhzb.pdf` (`3,120` unique row numbers, `52` footnotes).
2. **2013 《通用规范汉字表》 8,105-character list**
   - [`importer/data/character-variants/tghb-2013/characters.json`](../importer/data/character-variants/tghb-2013/characters.json) (`SHA-256: 7f160db9811a7eee5a6cb5dc0ad5284eaa116a3ef674771dec79309dfce943ea`).
3. **OpenCC `ver.1.4.2` dictionaries**
   - `STCharacters.txt` (`a0ca1601c70648cf48b33c3c6210ccbecc5c7eead4b4c3daf76587ba2c03582b`)
   - `TSCharacters.txt` (`737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925`)
   - `STPhrases.txt` (`f6eab5e5c6dd7640597878d3dfc6599ee1279d2bc91561eadd8e114194e2925a`)
   - `TWVariants.txt` (`e187278e119c427ca561180ac5da5b20e9f8681190458f35c327ce499e95a6a5`)
   - `HKVariants.txt` (`e5cd4345303224587102f2c9e4d2b67d2b7e349c6ce9152e4a118f4656cf7302`)
4. **Unicode Unihan 17.0.0**
   - [`importer/data/etymology/unihan/Unihan_Variants.txt`](../importer/data/etymology/unihan/Unihan_Variants.txt) (`SHA-256: faf4a6b7484ef85203fcabd41317af47003754da86e485171448561f4a59b97d`).

## Verification

- `python scripts/audit-character-variants.py --check` — confirms all 2,006 pairs are deterministically derived and in sync.
- `src/lib/character-variants.ts` exposes `verifiedOneToOneRow(simplified, traditional)` for `verified1to1`.
- `src/components/tutor/script-forms.tsx` suppresses the `"No usage scope or regional note is recorded for this pair..."` caveat for `verified1to1` pairs and displays their 2013 Appendix 1 row citation in the `SCRIPT FORMS` info popover.
