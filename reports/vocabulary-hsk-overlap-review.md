# Vocabulary: unindexed / HSK overlap review

**Status: implemented as a reversible display grouping.** All source records
and IDs remain unchanged. The review snapshot was repository `main` at
`33b9f01e7`; see the [handover](vocabulary-unification-handover.md) for
implementation and validation details.

The final recommendation is to group **72 unindexed records into 71
HSK-oriented cards**, and keep four unindexed records separate. This is a
decision about which records belong on one word card, not a decision to delete
records, overwrite source data, or infer a new pronunciation. The implementation
requirements below apply to every grouping. The decisions are not independent
native-speaker certification.

## Scope, root cause, and summary

Compare only `entryKind: word` records with an exact matching Simplified spelling
where one record has an `hsk_index` and the other does not. Do not compare or
merge different HSK-indexed entries with one another. The scan covers all level
parts and `unlevelled.json` in [the vocabulary data](../src/data/vocabulary/).
It does not attempt to find differently spelled equivalents.

### Why these 76 overlaps exist

- All `10,996` HSK-indexed `word` records currently have `traditional: null`.
- All `76` unindexed overlap records come from `CC-CEDICT reference`
  (`meaning-reference-expansion-1`, tracked in [plan.json](../importer/data/vocabulary-references/plan.json))
  when a meaning reference in Vocabulary or Glyphs cited a Traditional spelling
  not carried by any existing record.
- Across all `76` unindexed records: `0` have `audio`, `0` have `examples`, and
  `0` are referenced in `lesson-summaries.json` / `lesson-cards.json`. All `76`
  appear in [plan.json](../importer/data/vocabulary-references/plan.json) and
  [word-frequency.json](../public/data/word-frequency.json).

### Final decision summary (71 spellings, 76 unindexed records)

| Final recommendation | Unindexed records | First-pass status | Meaning |
| --- | ---: | --- | --- |
| Confirm merge — baseline exact-reading overlaps | 53 | Propose a merge (53) | Same lexical word and recorded reading (apart from spaces), with overlapping meanings. Retain all source-specific glosses, classifiers, and regional notes. |
| Promote to merge — HSK L7 CC-CEDICT redirect pairs (exact tone) | 12 | Hold (12 of 19) | HSK `studyMetadata.meaningSource.source_entry` points to an alphabetically earlier CC-CEDICT variant redirect line; the unindexed record is its dictionary target (already backing the variant-gloss sidecar). |
| Promote to merge — same word with different recorded readings | 3 | Hold (3 of 19) | Overlapping meanings with different recorded tone patterns (`一并`, `可不是`, `蹊跷`). None of the three HSK records have audio. Preserve both readings; do not assume one was mechanically derived from the other. |
| Merge with explicit multi-form / reading support | 4 | Hold (4 of 19) | Same lexical words (`了解`/`瞭解`, `胡同`/`衚衕`, `恶心`/`惡心`+`噁心`); preserve each form and the exact reading/audio binding. |
| Confirm keep separate | 4 | Keep separate (4) | Distinct proper names (3) or distinct reading and vessel sense (`籠子` `lǒng zi`). |

**Totals:** **72** unindexed records recommended for grouping (`53 + 12 + 3 +
4`) and **4** keep-separate records (**76** unindexed records total). The 72
records map to **71** HSK cards: the two `恶心` records are grouped with the
same HSK record.

These are record counts, not counts of HSK indices. The merged proposals may
have additional dictionary senses, classifiers, or regional notes; overlap does
**not** mean the complete definitions are identical. In particular, do not
discard these additions. Pinyin comparisons preserve tone and capitalization;
spaces are ignored only to recognize formatting differences. The reported
translations are concise descriptions for review, not replacement definitions.

Each table identifies the indexed record by its HSK 3.0 index and the other by
its complete record ID. The Traditional form shown is **recorded on the
unindexed entry**, not inferred from its shape.

## Evidence and limits

The earlier reviewer reported cross-checking the records against the resources
listed below. The final pass independently verified all 76 record identities
and HSK pairings, the 12 redirect tuples and audio claims against repository
data, and spot-checked the consequential spelling and reading questions
against the directly linked dictionary entries in [Final external checks](#final-external-checks).
The earlier report did not supply individual citations for every one of its
53 baseline comparisons; this final pass does **not** claim to have independently
checked all 53 against each external dictionary. References to the print
*Modern Chinese Dictionary* below are retained as earlier reviewer claims,
not independently verified print citations.

### External lexicographical references

- **[MOE-R]** Taiwan Ministry of Education, *Revised Mandarin Chinese Dictionary*
  (《重編國語辭典修訂本》): https://dict.revised.moe.edu.tw/
- **[MOE-C]** Taiwan Ministry of Education, *Concise Mandarin Chinese Dictionary*
  (《國語辭典簡編本》): https://dict.concised.moe.edu.tw/
- **[MOE-V]** Taiwan Ministry of Education, *Dictionary of Chinese Character Variants*
  (《異體字字典》): https://dict.variants.moe.edu.tw/
- **[XDHYCD]** Chinese Academy of Social Sciences, *Modern Chinese Dictionary*
  (《现代汉语词典》, Mainland PRC standard reference, consulted via published
  normative citations for 7th ed. readings and polysemy treatment).
- **[ZDIC]** Han Dian (《漢典》): https://www.zdic.net/
- **[WIKT]** English Wiktionary Chinese entries: https://en.wiktionary.org/
- **[CEDICT]** MDBG CC-CEDICT (Paul Denisowski & community contributors,
  CC BY-SA 4.0): https://www.mdbg.net/chinese/dictionary?page=cc-cedict

### Repository sources

- **[REPO-CEDICT]** Pinned CC-CEDICT snapshot
  [cedict_1_0_ts_utf-8_mdbg.txt.gz](../importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz)
  (`sha256: dbb9d79208dec5149c73834c10ec7cb21cf3cd96d7f8b2a7b53d701a3bdcece8`).
- **[REPO-PLAN]** Meaning-reference expansion plan
  [plan.json](../importer/data/vocabulary-references/plan.json).
- **[REPO-GLOSS]** Reference-only vocabulary gloss review
  [review.json](../importer/data/vocabulary-glosses/review.json) (records the
  `existing-variant-gloss` disposition for the HSK L7 redirect entries).
- **[REPO-FREQ]** Word frequency handoff
  [word-frequency.json](../public/data/word-frequency.json).

### Implementation requirements

Use **non-destructive display grouping**: retain the HSK-indexed record as the
group's primary card and retain every unindexed source record and exact ID.
Do not delete, rewrite or replace the source records, or combine distinct HSK
indices. The current imports, reference plan and exact-ID contracts continue
to operate on those records.

The grouped view must retain source tuples and CC-CEDICT attribution/licence,
HSK data, source-specific meanings, exact written forms, readings, examples
and audio. Preserve both source entries' meanings, not just their overlapping
gloss. Show a spelling only in its recorded, source-qualified scope; distinguish
its regional or variant status and retain the reported ordering of readings.
Never bind a word recording to a different reading. In particular, keep the
`恶心` HSK `ěxin` recording qualified to that reading, and preserve the distinct
`ě xīn` dictionary reading rather than relabeling the clip.

A single `traditional` string on an entry is **not** sufficient for the
multiple-form cases. The view and its search index must explicitly retain and
make discoverable the applicable exact recorded forms, including the six
Traditional twins in Group A and `了解`, `胡同`, `惡心` and `噁心`. Source
metadata retained only as hidden prose is not enough. Preserve form-specific
and reading-specific behavior rather than deriving forms or readings from
Unicode, shape, or character-by-character pronunciation.

Before any implementation is considered complete, verify exact-record deep
links, global and library search, script filters, lesson membership, session
bookmarks, pronunciation/audio and tone-pair behavior, referenced meanings,
and per-record frequency bindings. The original source records must remain
independently addressable even when one grouped card is shown. Preserve
source-specific corpus rank/denominator and do not aggregate counts. Record
the current review decisions as explicit source-bound associations rather
than automatically grouping every matching spelling.

---

## Confirmed merges — baseline exact-reading overlaps: 53

The earlier reviewer reported checking these 53 pairs against [REPO-CEDICT]
and external dictionaries; individual external citations were not supplied for
every pair. The final pass verified their record identities and the recorded
readings, and checked that only 7 of the 53 have more than
one [REPO-CEDICT] entry (`大学`, `苹果`, `老板`, `笼子` already split into Keep
Separate; `怎么`/`这么` have Unicode `麼`/`麽` redirects; `仿佛` has `仿佛`/`彷彿`;
`老板` has `老板` variant).

### Cross-validation caveats to preserve across these 53

1. **Beginner HSK glosses vs. broader dictionary senses:** Keep HSK L1–L5
   beginner glosses primary and CC-CEDICT additions attributed/secondary — most
   notably on **`后天`** (HSK #673 only has `"the day after tomorrow"`, while
   CC-CEDICT adds `"life after birth / acquired / a posteriori"`; both [XDHYCD]
   and [MOE-R] confirm these are polysemous senses of one headword `後天`), plus
   `没有`, `什么`, `怎么`, `这么`, `报名`, `答应`, `打针`, `登录`, and `无奈`.
2. **Regional usage note on `登录` (HSK #2262):** [MOE-R] distinguishes `登錄`
   (register/record data) from `登入` (log in, Taiwan standard), whereas
   Mainland `登录` covers both (`to register`, `to log in`). Retain both senses
   attributed to their sources.
3. **Taiwan reading notes (4 pairs):** CC-CEDICT includes `Taiwan pr. [...]` on
   `骨头` (`[gu2 tou5]`), `踏实` (`[ta4 shi2]`), `累赘` (`[lei3zhui4]`), and
   `压轴` (`[ya1zhou2]`, already present on HSK #10112). Cross-check against
   [MOE-R] confirms `骨頭` (`gú tou`), `踏實` (`tà shí`), and `壓軸` (`yā zhóu`);
   on **`累贅`**, [MOE-R] lists `léi zhui` (`ㄌㄟˊ ˙ㄓㄨㄟ`), whereas
   [MOE-C] lists `lěi zhuì`; the checked [MOE-R] entry does not label the latter
   secondary or colloquial. Preserve CC-CEDICT's note verbatim as attributed
   source text and keep Taiwan notes secondary on Simplified/Common forms.
   *(For context only: the earlier reviewer reports that `發酵` has [MOE-R]
   reading `fā xiào`, not recorded in either entry; do not add unrecorded
   readings during grouping.)*
4. **Standard Traditional orthography spot-checked against [MOE-R]/[MOE-C]:**
   `老闆` (MOE primary, `老板` variant), `什麼` (MOE primary, `甚麼` variant),
   `彷彿` (MOE primary, `仿佛`/`髣髴` variants), `執著` (MOE standard), `致辭`
   (MOE primary, `也作「致詞」`), `囉唆`/`囉嗦` (both in MOE), and `淳樸` (MOE
   primary, `純樸` variant).
5. **Classifiers (`CL:...`) on 9 pairs:** Retain classifiers on `大学`, `饺子`,
   `苹果`, `词典`, `钥匙`, `企业`, `骨头`, `摩托车`, and `萝卜`.

The reading column shows the HSK display; the paired dictionary reading has the
same letters and tones with spaces between syllables. "Dictionary additions" are
examples of material to retain, not a complete transcription. Consult the source
records before implementation.

| Simplified | HSK index | Reading | Overlap / dictionary additions & cross-validation notes | Recorded Traditional | Unindexed ID |
| --- | ---: | --- | --- | --- | --- |
| 打电话 | 24 | dǎ diànhuà | make a phone call / make a telephone call | 打電話 | `20b19f97-ed67-5ffd-8b4c-774722300882` |
| 大学 | 27 | dàxué | university / university, college; classifier (`CL:所`) | 大學 | `dbcd245a-6e7d-57fc-a8fe-0e7e9ad3c31b` |
| 饺子 | 90 | jiǎozi | dumpling; dictionary also says pot-sticker and gives classifiers (`CL:個\|个,隻\|只`) | 餃子 | `7095bc1c-5a33-5249-80eb-9aa96e9bba40` |
| 没有 | 122 | méiyǒu | do not have / to not have; dictionary adds absence and other negation uses | 沒有 | `cee686f7-916e-5da4-b551-04c4b231d405` |
| 苹果 | 159 | píngguǒ | apple; dictionary adds classifiers (`CL:個\|个,顆\|颗`) | 蘋果 | `9afb0850-48c0-5ef1-80e9-a7de806362df` |
| 什么 | 182 | shénme | what; dictionary also has something and anything; `什麼` is [MOE-C] primary (`甚麼` variant) | 什麼 | `7581a151-3e02-55c8-b8c3-ce174c987867` |
| 怎么 | 276 | zěnme | how; dictionary also gives what and why | 怎麼 | `aee8a664-d9ae-56f3-a777-4995ff2975ff` |
| 这么 | 488 | zhème | so / this much; dictionary adds manner and quantity uses | 這麼 | `385802ff-25be-5dfa-8af2-c0c52cf268cb` |
| 词典 | 569 | cídiǎn | dictionary; classifiers (`CL:本,部`) | 詞典 | `7f8d47a0-91a6-5ad5-b133-a11fc70f7e4b` |
| 后天 | 673 | hòutiān | day after tomorrow; dictionary adds acquired / after birth / a posteriori — single polysemous entry in [XDHYCD] & [MOE-R] | 後天 | `59793fc1-0fff-5584-ba39-c3ff244fa030` |
| 报名 | 1017 | bàomíng | register / sign up; dictionary lists other enrollment uses | 報名 | `4b196747-eba9-5d80-b3a0-0bbdabbf78fe` |
| 答应 | 1111 | dāying | agree / promise; dictionary also includes answer and respond | 答應 | `574523b9-539f-559f-90af-eb60bd5c7dbd` |
| 打针 | 1122 | dǎzhēn | get an injection; dictionary also includes giving one | 打針 | `ce1e1e3f-5fbf-52fe-b5c8-f2bfc593b9d0` |
| 性别 | 1830 | xìngbié | sex / gender | 性別 | `3a24d717-ba6e-59e4-9f95-a8eaa7652f06` |
| 钥匙 | 1860 | yàoshi | key; classifier (`CL:把`) | 鑰匙 | `3c28adae-f16f-5502-8911-32f1d51b20a0` |
| 登录 | 2262 | dēnglù | register; dictionary also has log in ([MOE-R] uses `登入` for system login, `登錄` for registration) | 登錄 | `734a097f-b162-5861-adc4-8e1ad310a5fe` |
| 仿佛 | 2343 | fǎngfú | as if / seemingly; dictionary adds alike / similar; `彷彿` is [MOE-R] primary (`也作「仿佛」`) | 彷彿 | `d6fde9c0-fa0f-5019-a190-52aa04231060` |
| 光临 | 2436 | guānglín | formal honor with one's presence; attend | 光臨 | `3bdc4caa-0456-5c80-9581-3ded35bf4664` |
| 化学 | 2498 | huàxué | chemistry; dictionary also has chemical | 化學 | `56bf15db-0a48-599c-8673-a0038302e2a7` |
| 老板 | 2685 | lǎobǎn | boss; dictionary also has proprietor; `老闆` is [MOE-R]/[MOE-C] primary (`老板` variant) | 老闆 | `7caeb643-3bcc-52a4-813d-f742a0d8dabe` |
| 欧洲 | 2808 | Ōuzhōu | Europe, abbreviation of 欧罗巴洲 / 歐羅巴洲 | 歐洲 | `43b367bd-2012-5868-af89-44fe8ed1187d` |
| 企业 | 2856 | qǐyè | company / firm / enterprise / corporation; classifier (`CL:家`) | 企業 | `3ce34746-34c4-5322-ae26-daf889a6b465` |
| 社区 | 2977 | shèqū | community; dictionary also has neighborhood | 社區 | `53dc763c-5ba3-5627-9544-ebdda0eaa58b` |
| 无奈 | 3207 | wúnài | have no alternative; dictionary adds emotional and conjunction uses | 無奈 | `ce658b51-c631-5053-af65-487d495693f0` |
| 犹豫 | 3406 | yóuyù | hesitate | 猶豫 | `86dcbb76-8d70-57bf-b4f3-dbf0c72e41b2` |
| 骨头 | 4079 | gǔtou | bone / moral character / bitterness; classifiers (`CL:根,塊\|块`) and Taiwan reading note `[gu2 tou5]` (matches [MOE-R] `gú tou`) | 骨頭 | `bb7bc497-ab29-523b-b4da-48da436f98ad` |
| 蚂蚁 | 4485 | mǎyǐ | ant | 螞蟻 | `659ec35a-405c-5d71-93da-8b68facb0908` |
| 麦克风 | 4489 | màikèfēng | microphone, loanword | 麥克風 | `fecfbfac-bbcf-50f1-8862-cdbf4b719c3f` |
| 摩托车 | 4535 | mótuōchē | motorbike / motorcycle; classifiers (`CL:輛\|辆,部`) | 摩托車 | `0b0a2641-f85b-54eb-b761-6a9a1fe36d97` |
| 踏实 | 4855 | tāshi | firmly based / steady; dictionary adds peace of mind and Taiwan reading note `[ta4 shi2]` (matches [MOE-R] `tà shí`) | 踏實 | `30deec9d-dcb3-59ea-8b73-2494b2c8f9b2` |
| 维生素 | 4974 | wéishēngsù | vitamin | 維生素 | `5972e2f7-f6d9-566e-9586-54dc28b730ee` |
| 淳朴 | 6047 | chúnpǔ | simple and honest / unsophisticated / guileless; `淳樸` is [MOE-R] primary | 淳樸 | `8dc0f941-0d53-5aea-88d3-4c7ba848d067` |
| 绰号 | 6051 | chuòhào | nickname | 綽號 | `09ed24a4-161a-5726-b6b4-a08c771ea6ec` |
| 发酵 | 6436 | fājiào | ferment; same recorded figurative senses *(note: [MOE-R] Taiwan reading `fā xiào` is unrecorded in either entry)* | 發酵 | `abc847bf-ca6f-5c08-a9d7-0887d333bf0c` |
| 繁体字 | 6471 | fántǐzì | traditional Chinese character | 繁體字 | `96d6c7e5-e223-54b6-9be6-8c66114cc2f2` |
| 会意 | 7202 | huìyì | combined ideogram / comprehend; dictionary adds to cotton on / knowing expression | 會意 | `64748e05-3bad-5fe8-9879-c86f1fda5077` |
| 倔强 | 7681 | juéjiàng | stubborn / obstinate / unbending | 倔強 | `8db61d9f-382b-5510-8759-da06a1f833d8` |
| 唠叨 | 7895 | láodao | prattle / chatter / nag; dictionary adds nagging | 嘮叨 | `9e4929e3-acf5-5456-b30d-2dd7b9f17983` |
| 累赘 | 7907 | léizhui | burdensome / burden / long-winded; CC-CEDICT adds `Taiwan pr. [lei3zhui4]`; [MOE-R] lists `léi zhui`, while [MOE-C] lists `lěi zhuì` | 累贅 | `0560f665-da68-5147-adf7-084fe14435f4` |
| 笼子 | 8070 | lóngzi | cage / basket / container | 籠子 | `0ce71b20-a019-5dec-932c-fe4d66d7e40a` |
| 啰唆 | 8108 | luōsuo | long-winded / wordy / troublesome; alternative pronunciation note (`also pr. [luo1suo1]`); both `囉唆`/`囉嗦` in [MOE-R] | 囉唆 | `7bbc1fa6-e756-58dd-93dd-550ffe6af8aa` |
| 萝卜 | 8109 | luóbo | radish; classifier (`CL:根`) | 蘿蔔 | `e7322e3c-8b6b-5e60-a8ca-cd16246f1167` |
| 腼腆 | 8212 | miǎntiǎn | shy / bashful | 靦腆 | `4bf5bb5e-9327-54a7-a935-6ef3cc9a19ab` |
| 派别 | 8408 | pàibié | group / sect / clique / faction / school | 派別 | `18dd2c88-c0ee-5495-a727-b4b0b9a51317` |
| 怂恿 | 9275 | sǒngyǒng | instigate / incite / urge / encourage | 慫恿 | `e0708287-82e3-5f24-bc1b-1d3c803dec1f` |
| 压轴 | 10112 | yāzhòu | finale and traditional-opera penultimate item; Taiwan reading note `[ya1zhou2]` (already on HSK #10112; matches [MOE-R] `yā zhóu`) | 壓軸 | `44fd336b-7402-5e5f-9aca-6261321571b4` |
| 音响 | 10312 | yīnxiǎng | sound / acoustics / audio and stereo system | 音響 | `72b19e27-56f7-51a4-a122-443fe1562e55` |
| 拥护 | 10357 | yōnghù | endorse / support | 擁護 | `845e6a31-d4cc-5898-9d8f-d9a957eed08f` |
| 辗转 | 10553 | zhǎnzhuǎn | toss about / indirectly / wander | 輾轉 | `9a7ccf95-59c3-5cbf-838f-2d1004529348` |
| 挣扎 | 10651 | zhēngzhá | struggle | 掙扎 | `b585fe0d-f29b-5af8-869b-c41d228a3ccb` |
| 执着 | 10693 | zhízhuó | dedicated / persistent / cling to; Buddhist attachment; `執著` is [MOE-R] standard | 執著 | `7de46fa8-c7e4-5043-bada-310b997eaeb4` |
| 致辞 | 10739 | zhìcí | express in writing / make a speech; `same as 致詞\|致词` (both in [MOE-R], `致辭` notes `也作「致詞」`) | 致辭 | `3e9bd2da-c2d0-589c-add2-5251ca5b3084` |
| 主义 | 10804 | zhǔyì | -ism / ideology | 主義 | `fd200f9a-c711-5347-a6b7-9ea90506e0af` |

---

## Promoted from Hold to Merge: 15

### Group A — 12 HSK Level 7 CC-CEDICT redirect pairs (exact tone)

In [REPO-CEDICT], the variant redirect line (e.g., `包扎 包扎 [bao1 za1] /variant of 包紮|包扎[bao1 za1]/`) sorts alphabetically before the canonical defining entry (`包紮 包扎 [bao1 za1] /to wrap up/...`). When HSK 7–9 records were originally populated with CC-CEDICT glosses, these 12 records bound the first-listed redirect line (and were later given an `existing-variant-gloss` disposition in [REPO-GLOSS]). When [REPO-PLAN] subsequently resolved those `variant of` targets, it imported the canonical CC-CEDICT entries as separate unindexed records.

The exact source redirect and target tuples support treating these as the same
lexical words for display. The previous reviewer identified six with
**documented Traditional-orthography twins** where HSK's own `meaningSource`
cited a widely used or MOE-standard Traditional variant (`沈澱`, `盪漾`, `動盪`,
`櫃台`, `祕訣`, `溼地`). Preserve the HSK `meaningSource` tuple on all 12,
and make both recorded forms available in the grouped presentation and search.
The dictionary redirect target is not, by itself, a universal regional spelling
preference. Apply this same multi-form requirement to the four records below.

| Simplified | HSK index / reading | HSK `meaningSource` redirect → unindexed dictionary target | Unindexed ID | External cross-validation & provenance note |
| --- | ---: | --- | --- | --- |
| 包扎 | 5501 / bāozā | `包扎` → **包紮** (`bāo zā`) | `c2ee1252-c19e-5d36-80a4-36efc1231f27` | [MOE-R]/[MOE-V] standard Traditional is `包紮` (`MOE-R` gives `bāo zā`; `MOE-C` lists `bāo zhá`). Clean canonical match. |
| 回避 | 7180 / huíbì | `回避` → **迴避** (`huí bì`) | `7943845b-8deb-5ed7-8ad3-efc162eb54ea` | [MOE-R] standard Traditional is `迴避` (`回避` secondary). Clean canonical match. |
| 艰巨 | 7358 / jiānjù | `艱巨` → **艱鉅** (`jiān jù`) | `41f25669-9106-5a8b-bed6-0aef26be6489` | [MOE-R] standard Traditional is `艱鉅` (`艱巨` variant). Clean canonical match. |
| 夸夸其谈 | 7818 / kuākuā-qítán | `夸夸其談` → **誇誇其談** (`kuā kuā qí tán`) | `f7c6747a-c7b3-5207-a5c1-979361bdb506` | [MOE-R] lists only `誇誇其談`; [ZDIC] treats `夸夸其談` as equivalent. Only hyphen vs. space punctuation differs. |
| 污蔑 | 9697 / wūmiè | `污蔑` → **污衊** (`wū miè`) | `c4a13be3-30a2-5f0b-aa53-91c967a316c3` | Same word; [MOE-R]/[MOE-V] standard character is `汙衊` with `污` an accepted variant. |
| 知识分子 | 10685 / zhīshi fènzǐ | `知識份子` → **知識分子** (`zhī shi fèn zǐ`) | `1b100b5c-096f-5b46-b915-54df423b6a05` | [MOE-R] standard is `知識分子` (`知識份子` is a common variant). Exact syllable/tone match including neutral `shi`. |
| 沉淀 | 5872 / chéndiàn | `沈澱` → **沉澱** (`chén diàn`) | `9a239690-9f26-59cc-8e8c-cea644ea9677` | **Traditional twin:** [MOE-R] accepts both `沉澱` (standard in science) and `沈澱` as interchangeable variants. Retain HSK `meaningSource`. |
| 荡漾 | 6191 / dàngyàng | `盪漾` → **蕩漾** (`dàng yàng`) | `b07d4169-3aa5-59fb-82e0-514c3396004d` | **Traditional twin:** [MOE-R] cross-references `蕩漾` ↔ `盪漾` (`也作...`) as interchangeable variants. Retain HSK `meaningSource`. |
| 动荡 | 6338 / dòngdàng | `動盪` → **動蕩** (`dòng dàng`) | `ddd6dd08-aaa5-557b-bc97-cdfb77d55c1d` | **Traditional twin (notable catch):** [MOE-C] and TW/HK usage actually prefer `動盪`, while [MOE-R] accepts both `動盪` and `動蕩` ([WIKT] also notes both). Do not present `動蕩` as the sole Traditional form; retain HSK `meaningSource`. |
| 柜台 | 6930 / guìtái | `櫃台` → **櫃檯** (`guì tái`) | `b281ceba-1127-5f90-94d2-efd322510ba9` | **Traditional twin:** [MOE-R] lists `櫃檯` and `櫃臺` as interchangeable (`櫃台` also in [REPO-CEDICT]). Retain HSK `meaningSource`. |
| 秘诀 | 8201 / mìjué | `祕訣` → **秘訣** (`mì jué`) | `7f5f4ebe-1d04-5680-832f-f19a41d42e29` | **Traditional twin (notable catch):** [MOE-V]/[MOE-R] standard character is `祕` (`祕訣`), while `秘訣` is widely used / HK standard. Do not present `秘訣` as the sole Traditional form; retain HSK `meaningSource`. |
| 湿地 | 9063 / shīdì | `溼地` → **濕地** (`shī dì`) | `1298e540-bcdd-5085-b0ac-47c0b5a86e60` | **Traditional twin (notable catch):** [MOE-V]/[MOE-R] dictionary standard character is `溼`, while Taiwan official/geographic names (e.g. 濕地保育法) and HK use `濕地`. Retain HSK `meaningSource`. |

### Group B — 3 same-word pairs with different recorded readings (no HSK audio)

None of these 3 HSK records carry an audio file (`audio: null`), eliminating any
existing HSK recording that would need to be rebound. That does not eliminate
future speech, recording, or tone-pair risks. The overlapping meanings and
recorded readings support grouping the same word; the linked sources do not
establish that every difference is solely a particular sandhi or neutral-tone
transformation. **Preserve both recorded readings explicitly**; do not silently
overwrite either reading or invent unrecorded regional readings.

| Simplified | HSK index / reading | Unindexed ID / form & reading | External cross-validation |
| --- | ---: | --- | --- |
| 一并 | 10205 / yíbìng | `a4b06290-1004-5325-9d6d-1107cdc42268` / 一併, yī bìng | Also a Group A L7 redirect (`一並` → `一併`; `一併` is [MOE-R]/[WIKT] standard). Both [XDHYCD] and [MOE-R] give citation `yībìng`, and [MOE-C] explicitly annotates `(變) yí bìng` (standard `一` tone sandhi before 4th tone). |
| 可不是 | 7744 / kěbúshi | `74f01fd3-0a3b-589a-9848-8a34917d1f12` / 可不是, kě bu shì | Identical Simplified, Traditional, and colloquial gloss. [XDHYCD] gives citation `kěbùshì` (sandhi `kěbúshì`); [MOE-R] notes colloquial weakening; HSK records `kěbúshi` and CC-CEDICT `kě bu shì`. |
| 蹊跷 | 8546 / qīqiao | `72b57552-cba7-5e41-b0a1-191bff2c6cd6` / 蹊蹺, qī qiāo | Identical gloss (`odd; queer; strange; fishy`). [XDHYCD] 7th ed. gives Mainland standard `qīqiao` (neutral 2nd syllable, matching HSK); [ZDIC]/[WIKT]/[REPO-CEDICT] give citation `qīqiāo`. *(Taiwan [MOE-R]/[MOE-C] uses `xī qiāo`, unrecorded in either entry.)* |

---

## Final recommendation: merge with multi-form support: 4

The linked evidence supports grouping these records with their HSK words. This
is a final grouping recommendation, but it must not be implemented by collapsing
the source records or placing only one spelling into a `traditional` string.
The required multi-form presentation and exact reading/audio bindings are
implementation prerequisites, not unresolved lexical decisions.

| Simplified | HSK index / reading | Unindexed ID / recorded form and reading | Required grouping treatment |
| --- | ---: | --- | --- |
| 了解 | 757 / liǎojiě *(has audio)* | `73b39eba-def1-549d-8b86-913c9b659a14` / 瞭解, liǎo jiě | [MOE-R] cross-references `了解` ↔ `瞭解` as interchangeable (`也作「瞭解」` / `也作「了解」`), and `了解` is attested in Song-dynasty texts predating PRC simplification — so `了解` is itself standard Traditional. The unindexed tuple supplies no independent English gloss. Merge **only** as an explicitly labeled alternate Traditional form alongside `了解`. |
| 胡同 | 2489 / hútòng *(has audio)* | `665b991e-3fae-5cef-875a-7c50e0c2ebd3` / 衚衕, hú tòng | Both [XDHYCD] (`胡同 (衚衕)`) and [MOE-R] treat `衚衕` as the classic full Traditional form of `胡同` (note [MOE-R] `hú tong` / `hú tòng`, [MOE-C] `hú tóng`, [XDHYCD] `hútòng`). The unindexed tuple supplies no independent English gloss, and `胡同` is also used in Traditional contexts. Merge **only** as an explicitly labeled Traditional/variant form without dropping `胡同` provenance. |
| 恶心 | 3944 / ěxin *(has audio)* | `3b74fdae-808f-565e-ac9d-b4577f981c33` / 惡心, ě xīn | Same nausea/disgust word ([XDHYCD] citation `ěxīn`, colloquial `ěxin`; [MOE-R] `ě xin` / `ㄜˇ ˙ㄒㄧㄣ`), plus colloquial sense `"to embarrass (deliberately)"`. **Key catch:** Modern Taiwan/HK usage prefers **`噁心`** for nausea/disgust to avoid confusion with the classical homograph `惡心` (`è xīn`, evil heart/vice), whereas [REPO-CEDICT] makes `惡心` the headword and `噁心` its redirect. Because HSK #3944 also carries `ěxin` audio, do **not** adopt `惡心` alone as the sole Traditional form; merge only if both `噁心` and `惡心` are preserved alongside primary `ěxin` audio and secondary `ě xīn`. |
| 恶心 | 3944 / ěxin *(has audio)* | `c7472779-c56b-5adf-8ada-14d051c1e6f2` / 噁心, ě xīn | Companion record to `3b74fdae-...` above (`variant of 惡心\|恶心[e3 xin1]`). [MOE-R] and [WIKT] attest `噁心` for nausea/disgust. Group with `3b74fdae-...` using the required multi-form design, without collapsing the tuples or altering HSK #3944's `ěxin` audio binding. |

---

## Confirmed keep separate: 4

External cross-validation confirms all 4 records are distinct entries that must
remain separate from their paired HSK words.

| Simplified | HSK index / meaning | Unindexed ID / reading and meaning | Cross-validated reason |
| --- | ---: | --- | --- |
| 大学 | 27 / dàxué, university | `8c172264-ac06-555b-a114-a89e7683d8cc` / 大學, Dà xué, *The Great Learning* | Named Confucian classic (one of the Four Books `四書`), not the common noun university ([MOE-R], [ZDIC], [REPO-CEDICT]). |
| 苹果 | 159 / píngguǒ, apple | `d38a596b-b734-531e-9e49-818169a4cf74` / 蘋果, Píng guǒ, Apple (American tech company) | Proper-name corporate entity, not the fruit ([REPO-CEDICT]). |
| 老板 | 2685 / lǎobǎn, boss | `a8ce6641-8438-5ac5-baac-dd05b295c5e0` / 老闆, Lǎo bǎn, Robam (brand) | Proper-name appliance brand, not boss / proprietor ([REPO-CEDICT]). |
| 笼子 | 8070 / lóngzi, cage | `2b339a9a-805e-5804-9936-7955cf5d5b07` / 籠子, lǒng zi, large box / trunk / chest | Distinct 3rd-tone reading (`lǒng zi`) and lidded container/trunk sense, separately attested in [MOE-R] and [ZDIC] alongside `lóng zi` (cage). |

---

## Review limitations

The earlier review reports external checks, while the independent final pass
verified repository identities and the targeted external entries linked below;
it did not independently verify every earlier claim or the print
*Xiandai Hanyu Cidian* 7th edition. Neither pass is independent native-speaker
certification. An exact shared translation is not enough on its own: a
dictionary record can contain extra senses or a different contextual form, and
regional Traditional preferences (e.g., `動盪`/`動蕩`, `祕訣`/`秘訣`,
`溼地`/`濕地`, `噁心`/`惡心`) remain source-scoped rather than normalized into
one "only correct" form. The counts exclude indexed-to-indexed comparisons and
unindexed-to-unindexed comparisons, and do not assert that every other
vocabulary record is unique. The grouping implementation preserves those limits.

## Final external checks

Direct source entries checked for the decisions and corrections above:

- [MOE revised: 了解](https://dict.revised.moe.edu.tw/dictView.jsp?ID=63145)
  records 了解 and also 瞭解 for the understanding sense.
- [MOE revised: 衚衕](https://dict.revised.moe.edu.tw/dictView.jsp?ID=82888)
  defines the lane and also gives 胡同, with `hú tong`; the HSK and dictionary
  records' `hútòng` / `hú tòng` remain unchanged.
- [MOE revised: 噁心](https://dict.revised.moe.edu.tw/dictView.jsp?ID=146789)
  records `ě xin` for nausea/disgust. [MOE revised: 惡心](https://dict.revised.moe.edu.tw/dictView.jsp?ID=146788)
  distinguishes `è xīn` evil intentions from `ě xin` nausea/disgust. The
  CC-CEDICT tuple's own `ě xīn` remains separately attributed.
- [MOE revised: 蕩漾](https://dict.revised.moe.edu.tw/dictView.jsp?ID=44474)
  lists 盪漾 as another written form; [MOE concise: 動盪](https://dict.concised.moe.edu.tw/dictView.jsp?ID=9854)
  records 動盪. Retain the differing exact source forms in both groups.
- [MOE revised: 櫃檯](https://dict.revised.moe.edu.tw/dictView.jsp?ID=73474)
  also lists 櫃臺; [MOE revised: 祕訣](https://dict.revised.moe.edu.tw/dictView.jsp?ID=30996)
  and [MOE revised: 溼地](https://dict.revised.moe.edu.tw/dictView.jsp?ID=127357)
  attest the corresponding recorded HSK-source spellings. Do not equate
  櫃臺 with the exact source spelling 櫃台 without its own binding.
- [MOE concise: 一併](https://dict.concised.moe.edu.tw/dictView.jsp?ID=39979)
  gives `yī bìng` and changed-tone `yí bìng`.
  [MOE revised: 可不是](https://dict.revised.moe.edu.tw/dictView.jsp?ID=76108)
  gives `kě bu shì`; [MOE concise: 可不是](https://dict.concised.moe.edu.tw/dictView.jsp?ID=17975)
  gives `kě bù shì` and changed-tone `kě bú shì`. Preserve the exact HSK
  `kěbúshi` and dictionary `kě bu shì` as recorded; the cited entries do not
  themselves establish that exact HSK tone pattern.
- [MOE revised: 蹊蹺](https://dict.revised.moe.edu.tw/dictView.jsp?ID=104495)
  records Taiwan `xī qiāo`; preserve the two existing source readings without
  claiming this newly checked reading is already in either record.
- [MOE revised: 累贅](https://dict.revised.moe.edu.tw/dictView.jsp?ID=59628)
  gives `léi zhui`, while [MOE concise: 累贅](https://dict.concised.moe.edu.tw/dictView.jsp?ID=13374)
  gives `lěi zhuì`; neither checked entry establishes the earlier claim that
  the latter is secondary or colloquial in MOE-R.
- [MOE revised: 籠](https://dict.revised.moe.edu.tw/dictView.jsp?ID=3883)
  distinguishes the `lóng` cage sense from a `lǒng` deep, covered container;
  [REPO-CEDICT] supplies the separate exact `籠子` tuples.
