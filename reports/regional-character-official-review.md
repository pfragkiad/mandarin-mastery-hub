# Official alternatives for regional character lexical gaps

Checked official sources for **13** of the 23 missing forms. All **6** previous description gaps now have an official Chinese definition or an exact official variant description. The other ten candidates already have baseline lexical-source fields; this pass does not claim to have newly verified their definitions in official dictionaries.

The newly checked government pages provide Chinese, not English definitions. English proposals below are clearly labelled editorial translations/descriptions or unchanged earlier dictionary English. These are concrete import proposals, not imported records. Existing source fields and unresolved secondary-reading scope remain unchanged.

Exact source comparisons, short Chinese evidence and current app definitions are in [the per-character review](regional-character-import-sources.md); source locators and capture details are also in [the pinned evidence](../importer/data/character-variants/official-lexical-review.json).

| Missing form | Proposed primary | English proposal | Evidence / English provenance |
| --- | --- | --- | --- |
| 叄 | sān | formal written form of the numeral three | [moe-55022](https://dict.variants.moe.edu.tw/dictView.jsp?ID=55022), [moe-5174](https://dict.variants.moe.edu.tw/dictView.jsp?ID=5174); editorial translation of official Chinese |
| 挩 | tuō | release; omission or error; strike or beat | [moe-58891](https://dict.variants.moe.edu.tw/dictView.jsp?ID=58891), [moe-86076](https://dict.variants.moe.edu.tw/dictView.jsp?ID=86076&powerMode=2); editorial translation of official Chinese |
| 捝 | tuō | variant of 挩 | [moe-58892](https://dict.variants.moe.edu.tw/dictView.jsp?ID=58892&q=1), [cns-209206](https://www.cns11643.gov.tw/wordView.jsp?ID=209206); editorial description of official exact variant entry |
| 搵 | wèn | immerse; press; wipe | [moe-59128](https://dict.variants.moe.edu.tw/dictView.jsp?ID=59128&q=1); editorial translation of official Chinese |
| 梲 | zhuó | short pillar above a beam | [moe-60387](https://dict.variants.moe.edu.tw/dictView.jsp?ID=60387&la=1); editorial translation of Taiwan official Chinese |
| 棁 | zhuō | (wooden) stick; roof beam | [hk-2016-11](https://www.ccli.gov.hk/doc/wgcliac2016-11.pdf#page=43); existing exact CC-CEDICT English; official evidence corroborates reading inventory only |
| 涗 | shuì | warm water; clear | [moe-61851](https://dict.variants.moe.edu.tw/dictView.jsp?ID=61851); editorial translation of official Chinese |
| 涚 | shuì | variant of 涗 | [moe-61852](https://dict.variants.moe.edu.tw/dictView.jsp?ID=61852), [cns-209275](https://www.cns11643.gov.tw/wordView.jsp?ID=209275); editorial description of official exact variant entry |
| 蒀 | yūn | variant of 蒕 | [moe-100672](https://dict.variants.moe.edu.tw/dictView.jsp?ID=100672&q=1); editorial description of official exact variant entry |
| 蒕 | yūn | in 葐蒕: luxuriant growth; fragrance; also in the plant name 千年蒕 | [moe-100670](https://dict.variants.moe.edu.tw/dictView.jsp?ID=100670); editorial translation of official Chinese, retaining compound scope |
| 蔘 | shēn | ginseng; upright or towering tree growth | [moe-69095](https://dict.variants.moe.edu.tw/dictView.jsp?ID=69095); editorial translation of official Chinese |
| 輼 | wēn | variant of 轀; hearse | [moe-72768](https://dict.variants.moe.edu.tw/dictView.jsp?ID=72768), [moe-72767](https://dict.variants.moe.edu.tw/dictView.jsp?ID=72767); existing exact CC-CEDICT English; official exact variant identity corroborated |
| 鋭 | ruì | sharp | [moe-47274](https://dict.variants.moe.edu.tw/dictView.jsp?ID=47274), [cns-216908](https://www.cns11643.gov.tw/wordView.jsp?ID=216908); existing exact Unihan English; official exact-form pronunciation and variant identity corroborated |

## Reading and scope decisions

- **叄:** an exact MOE headword supplies sān and the formal-numeral definition. Its additional variant indexing under 參 does not assign all 參 readings to 叄. Retain the original Unihan overview as source disagreement.
- **The six description gaps:** 挩 and 涗 have direct definitions; 蒕 has explicitly compound-scoped definitions. 捝, 涚 and 蒀 have exact official variant descriptions. These descriptions do not clone every meaning or pronunciation of their linked headword.
- **搵:** MOE directly binds wèn to immersion/pressing/wiping. The earlier CC-CEDICT wěn look-for entry keeps its Cantonese qualifier.
- **梲 / 棁:** Taiwan MOE distinguishes 梲 zhuó (pillar) and tuō (staff). The Hong Kong committee document quotes 棁 zhuō/tuō/ruì with aggregated meanings. Preserve regional/source distinctions and the exact CC-CEDICT tuples.
- **蔘:** MOE supplies shēn and compound-bound sān senses. The additional Unihan sǎn is not newly assigned an English definition.
- **Held secondary mappings:** 輼 yūn and 鋭 duì/yuè still lack a new exact-form English sense binding here. The Hong Kong 棁 inventory also does not partition each gloss by reading.

## Source and capture limits

Taiwan MOE dictionary entries establish their own regional dictionary evidence. CNS11643 supplies exact-codepoint readings, not English definitions. The Hong Kong source is an April 2016 committee preliminary analysis quoting a character-query system, not a newly verified final standard. Its applicant zhou1 transcription is kept separate from the query-system zhuo1 reading. The PDF browser text was checked; the screenshot tool returned no image and a direct download returned HTML, so no PDF-byte checksum or visual-check claim is made.

Short official-page extracts and factual summaries are preserved with individual URLs and locators, not complete page snapshots. The collected JSON evidence is kept byte-exact with a Git attribute; its SHA-256 is recorded in the source audit. No script role, radical identity, outline, pronunciation recording or lexical sense is inferred from appearance or a conversion table.
