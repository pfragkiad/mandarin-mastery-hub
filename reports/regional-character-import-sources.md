# Sources for missing regional character entries

**23 exact forms** are absent from Characters. **17** have a reading and English together in pinned Unihan or CC-CEDICT; **6** have pinyin only in those sources. The preserved Wiktionary single-character subset has exact rows for **0** of these forms.

This is source-field availability, not approval to import or evidence of unconditional regional interchangeability. Exact dictionary lines, archive/member checksums, attribution and review flags are retained in the [JSON evidence](regional-character-import-sources.json). The original Unihan ZIP is an ignored importer input; no source archive or runtime data is rewritten.

## Reading and sense cautions

- **叄:** Unihan cān and its take-part/ginseng gloss differ from CC-CEDICT sān, the numeral variant. These must remain source-specific reading/meaning pairs.
- **搵:** the CC-CEDICT wěn search/look-for entry is labelled Cantonese. Keep it separate from its wèn literary Mandarin entry.
- **梲 / 棁:** their recorded primary readings have different tones, zhuó / zhuō. Do not copy one form’s pronunciation to the other.
- Additional Unihan readings require sense review. Every form has exact Unihan radical/count fields; these do not supply stroke geometry or create a radical-family form.

| Missing form | Unihan kMandarin | English/readings available together | Status |
| --- | --- | --- | --- |
| 叄 | cān | Unihan, CC-CEDICT | source-backed fields; review required |
| 嫺 | xián | Unihan, CC-CEDICT | source-backed fields; review required |
| 挩 | tuō | none in checked sources | English still needed |
| 捝 | tuō | none in checked sources | English still needed |
| 搵 | wèn | Unihan, CC-CEDICT | source-backed fields; review required |
| 敓 | duó | CC-CEDICT | source-backed fields; review required |
| 敚 | duó | Unihan, CC-CEDICT | source-backed fields; review required |
| 枴 | guǎi | Unihan, CC-CEDICT | source-backed fields; review required |
| 梲 | zhuó | Unihan, CC-CEDICT | source-backed fields; review required |
| 棁 | zhuō | Unihan, CC-CEDICT | source-backed fields; review required |
| 涗 | shuì | none in checked sources | English still needed |
| 涚 | shuì | none in checked sources | English still needed |
| 溼 | shī | Unihan, CC-CEDICT | source-backed fields; review required |
| 糭 | zòng | Unihan, CC-CEDICT | source-backed fields; review required |
| 蒀 | yūn | none in checked sources | English still needed |
| 蒕 | yūn | none in checked sources | English still needed |
| 蔘 | shēn | Unihan, CC-CEDICT | source-backed fields; review required |
| 輼 | wēn | CC-CEDICT | source-backed fields; review required |
| 醖 | yùn | Unihan, CC-CEDICT | source-backed fields; review required |
| 鋭 | ruì | Unihan | source-backed fields; review required |
| 閲 | yuè | Unihan | source-backed fields; review required |
| 鰛 | wēn | Unihan, CC-CEDICT | source-backed fields; review required |
| 鰮 | wēn | Unihan, CC-CEDICT | source-backed fields; review required |

## Reproduce

```text
python scripts/audit-regional-character-coverage.py --write
python scripts/audit-regional-character-import-sources.py --write
python scripts/audit-regional-character-import-sources.py --check
```
