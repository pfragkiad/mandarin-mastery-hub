# Round 2 idiom pronunciation review: checked findings

Checked the supplied [round 2 TSV](idiom-pronunciation-audit_r2.tsv) against the
current 282 flagged records and runtime data. All 282 IDs are unique, the scope
matches exactly, and every supplied script form and runtime pinyin matches the
current record. Original file preserved unchanged: 39,006 bytes; SHA-256
`5b3f419c80c83c516624ee7cfd60265b1332ccc817221e7cd922295715962e82`.

This is a review report, **not an imported correction layer**. Runtime records and
the existing source-evidence flags have not been changed by this check.

| Supplied verdict | Rows | Checked interpretation |
| --- | ---: | --- |
| OK | 257 | No reading change proposed; 73 have spacing-only changes. No per-row source citations were supplied, so these labels alone do not close dictionary-evidence flags. |
| READING_ERROR | 10 | Nine corrections supported; reject the proposed xì → jì change in 不系之舟. |
| TONE_VARIANT | 5 | Separate lexical/neutral-tone choices from unequivocal errors; preserve attested alternatives. The Taiwan notes need dictionary-specific qualifications below. |
| REGIONAL_NOTE | 2 | No change proposed; do not infer an error from a different colloquial reading. |
| NOT_AN_IDIOM | 6 | Classification notes, not pinyin corrections. 花花型警 is a film, not a TV title. No records removed. |
| VERIFY | 1 | 见龙卸甲 has film-title context; jiàn is attested in the longer title's transcription. |
| HEADWORD_TYPO | 1 | Correct diagnosis: 已 versus 己. Needs a paired headword/pinyin correction, not a pinyin-only substitution. |

## Nine supported reading corrections

These are supported by exact-expression readings or explicitly identified lexical
compounds in context. A compound reference verifies that occurrence, not every
syllable of a longer phrase. The pinned CC-CEDICT snapshot also records 重担
`zhong4 dan4`, 淡泊 `dan4 bo2`, 处子 `chu3 zi3`, 勒索 `le4 suo3`, and 释卷
`shi4 juan4`. Existing, unrelated syllables need not be regenerated.

| ID | Headword | Current → supported pinyin | Evidence and scope |
| --- | --- | --- | --- |
| idiom-4530 | 千斤重担 | qiān jīn zhòng dān → **qiān jīn zhòng dàn** | [Whole expression](https://www.hanyuguoxue.com/cidian/ci-5b31d0db3); CC-CEDICT 重担 is the noun “heavy burden”. |
| idiom-5800 | 非淡泊无以明志 | fēi dàn pō wú yǐ míng zhì → **fēi dàn bó wú yǐ míng zhì** | [MOE 淡泊](https://dict.revised.moe.edu.tw/dictView.jsp?ID=44050&la=0&powerMode=0) and CC-CEDICT agree on the lexical compound; [the complete quoted sentence](https://www.gushiwenku.cn/mingju/6bc0f710/) also transcribes bó. |
| idiom-6280 | 静若处子 | jìng ruò chù zǐ → **jìng ruò chǔ zǐ** | [Whole expression](https://www.glbd.net/a/cidian/ci-138ecb12c0); [MOE 處子](https://dict.revised.moe.edu.tw/dictView.jsp?ID=125330&la=0&powerMode=0) and CC-CEDICT support chǔ zǐ. Han Dian's longer-expression header contains the competing chù spelling, so do not simply count copied headers. |
| idiom-6448 | 力所不逮 | lì suǒ bù dǎi → **lì suǒ bù dài** | [Baidu Hanyu's exact phrase listing](https://dict.baidu.com/s?py=d%C3%A0i&wd=%E9%80%AE%E7%BB%84%E8%AF%8D) records dài in this expression. |
| idiom-7048 | 淡泊以明志 | dàn pō yǐ míng zhì → **dàn bó yǐ míng zhì** | Same exact lexical compound 淡泊; [the longer proverb's recorded pinyin](https://zidian.openi.cn/chengyu/1169/) also uses bó. |
| idiom-7117 | 将熊熊一窝 | jiāng xióng xióng yī wō → **jiàng xióng xióng yī wō** | [Shanghai government-hosted article](https://service.shanghai.gov.cn/sheninfo/specialdetail.aspx?Id=7294a2e1-155c-4868-a35e-45388d631cd1) transcribes the complete proverb and its latter clause; 将 means “general”. |
| idiom-7209 | 打铁先得自身硬 | dǎ tiě xiān dé zì shēn yìng → **dǎ tiě xiān děi zì shēn yìng** | [北辞郎 exact expression](https://www.ctrans.org/search.php?opts=ex&word=%E6%89%93%E9%93%81) records děi, “must”. |
| idiom-7356 | 勒索敲诈 | lēi suǒ qiāo zhà → **lè suǒ qiāo zhà** | [Whole expression](https://www.hanyuguoxue.com/cidian/ci-1cf09de4d0); CC-CEDICT 勒索 also records lè suǒ. |
| idiom-8055 | 不忍释卷 | bù rěn shì juǎn → **bù rěn shì juàn** | [Whole expression](https://www.hanyuguoxue.com/cidian/ci-1537d9eae8); CC-CEDICT 释卷 records shì juàn, “stop reading”. |

## Reject the 不系之舟 recommendation

For `idiom-7893`, retain **bù xì zhī zhōu** (current text `bù xìzhī zhōu`),
not the proposed **bù jì zhī zhōu**. The r2 explanation applies the modern
“tie” reading too broadly. [The exact four-character dictionary entry](https://www.hanyuzidian.net/chengyu/1cd0af2fea.html)
records xì. [MOE 不繫舟](https://dict.revised.moe.edu.tw/dictView.jsp?ID=21083&la=0&powerMode=0)
also records xì while citing the original 不繫之舟 context. That MOE headword is
three characters: it corroborates the contextual reading, not an exact
four-character headword match. Do not silently substitute one record for another.

## Neutral tones and regional claims

| ID / headword | Checked finding |
| --- | --- |
| idiom-518 啃硬骨头 | Neutral tou is supported by CC-CEDICT 骨头. However, the r2 Taiwan citation is inaccurate: [MOE Revised 骨頭](https://dict.revised.moe.edu.tw/dictView.jsp?ID=70939&la=1&powerMode=0) records **gú tou**, not its claimed gǔ tou. [海词's whole expression](https://dict.cn/%E5%95%83%E7%A1%AC%E9%AA%A8%E5%A4%B4) likewise displays gú tou. Keep lexical, regional and phonetic evidence separate rather than claiming exact cross-region agreement. |
| idiom-4474 功夫之王 | Retain the attested full-tone alternative. [MOE Concise 功夫, martial arts sense](https://dict.concised.moe.edu.tw/dictView.jsp?ID=45126&la=1&powerMode=0) records **gōng fū**. Its [other sense record](https://dict.concised.moe.edu.tw/dictView.jsp?ID=17621&la=1&powerMode=0) records gōng fu. This is also sense- and dictionary-specific, not simply “all PRC versus all Taiwan”. These are compound references, not a certified complete-title reading. |
| idiom-5508 纸里包不住火 | The review itself presents neutral bu as a policy option. Do not change citation bù merely to standardize phonetic realization or neutral-tone spelling. It is not an unequivocal context-reading correction. |
| idiom-5603 玫瑰人生 | Retain the existing attested compound reading méi guī. [MOE Concise](https://dict.concised.moe.edu.tw/dictView.jsp?ID=3876&la=1&powerMode=0) uses méi guī, while [MOE Revised](https://dict.revised.moe.edu.tw/search.jsp?la=0&powerMode=0&word=%E7%8E%AB%E7%91%B0) uses méi gui. The disagreement occurs within MOE dictionaries as well as across regions. |
| idiom-7555 耳朵起茧 | Retain the attested duǒ alternative. [MOE Concise 耳朵](https://dict.concised.moe.edu.tw/dictView.jsp?ID=39899&la=0&powerMode=0) explicitly records **ěr duǒ**, with ěr duo separately marked as a changed reading. [MOE Revised](https://dict.revised.moe.edu.tw/dictView.jsp?ID=148401&la=1&powerMode=0) records neutral duo. The full-tone reading is supported; qualify the source instead of broadly asserting a single MOE form. |

For 烂熟于心 and 七窍流血, r2 proposes no change. Their regional notes alone
do not establish a new exact-headword dictionary match or close a source flag.

## Identity, classification and spacing

- `idiom-8090` correctly diagnoses **严于律已 → 严于律己** and corresponding
  **yǐ → jǐ**. The [correct headword's dictionary entry](https://zdic.net/hans/%E5%9A%B4%E6%96%BC%E5%BE%8B%E5%B7%B1)
  supports yán yú lǜ jǐ. Changing only pronunciation would leave the written
  occurrence and pronunciation inconsistent. Preserve the supplied source and
  apply any future correction as an explicit paired identity/pinyin overlay.
- `idiom-6745` **见龙卸甲** has a film-title referent. The longer title
  [三国之见龙卸甲](https://en.wikipedia.org/wiki/Three_Kingdoms%3A_Resurrection_of_the_Dragon)
  is transcribed with **Jiàn Lóng Xiè Jiǎ**. This supports retaining jiàn in title
  context; the review's characterization as a colloquial/martial-arts saying is
  not established by that source. Do not inherit xiàn from 见龙在田.
- `idiom-7694` **花花型警** is a **film**, as recorded by [its distributor](https://www.meiah.com/movie_detail.php?id=12&lang=tc),
  rather than the TV title claimed in r2. Category observations do not authorize
  dropping entries from the owner's supplied list.
- The 78 “mis-segmented” labels are not 78 pronunciation errors. The review
  changes only spacing in 73 rows, including legitimate connected word spellings
  such as jīngxīn versus jīng xīn. Uniform syllable spacing is a presentation
  convention, not a dictionary reading decision.
- `idiom-6079` **圣殿骑士** is marked “mis-segmented” but its proposed
  syllable-spaced field remains **shèng diànqí shì**. If that field promises one
  syllable per space, it should say **shèng diàn qí shì**. This is a review-file
  consistency issue, not a tone change.
- All 282 proposed readings align to valid syllables and Han occurrence counts.
  The existing strict validator rejects the supplied **chéng jīér rù** for
  `idiom-6832` because the connected jīér lacks a boundary before ér; r2's
  **chéng jī ér rù** supplies that boundary without changing the pronunciation.

The original review supplies no source URLs or per-row dictionary identities.
Its “high” confidence values are editorial assessments, not independently
verified source coverage. The complete file is useful review input, but it
should not be bulk-imported or used to clear every remaining flag unchanged.
