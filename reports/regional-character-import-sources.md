# Sources for missing regional character entries

**23 exact forms** are absent from Characters. **17** have a reading and English together in pinned Unihan or CC-CEDICT; **6** have pinyin only in those sources. The preserved Wiktionary single-character subset has exact rows for **0** of these forms.

This is source-field availability, not approval to import or evidence of unconditional regional interchangeability. Exact dictionary lines, archive/member checksums, attribution and review flags are retained in the [JSON evidence](regional-character-import-sources.json). The original Unihan ZIP is an ignored importer input; no source archive or runtime data is rewritten.

CC-CEDICT text: MDBG and community contributors, based on CEDICT by Paul Denisowski, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); preserved release 24 November 2026. Unihan: Unicode 17.0.0, Unicode License V3. Current app records retain their existing source attribution.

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

**Finding:** The sources give different readings and lexical coverage: Unihan records cān plus a character-level take-part/ginseng overview; CC-CEDICT has an exact sān numeral-variant entry. This may reflect distinct uses, not proof that either source is wrong. The available fields do not justify cān = three or cān = ginseng.

Unihan locators: `Unihan_Readings.txt:44712` (kMandarin); `Unihan_Readings.txt:44707` (kDefinition).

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

**Finding:** Both sources record xián. Unihan supplies descriptive English; CC-CEDICT supplies a variant description. These are different kinds of definition, not an observed primary-reading conflict.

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

**Finding:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Unihan locators: `Unihan_Readings.txt:81815` (kMandarin).

**Existing source-mentioned app records:** none in Characters.

### 捝 — U+635D

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | tuō | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Finding:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Additional recorded reading fields: `kHanyuPinyin`: 31887.070:tuō,shuì,yǎn; `kXHC1983`: 1170.110:tuō. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:82307` (kMandarin).

**Existing source-mentioned app records:** none in Characters.

### 搵 — U+6435

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | wèn | wipe off; press down with knuckle; to immerse; (Cant.) to search, look for | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 48940 | wěn (`wen3`) | to look for (Cantonese); Mandarin equivalent: 找[zhao3] | Exact entry `搵 揾` |
| CC-CEDICT line 48941 | wèn (`wen4`) | (literary) to wipe away (tears); to press with one's fingers; to soak | Exact entry `搵 揾` |

**Finding:** The wěn look-for entry is explicitly Cantonese-scoped. The wèn literary entry supplies its own wipe/press/soak senses. Unihan mixes Mandarin and marked Cantonese senses in its aggregate overview; do not merge all of them under wèn.

Unihan locators: `Unihan_Readings.txt:84375` (kMandarin); `Unihan_Readings.txt:84370` (kDefinition).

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

**Finding:** CC-CEDICT supplies duó and an old-variant description. Unihan supplies duó but no English definition. The source gives a variant description, not a separately worded direct translation for this form.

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

**Finding:** Both sources record duó. Unihan supplies take-by-force/rob; CC-CEDICT supplies an old-variant description. No primary-reading disagreement is shown.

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

**Finding:** Both sources record guǎi. Unihan supplies cane; CC-CEDICT gives cane, walking stick, crutch and old man’s staff. The latter is more detailed, not an observed reading conflict.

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

**Finding:** Both sources record zhuó. Unihan lists joist/cane/club/king-post; CC-CEDICT lists club/small pillar. Their sense coverage differs. Regional counterpart 棁 has the different recorded primary tone zhuō.

Unihan locators: `Unihan_Readings.txt:95117` (kMandarin); `Unihan_Readings.txt:95112` (kDefinition).

**Existing source-mentioned app records:** none in Characters.

### 棁 — U+68C1

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | zhuō | joist; cane | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 58200 | zhuō (`zhuo1`) | (wooden) stick; roof beam | Exact entry `棁 棁` |

**Finding:** Unihan kMandarin and CC-CEDICT agree on zhuō. Unihan additionally records tuō and ruì in kHanyuPinyin, without per-reading English. Do not copy 梲 zhuó or distribute these glosses among the extra readings.

Additional recorded reading fields: `kHanyuPinyin`: 21219.070:tuō,zhuō,ruì; `kXHC1983`: 1526.020:zhuō; `kTGHZ2013`: 489.120:zhuō. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:95226` (kMandarin); `Unihan_Readings.txt:95220` (kDefinition).

**Existing source-mentioned app records:** none in Characters.

### 涗 — U+6D97

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | shuì | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Finding:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Unihan locators: `Unihan_Readings.txt:106018` (kMandarin).

**Existing source-mentioned app records:** none in Characters.

### 涚 — U+6D9A

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | shuì | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Finding:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Additional recorded reading fields: `kHanyuPinyin`: 31633.040:shuì. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:106043` (kMandarin).

**Existing source-mentioned app records:** none in Characters.

### 溼 — U+6EBC

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | shī | damp, moist; dampness, moisture | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 67484 | shī (`shi1`) | variant of 濕\|湿[shi1] | Exact entry `溼 湿` |

**Finding:** Both sources record shī. Unihan supplies damp/moist/moisture; CC-CEDICT supplies a variant description. No primary-reading disagreement is shown.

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

**Finding:** Both sources record zòng. Unihan supplies rice dumpling; CC-CEDICT identifies an old variant of 粽. No primary-reading disagreement is shown.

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

**Finding:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Additional recorded reading fields: `kHanyuPinyin`: 53248.010:yūn. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:156657` (kMandarin).

**Existing source-mentioned app records:** none in Characters.

### 蒕 — U+8495

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | yūn | not recorded | Separate character-level fields; no per-reading sense split |
| CC-CEDICT | no exact entry | no exact entry | No definition to compare |

**Finding:** No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.

Unihan locators: `Unihan_Readings.txt:156788` (kMandarin).

**Existing source-mentioned app records:** none in Characters.

### 蔘 — U+8518

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | shēn | ginseng; huge | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 95950 | shēn (`shen1`) | ginseng | Exact entry `蔘 蔘` |

**Finding:** The primary field and CC-CEDICT agree on shēn, and both include ginseng. Unihan also has huge in its aggregate definition and sān/sǎn in kHanyuPinyin; those fields do not bind huge to any specific reading.

Additional recorded reading fields: `kHanyuPinyin`: 53286.100:shēn,sān,sǎn. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:157859` (kMandarin); `Unihan_Readings.txt:157851` (kDefinition).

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

**Finding:** CC-CEDICT supplies wēn and a variant/hearse description; Unihan has no English definition. Unihan also records yūn without reading-specific English. Do not assign hearse to yūn by inference.

Additional recorded reading fields: `kHanyuPinyin`: 53544.070:wēn,yūn. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:179268` (kMandarin).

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

**Finding:** Both sources record yùn. Unihan supplies liquor; CC-CEDICT supplies a variant description. Preserve those exact source choices rather than silently replacing one with an expanded target definition.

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

**Finding:** Unihan is the only checked English source: ruì plus the character-level definition sharp. Its additional duì/yuè readings are not supplied with per-reading definitions; no exact CC-CEDICT row was found.

Additional recorded reading fields: `kHanyuPinyin`: 64211.120:ruì,duì,yuè. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:187563` (kMandarin); `Unihan_Readings.txt:187557` (kDefinition).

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

**Finding:** Unihan supplies yuè and examine. No exact CC-CEDICT row was found, so there is no second checked English entry to compare.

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

**Finding:** Both sources record wēn. Unihan supplies sardine; CC-CEDICT supplies a variant/sardine description. No primary-reading disagreement is shown.

Additional recorded reading fields: `kHanyuPinyin`: 74701.070:wēn. Their English senses are not partitioned by these fields.

Unihan locators: `Unihan_Readings.txt:205694` (kMandarin); `Unihan_Readings.txt:205689` (kDefinition).

**Existing source-mentioned app records:** none in Characters.

### 鰮 — U+9C2E

**In the app:** no exact Characters entry.

| Source | Recorded reading | Exact recorded English | Scope |
| --- | --- | --- | --- |
| Unihan 17 | wēn | sardine | Separate character-level fields; no per-reading sense split |
| CC-CEDICT line 123074 | wēn (`wen1`) | sardine | Exact entry `鰮 鳁` |

**Finding:** Both sources record wēn and sardine. No primary-reading disagreement is shown.

Unihan locators: `Unihan_Readings.txt:205846` (kMandarin); `Unihan_Readings.txt:205840` (kDefinition).

**Existing source-mentioned app records:** none in Characters.


## Reproduce

```text
python scripts/audit-regional-character-coverage.py --write
python scripts/audit-regional-character-import-sources.py --write
python scripts/audit-regional-character-import-sources.py --check
```
