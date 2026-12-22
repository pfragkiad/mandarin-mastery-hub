# Missing pronunciation cases

Checked all **12,438** selectable Characters, including recorded secondary readings. No selectable Character has blank pinyin.

## Applied exact dictionary notices

All **13** owner-approved cases are applied. Taiwan readings lead the **8** explicitly Traditional records with exact Taiwan evidence; they remain secondary on shared forms. 蕁 xún is an unqualified alternative, so its original primary remains first. Previous tuples, readings, meanings and audio bindings stay intact.

| Glyph | Current order | Added reading |
| --- | --- | --- |
| 俵 | biào / biǎo | biǎo |
| 獴 | měng / méng | méng |
| 獺 | tà / tǎ | tà |
| 癤 | jié / jiē | jié |
| 蕁 | qián / xún | xún |
| 薟 | liàn / xiān / liǎn | liàn |
| 諍 | zhēng / zhèng | zhēng |
| 諞 | pián / piǎn | pián |
| 釃 | sī / shāi / shī | sī |
| 驁 | áo / ào | áo |
| 魟 | hōng / hóng | hōng |
| 挼 | ruá / ruó / nuó | nuó |
| 熥 | tēng / tōng | tōng |

Pinned CC-CEDICT comparison now has **0** missing exact-headword candidates and **9** missing explicit pronunciation notices. This does not claim completeness across every dictionary.

One separate existing-reading meaning-scope question remains: 釃 shāi already exists, but its ‘also pronounced’ notice may cover additional meanings. It is retained for semantic review rather than silently borrowing another reading's senses.

## Broader Unicode candidates

Unihan 17 kMandarin has **4** differences: 剖 and 伲 are previously documented source reconciliations; 唻 lài and 嫑 báo remain separate source-reading candidates. Their meanings/usage need review before any addition or primary change.

The wider kHanyuPinyin dictionary index has **4,357** additional reading candidates on **3,078** characters. These can be historical, regional or compound-specific and are not bulk-approved readings. The JSON preserves exact source values and locators without borrowing an existing reading's translation.

**11** currently empty neutral sounds have exact Unihan transcription candidates, pending their own sense/context review:

| Empty sound | Candidate characters |
| --- | --- |
| chen5 | 傖 |
| dang5 | 當 |
| gu5 | 咕 |
| huang5 | 慌 |
| huo5 | 伙 |
| jia5 | 家 |
| ke5 | 喀 |
| nang5 | 囔 |
| si5 | 廁 |
| tiao5 | 挑 |
| zan5 | 咱 / 喒 |

These neutral readings have not been imported. A word-internal neutral pronunciation alone remains insufficient; an explicit character-entry reading and its own sense/context must be bound together. gáng remains without an established character example.

Sources and reproduction: [character-reading guide](../importer/data/character-readings/README.md), [Unihan property documentation](https://www.unicode.org/reports/tr38/). Generate/check with `python scripts/audit-missing-pronunciations.py --write` / `--check` after the shared reading and Pinyin coverage exports.
