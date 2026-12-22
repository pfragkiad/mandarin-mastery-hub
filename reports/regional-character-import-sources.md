# Sources for missing regional character entries

**23 exact forms** are absent from Characters. **17** have a reading and English together in pinned Unihan or CC-CEDICT; **6** have pinyin only in those sources. The preserved Wiktionary single-character subset has exact rows for **0** of these forms.

This is source-field availability, not approval to import or evidence of unconditional regional interchangeability. Exact dictionary lines, archive/member checksums, attribution and review flags are retained in the [JSON evidence](regional-character-import-sources.json). The original Unihan ZIP is an ignored importer input; no source archive or runtime data is rewritten.

CC-CEDICT text: MDBG and community contributors, based on CEDICT by Paul Denisowski, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); preserved release 24 November 2026. Unihan: Unicode 17.0.0, Unicode License V3. Current app records retain their existing source attribution.

**Official follow-up:** 13 candidates now have alternative official evidence, covering all 6 previous English-description gaps through Chinese definitions or exact variant descriptions. English proposals translated from those pages are editorial drafts, not official English. See [the official-source review](regional-character-official-review.md). No character has been imported by this audit.

## How to read the comparisons

- **Unihan:** kMandarin and kDefinition are separate character-level fields. Their presence together does not assign every English sense to that reading. Extra kHanyuPinyin readings are reproduced without inventing sense splits.
- **CC-CEDICT:** each displayed reading and definition belongs to that exact dictionary row. Tone-marked pinyin is a presentation of the retained numbered transcription. A reference such as `參|叁[san1]` names the dictionary’s traditional/simplified target forms and reading; it does not lend all of those records’ senses to the candidate.
- **Current app:** the candidate’s own presence is explicit. Existing source-mentioned Characters records are read through the shared hydration/reading adapters, including validated reading revisions and per-reading meanings. They are context, not imported definitions for the missing form.
- Exact source English is shown below, including variant descriptions and regional/literary labels. Different wording or narrower coverage is identified without assuming that one source is wrong.

## Source-by-source review

### 叄 — U+53C4

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | cān | take part in, intervene; ginseng | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 18234 | sān (`san1`) | variant of 參\|叁[san1] | Exact entry `叄 叄` |

**Unihan/CC-CEDICT comparison:** The sources give different readings and lexical coverage: Unihan records cān plus a character-level take-part/ginseng overview; CC-CEDICT has an exact sān numeral-variant entry. This may reflect distinct uses, not proof that either source is wrong. The available fields do not justify cān = three or cān = ginseng.

Unihan locators: `Unihan_Readings.txt:44712` (kMandarin); `Unihan_Readings.txt:44707` (kDefinition).

**Official-source follow-up:**

Proposed primary: **sān**. English: **formal written form of the numeral three**. Provenance: editorial translation of official Chinese.

The exact MOE headword supplies a numeral entry consistent with CC-CEDICT. Keep the Unihan cān/aggregate overview in provenance; do not overwrite it or manufacture a cān sense split.

- [Taiwan Ministry of Education: B00287; 叄; 漢語拼音 / 釋義](https://dict.variants.moe.edu.tw/dictView.jsp?ID=55022). Short Chinese extract: 三之大寫。.
- [Taiwan Ministry of Education: A00467-036; 叄 under 參; 異體字](https://dict.variants.moe.edu.tw/dictView.jsp?ID=5174). Short Chinese extract: 叄.

| Official source reading | English draft / scope |
| --- | --- |
| sān | formal written form of three |

**Scope still retained:**
- The checked variant index does not independently bind cān or ginseng to this exact form.

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 叁 | sān | bank form of numeral 'three' | Recorded definition; no reviewed per-reading split |
| 參 | cān | to take part in; to participate; to join; to attend; to counsel; unequal; varied; irregular; uneven; not uniform; abbr. for 參議院 / 参议院 Senate, Upper House | Validated per-reading meaning |
| 參 | sān | three (banker's anti-fraud numeral) | Validated per-reading meaning |
| 參 | cēn | used in 參差 / 参差 (cēn cī) | Validated per-reading meaning |
| 參 | shēn | ginseng; one of the 28 constellations | Validated per-reading meaning |

### 嫺 — U+5AFA

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | xián | refined, elegant, gracious | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 31182 | xián (`xian2`) | variant of 嫻\|娴[xian2] | Exact entry `嫺 娴` |

**Unihan/CC-CEDICT comparison:** Both sources record xián. Unihan supplies descriptive English; CC-CEDICT supplies a variant description. These are different kinds of definition, not an observed primary-reading conflict.

Additional recorded reading fields: `kHanyuPinyin`: 21082.180:xián; `kXHC1983`: 1247.051:xián. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:62037` (kMandarin); `Unihan_Readings.txt:62029` (kDefinition).

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 娴 | xián | elegant, refined; skillful | Recorded definition; no reviewed per-reading split |
| 嫻 | xián | elegant, refined; skillful | Recorded definition; no reviewed per-reading split |

### 挩 — U+6329

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | tuō | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Unihan/CC-CEDICT comparison:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Unihan locators: `Unihan_Readings.txt:81815` (kMandarin).

**Official-source follow-up:**

Proposed primary: **tuō**. English: **release; omission or error; strike or beat**. Provenance: editorial translation of official Chinese.

An exact official headword closes the definition gap and separates four readings by use.

- [Taiwan Ministry of Education: B01300; 挩; numbered pronunciation/definition branches](https://dict.variants.moe.edu.tw/dictView.jsp?ID=58891). Short Chinese extract: 解脫 / 遺漏、誤失 / 捶打 / 擦拭 / 同「抁」 / 「脫」之異體.
- [Taiwan Ministry of Education: C04130; 抁; yǎn definition, explicitly referenced by 挩 yǎn](https://dict.variants.moe.edu.tw/dictView.jsp?ID=86076&powerMode=2). Short Chinese extract: 搖動.

| Official source reading | English draft / scope |
| --- | --- |
| tuō | release; omission or error; strike or beat |
| shuì | wipe |
| yǎn | same as 抁 (moving or shaking) |
| tuì | variant of 脫 |

**Scope still retained:**
- Keep the tuì definition as a variant description; do not copy all senses of 脫.

**Existing source-mentioned app records:** none in Characters.

### 捝 — U+635D

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | tuō | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Unihan/CC-CEDICT comparison:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Additional recorded reading fields: `kHanyuPinyin`: 31887.070:tuō,shuì,yǎn; `kXHC1983`: 1170.110:tuō. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:82307` (kMandarin).

**Official-source follow-up:**

Proposed primary: **tuō**. English: **variant of 挩**. Provenance: editorial description of official exact variant entry.

MOE explicitly identifies this exact form as a variant of 挩; CNS independently records its own tuō, tuì, shuì and yǎn readings.

- [Taiwan Ministry of Education: B01300-001; 捝 under 挩; 異體字](https://dict.variants.moe.edu.tw/dictView.jsp?ID=58892&q=1). Short Chinese extract: 捝.
- [Taiwan CNS11643 government character database: CNS 3-3136; U+635D 捝; 國語讀音](https://www.cns11643.gov.tw/wordView.jsp?ID=209206).

**Scope still retained:**
- The variant page does not supply a separate per-reading definition split. Use the variant description instead of cloning every 挩 sense.

**Existing source-mentioned app records:** none in Characters.

### 搵 — U+6435

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | wèn | wipe off; press down with knuckle; to immerse; (Cant.) to search, look for | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 48940 | wěn (`wen3`) | to look for (Cantonese); Mandarin equivalent: 找[zhao3] | Exact entry `搵 揾` |
| CC-CEDICT line 48941 | wèn (`wen4`) | (literary) to wipe away (tears); to press with one's fingers; to soak | Exact entry `搵 揾` |

**Unihan/CC-CEDICT comparison:** The wěn look-for entry is explicitly Cantonese-scoped. The wèn literary entry supplies its own wipe/press/soak senses. Unihan mixes Mandarin and marked Cantonese senses in its aggregate overview; do not merge all of them under wèn.

Unihan locators: `Unihan_Readings.txt:84375` (kMandarin); `Unihan_Readings.txt:84370` (kDefinition).

**Official-source follow-up:**

Proposed primary: **wèn**. English: **immerse; press; wipe**. Provenance: editorial translation of official Chinese.

Official Mandarin wèn is explicitly paired with these uses. Retain the CC-CEDICT wěn look-for entry with its Cantonese qualifier; it is not an unqualified Mandarin alternative.

- [Taiwan Ministry of Education: B01377; 搵; 漢語拼音 / 釋義 1–3](https://dict.variants.moe.edu.tw/dictView.jsp?ID=59128&q=1). Short Chinese extract: 浸沒 / 按、壓 / 擦拭、揩拭.

| Official source reading | English draft / scope |
| --- | --- |
| wèn | immerse; press; wipe |

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 找 | zhǎo | search, seek, look for; find | Recorded definition; no reviewed per-reading split |
| 揾 | wèn | (literary) to wipe away (tears); to press with one's fingers; to soak | Validated per-reading meaning |
| 揾 | wěn | to look for (Cantonese); Mandarin equivalent: 找 (zhǎo) | Validated per-reading meaning |

### 敓 — U+6553

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | duó | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 50812 | duó (`duo2`) | old variant of 奪\|夺[duo2] | Exact entry `敓 敚` |

**Unihan/CC-CEDICT comparison:** CC-CEDICT supplies duó and an old-variant description. Unihan supplies duó but no English definition. The source gives a variant description, not a separately worded direct translation for this form.

Additional recorded reading fields: `kHanyuPinyin`: 21463.060:duó. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:86947` (kMandarin).

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 夺 | duó | take by force, rob, snatch | Recorded definition; no reviewed per-reading split |
| 奪 | duó | take by force, rob, snatch | Recorded definition; no reviewed per-reading split |

### 敚 — U+655A

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | duó | take by force, rob | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 50812 | duó (`duo2`) | old variant of 奪\|夺[duo2] | Exact entry `敓 敚` |

**Unihan/CC-CEDICT comparison:** Both sources record duó. Unihan supplies take-by-force/rob; CC-CEDICT supplies an old-variant description. No primary-reading disagreement is shown.

Additional recorded reading fields: `kXHC1983`: 0280.080:duó. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:87035` (kMandarin); `Unihan_Readings.txt:87033` (kDefinition).

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 夺 | duó | take by force, rob, snatch | Recorded definition; no reviewed per-reading split |
| 奪 | duó | take by force, rob, snatch | Recorded definition; no reviewed per-reading split |

### 枴 — U+67B4

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | guǎi | cane | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 57011 | guǎi (`guai3`) | cane; walking stick; crutch; old man's staff | Exact entry `枴 拐` |

**Unihan/CC-CEDICT comparison:** Both sources record guǎi. Unihan supplies cane; CC-CEDICT gives cane, walking stick, crutch and old man’s staff. The latter is more detailed, not an observed reading conflict.

Unihan locators: `Unihan_Readings.txt:92815` (kMandarin); `Unihan_Readings.txt:92811` (kDefinition).

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 拐 | guǎi | kidnap, abduct; turn | Recorded definition; no reviewed per-reading split |
| 柺 | guǎi | variant of 枴 / 拐 (guǎi) | Validated per-reading meaning |

### 梲 — U+68B2

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | zhuó | joist; cane, club; king-post | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 58163 | zhuó (`zhuo2`) | club (weapon); small pillar | Exact entry `梲 梲` |

**Unihan/CC-CEDICT comparison:** Both sources record zhuó. Unihan lists joist/cane/club/king-post; CC-CEDICT lists club/small pillar. Their sense coverage differs. Regional counterpart 棁 has the different recorded primary tone zhuō.

Unihan locators: `Unihan_Readings.txt:95117` (kMandarin); `Unihan_Readings.txt:95112` (kDefinition).

**Official-source follow-up:**

Proposed primary: **zhuó**. English: **short pillar above a beam**. Provenance: editorial translation of Taiwan official Chinese.

Taiwan MOE separates pillar zhuó from club/staff tuō. CC-CEDICT puts club/small pillar together under zhuó; preserve that source difference rather than silently mixing the two partitions.

- [Taiwan Ministry of Education: B01712; 梲; separate zhuó and tuō definition branches](https://dict.variants.moe.edu.tw/dictView.jsp?ID=60387&la=1). Short Chinese extract: 梁上的短柱 / 棍、棒.

| Official source reading | English draft / scope |
| --- | --- |
| zhuó | short pillar above a beam |
| tuō | club; staff |

**Scope still retained:**
- Apply the owner's script/region reading priority only when the future imported record has explicit script evidence.

**Existing source-mentioned app records:** none in Characters.

### 棁 — U+68C1

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | zhuō | joist; cane | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 58200 | zhuō (`zhuo1`) | (wooden) stick; roof beam | Exact entry `棁 棁` |

**Unihan/CC-CEDICT comparison:** Unihan kMandarin and CC-CEDICT agree on zhuō. Unihan additionally records tuō and ruì in kHanyuPinyin, without per-reading English. Do not copy 梲 zhuó or distribute these glosses among the extra readings.

Additional recorded reading fields: `kHanyuPinyin`: 21219.070:tuō,zhuō,ruì; `kXHC1983`: 1526.020:zhuō; `kTGHZ2013`: 489.120:zhuō. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:95226` (kMandarin); `Unihan_Readings.txt:95220` (kDefinition).

**Official-source follow-up:**

Proposed primary: **zhuō**. English: **(wooden) stick; roof beam**. Provenance: existing exact CC-CEDICT English; official evidence corroborates reading inventory only.

The Hong Kong paper quotes zhuō, tuō and ruì for this exact codepoint, consistent with the preserved Unihan inventory. Keep the existing CC-CEDICT zhuō entry separately bound.

- [Hong Kong Chinese Language Interface Advisory Committee working group: April 2016, document 2016/11, printed page 43, row 50, U+68C1 棁](https://www.ccli.gov.hk/doc/wgcliac2016-11.pdf#page=43). Short Chinese extract: 杖；棒 / 樑上的短柱.

**Scope still retained:**
- The paper aggregates meanings and does not pair each sense with each reading. In particular, do not infer ruì = sharp solely from the nearby 鋭 reference.
- The applicant's zhou1 spelling is not the character-query-system reading and must not become zhōu.

**Existing source-mentioned app records:** none in Characters.

### 涗 — U+6D97

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | shuì | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Unihan/CC-CEDICT comparison:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Unihan locators: `Unihan_Readings.txt:106018` (kMandarin).

**Official-source follow-up:**

Proposed primary: **shuì**. English: **warm water; clear**. Provenance: editorial translation of official Chinese.

An exact official headword supplies the previously missing definition.

- [Taiwan Ministry of Education: B02119; 涗; 漢語拼音 / 釋義 1–2](https://dict.variants.moe.edu.tw/dictView.jsp?ID=61851). Short Chinese extract: 溫水 / 清澈.

| Official source reading | English draft / scope |
| --- | --- |
| shuì | warm water; clear |

**Existing source-mentioned app records:** none in Characters.

### 涚 — U+6D9A

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | shuì | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Unihan/CC-CEDICT comparison:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Additional recorded reading fields: `kHanyuPinyin`: 31633.040:shuì. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:106043` (kMandarin).

**Official-source follow-up:**

Proposed primary: **shuì**. English: **variant of 涗**. Provenance: editorial description of official exact variant entry.

MOE supplies an exact variant entry; CNS independently confirms shuì for U+6D9A.

- [Taiwan Ministry of Education: B02119-001; 涚 under 涗; 異體字](https://dict.variants.moe.edu.tw/dictView.jsp?ID=61852). Short Chinese extract: 涚.
- [Taiwan CNS11643 government character database: CNS 3-317B; U+6D9A 涚; 國語讀音](https://www.cns11643.gov.tw/wordView.jsp?ID=209275).

**Scope still retained:**
- The supported description is the variant relationship, not an independently supplied list of direct English senses.

**Existing source-mentioned app records:** none in Characters.

### 溼 — U+6EBC

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | shī | damp, moist; dampness, moisture | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 67484 | shī (`shi1`) | variant of 濕\|湿[shi1] | Exact entry `溼 湿` |

**Unihan/CC-CEDICT comparison:** Both sources record shī. Unihan supplies damp/moist/moisture; CC-CEDICT supplies a variant description. No primary-reading disagreement is shown.

Additional recorded reading fields: `kHanyuPinyin`: 31697.060:shī; `kXHC1983`: 1031.022:shī. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:108623` (kMandarin); `Unihan_Readings.txt:108619` (kDefinition).

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 湿 | shī | wet, moist, humid, damp; illness | Recorded definition; no reviewed per-reading split |
| 濕 | shī | wet, moist, humid, damp; an illness | Recorded definition; no reviewed per-reading split |

### 糭 — U+7CED

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | zòng | rice dumpling | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 84599 | zòng (`zong4`) | old variant of 粽[zong4] | Exact entry `糭 糭` |

**Unihan/CC-CEDICT comparison:** Both sources record zòng. Unihan supplies rice dumpling; CC-CEDICT identifies an old variant of 粽. No primary-reading disagreement is shown.

Unihan locators: `Unihan_Readings.txt:139637` (kMandarin); `Unihan_Readings.txt:139636` (kDefinition).

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 粽 | zòng | dumpling made of glutinous rice | Recorded definition; no reviewed per-reading split |
| 糉 | zòng | variant of 粽 (zòng) | Validated per-reading meaning |

### 蒀 — U+8480

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | yūn | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Unihan/CC-CEDICT comparison:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Additional recorded reading fields: `kHanyuPinyin`: 53248.010:yūn. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:156657` (kMandarin).

**Official-source follow-up:**

Proposed primary: **yūn**. English: **variant of 蒕**. Provenance: editorial description of official exact variant entry.

The exact MOE variant entry closes the description gap. Its own yūn reading remains supported by the preserved Unihan fields.

- [Taiwan Ministry of Education: C11769-002; 蒀 under 蒕; 異體字](https://dict.variants.moe.edu.tw/dictView.jsp?ID=100672&q=1). Short Chinese extract: 蒀.

**Scope still retained:**
- The MOE variant page does not separately list a pinyin field; do not claim otherwise or inherit every headword sense.

**Existing source-mentioned app records:** none in Characters.

### 蒕 — U+8495

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | yūn | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Unihan/CC-CEDICT comparison:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Unihan locators: `Unihan_Readings.txt:156788` (kMandarin).

**Official-source follow-up:**

Proposed primary: **yūn**. English: **in 葐蒕: luxuriant growth; fragrance; also in the plant name 千年蒕**. Provenance: editorial translation of official Chinese, retaining compound scope.

An exact official headword supplies pinyin and compound-scoped definitions.

- [Taiwan Ministry of Education: C11769; 蒕; 漢語拼音 / 釋義 1–2](https://dict.variants.moe.edu.tw/dictView.jsp?ID=100670). Short Chinese extract: 葐蒕 / 繁盛 / 香氣 / 千年蒕 / 萬年青.

| Official source reading | English draft / scope |
| --- | --- |
| yūn | in 葐蒕: luxuriant growth; fragrance (only in 葐蒕) |
| yūn | plant name, also called 萬年青 (only in 千年蒕) |

**Scope still retained:**
- Do not present the compound plant name as a verified standalone botanical translation or add an inferred scientific taxon.

**Existing source-mentioned app records:** none in Characters.

### 蔘 — U+8518

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | shēn | ginseng; huge | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 95950 | shēn (`shen1`) | ginseng | Exact entry `蔘 蔘` |

**Unihan/CC-CEDICT comparison:** The primary field and CC-CEDICT agree on shēn, and both include ginseng. Unihan also has huge in its aggregate definition and sān/sǎn in kHanyuPinyin; those fields do not bind huge to any specific reading.

Additional recorded reading fields: `kHanyuPinyin`: 53286.100:shēn,sān,sǎn. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:157859` (kMandarin); `Unihan_Readings.txt:157851` (kDefinition).

**Official-source follow-up:**

Proposed primary: **shēn**. English: **ginseng; upright or towering tree growth**. Provenance: editorial translation of official Chinese.

MOE supplies an explicit shēn/sān distinction, including the compound scope for the expansive/hanging senses.

- [Taiwan Ministry of Education: B04055; 蔘; shēn branch 1–2 and sān branch 蔘綏](https://dict.variants.moe.edu.tw/dictView.jsp?ID=69095). Short Chinese extract: 人參 / 樹直立或高聳貌 / 蔘綏 / 廣大 / 下垂貌.

| Official source reading | English draft / scope |
| --- | --- |
| shēn | ginseng; upright or towering tree growth |
| sān | expansive; hanging down (only in 蔘綏) |

**Scope still retained:**
- Unihan's sǎn remains an additional source reading without a newly verified meaning binding in this pass.

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 參 | cān | to take part in; to participate; to join; to attend; to counsel; unequal; varied; irregular; uneven; not uniform; abbr. for 參議院 / 参议院 Senate, Upper House | Validated per-reading meaning |
| 參 | sān | three (banker's anti-fraud numeral) | Validated per-reading meaning |
| 參 | cēn | used in 參差 / 参差 (cēn cī) | Validated per-reading meaning |
| 參 | shēn | ginseng; one of the 28 constellations | Validated per-reading meaning |

### 輼 — U+8F3C

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | wēn | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 106706 | wēn (`wen1`) | variant of 轀\|辒, hearse | Exact entry `輼 輼` |

**Unihan/CC-CEDICT comparison:** CC-CEDICT supplies wēn and a variant/hearse description; Unihan has no English definition. Unihan also records yūn without reading-specific English. Do not assign hearse to yūn by inference.

Additional recorded reading fields: `kHanyuPinyin`: 53544.070:wēn,yūn. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:179268` (kMandarin).

**Official-source follow-up:**

Proposed primary: **wēn**. English: **variant of 轀; hearse**. Provenance: existing exact CC-CEDICT English; official exact variant identity corroborated.

MOE explicitly records 輼 as a variant of 轀. The related headword gives wēn and carriage/hearse contexts; the candidate's own wēn/hearse tuple is already attested by CC-CEDICT.

- [Taiwan Ministry of Education: B05038-001; 輼 under 轀; 異體字](https://dict.variants.moe.edu.tw/dictView.jsp?ID=72768). Short Chinese extract: 輼.
- [Taiwan Ministry of Education: B05038; 轀; 漢語拼音 / 釋義 1–3](https://dict.variants.moe.edu.tw/dictView.jsp?ID=72767). Short Chinese extract: 古代可供臥息之車 / 喪車 / 轒轀.

**Scope still retained:**
- This does not independently bind the additional Unihan yūn reading to hearse.

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 轀 | wēn | hearse | Recorded definition; no reviewed per-reading split |
| 辒 | wēn | hearse | Recorded definition; no reviewed per-reading split |

### 醖 — U+9196

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | yùn | liquor | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 110779 | yùn (`yun4`) | variant of 醞\|酝[yun4] | Exact entry `醖 醖` |

**Unihan/CC-CEDICT comparison:** Both sources record yùn. Unihan supplies liquor; CC-CEDICT supplies a variant description. Preserve those exact source choices rather than silently replacing one with an expanded target definition.

Additional recorded reading fields: `kHanyuPinyin`: 63589.110:yùn; `kXHC1983`: 1434.011:yùn. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:184805` (kMandarin); `Unihan_Readings.txt:184798` (kDefinition).

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 酝 | yùn | liquor, spirits, wine; ferment | Recorded definition; no reviewed per-reading split |
| 醞 | yùn | liquor, spirits, wine; ferment | Recorded definition; no reviewed per-reading split |

### 鋭 — U+92ED

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | ruì | sharp | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Unihan/CC-CEDICT comparison:** Unihan is the only checked English source: ruì plus the character-level definition sharp. Its additional duì/yuè readings are not supplied with per-reading definitions; no exact CC-CEDICT row was found.

Additional recorded reading fields: `kHanyuPinyin`: 64211.120:ruì,duì,yuè. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:187563` (kMandarin); `Unihan_Readings.txt:187557` (kDefinition).

**Official-source follow-up:**

Proposed primary: **ruì**. English: **sharp**. Provenance: existing exact Unihan English; official exact-form pronunciation and variant identity corroborated.

CNS independently gives ruì for the exact form; MOE records it as a variant of 銳. The existing Unihan definition remains its own evidence.

- [Taiwan Ministry of Education: A04303-002; 鋭 under 銳; 異體字](https://dict.variants.moe.edu.tw/dictView.jsp?ID=47274). Short Chinese extract: 鋭.
- [Taiwan CNS11643 government character database: CNS 3-4F4C; U+92ED 鋭; 國語讀音](https://www.cns11643.gov.tw/wordView.jsp?ID=216908).

**Scope still retained:**
- Unihan's duì and yuè are not newly assigned per-reading English senses by these official pages.

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 銳 | ruì | sharp, keen, acute, pointed | Recorded definition; no reviewed per-reading split |
| 锐 | ruì | sharp, keen, acute, pointed | Recorded definition; no reviewed per-reading split |

### 閲 — U+95B2

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | yuè | examine | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Unihan/CC-CEDICT comparison:** Unihan supplies yuè and examine. No exact CC-CEDICT row was found, so there is no second checked English entry to compare.

Additional recorded reading fields: `kHanyuPinyin`: 74301.070:yuè. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:192325` (kMandarin); `Unihan_Readings.txt:192319` (kDefinition).

**Existing source-mentioned app records** (each keeps its own data):

| App form | Current reading | Current English | Binding |
| --- | --- | --- | --- |
| 閱 | yuè | examine, inspect, review, read | Recorded definition; no reviewed per-reading split |
| 阅 | yuè | examine, inspect, review, read | Recorded definition; no reviewed per-reading split |

### 鰛 — U+9C1B

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | wēn | sardine | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 123056 | wēn (`wen1`) | variant of 鰮\|鳁, sardine | Exact entry `鰛 鰛` |

**Unihan/CC-CEDICT comparison:** Both sources record wēn. Unihan supplies sardine; CC-CEDICT supplies a variant/sardine description. No primary-reading disagreement is shown.

Additional recorded reading fields: `kHanyuPinyin`: 74701.070:wēn. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:205694` (kMandarin); `Unihan_Readings.txt:205689` (kDefinition).

**Existing source-mentioned app records:** none in Characters.

### 鰮 — U+9C2E

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | wēn | sardine | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 123074 | wēn (`wen1`) | sardine | Exact entry `鰮 鳁` |

**Unihan/CC-CEDICT comparison:** Both sources record wēn and sardine. No primary-reading disagreement is shown.

Unihan locators: `Unihan_Readings.txt:205846` (kMandarin); `Unihan_Readings.txt:205840` (kDefinition).

**Existing source-mentioned app records:** none in Characters.


## Reproduce

```text
python scripts/audit-regional-character-coverage.py --write
python scripts/audit-regional-character-import-sources.py --write
python scripts/audit-regional-character-import-sources.py --check
```
