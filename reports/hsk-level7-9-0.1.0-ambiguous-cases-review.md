# HSK Levels 7–9 (v0.1.0) — Ambiguous Cases Sentence Review

Reviewed 2026-11-28 across all **5,600** entries (`5401`–`11000`) in
[hsk3_level7-9_0.0.1.json](../importer/hsk/hsk3_level7-9_0.0.1.json) and carried into
[hsk3_level7-9_0.1.0.json](../importer/hsk/hsk3_level7-9_0.1.0.json).

This report lists **only ambiguous cases** requiring human/native-speaker attention;
unambiguous sentences are omitted.

## Summary of Ambiguous Categories

| Category | Count | Disposition / Notes |
| --- | ---: | --- |
| Explicit non-target / sense reading ambiguity (`ambiguous_word_sense_reading_review`) | 1 | `9263 四肢` (`转动` `zhuǎndòng` vs `zhuàndòng`) |
| Official source reading / spelling conflict (`source_reading_conflict`, `source_spelling_repair`) | 2 | `5714 不见得`, `9382 疼爱` |
| Official POS vs sentence usage caution (`source_pos_analysis_caution`) | 8 | Printed syllabus POS differs from normal/sentence usage |
| End-punctuation / register tone mismatch (ZH vs EN) | 6 | Rhetorical `？`/`！` vs `.` across translation |
| Repeated-headword pairs (same characters, different reading/sense) | 15 pairs (30 rows) | Verified distinct contexts; listed for sense-boundary check |
| Headwords with >1 reading in CC-CEDICT | 55 | Assisted context selected; polyphonic headwords remain review-priority |
| Sentences with surrounding-word polyphony flags | 1013 | Mostly `为/好/只/将/长/曾/正/处/种/便` context disambiguation |
| Blank `syllabus_pos_zh` entries (POS inferred in `0.1.0`) | 443 | Mapped via idiom/CC-CEDICT rules (`fixed-expression`, etc.) |

## 1. Explicit Reading, Spelling, and POS Cautions (11 Cases)

| ID | Headword | Pinyin | Syllabus POS | Flag Kind | Sentence (ZH) | English |
| ---: | --- | --- | --- | --- | --- | --- |
| 5714 | 不见得 | `bújiàndé` | `副` | `source_reading_conflict` | 贵的东西不见得就适合你。 | Something expensive is not necessarily right for you. |
| 7309 | 继 | `jì` | `连` | `source_pos_analysis_caution` | 继姐姐之后，他也考入了这所大学。 | He entered this university after his older sister. |
| 7774 | 空前 | `kōngqián` | `动` | `source_pos_analysis_caution` | 这次展览参观人数之多，可谓空前。 | This exhibition's attendance is unprecedented. |
| 7966 | 连年 | `liánnián` | `动` | `source_pos_analysis_caution` | 这个地区连年丰收，农户收入增加。 | Successive harvests increased farmers' incomes in this region. |
| 8356 | 年均 | `niánjūn` | `动` | `source_pos_analysis_caution` | 这家小店年均接待顾客数万人。 | This shop serves tens of thousands of customers annually on average. |
| 8586 | 迄今 | `qìjīn` | `动` | `source_pos_analysis_caution` | 这是她迄今写过最长的一部小说。 | This is her longest novel to date. |
| 9263 | 四肢 | `sìzhī` | `名` | `ambiguous_word_sense_reading_review` | 这只木偶的四肢都能灵活转动。 | All four limbs of this puppet can move freely. |
| 9382 | 疼爱 | `téngài` | `动` | `source_spelling_repair` | 爷爷虽然疼爱孙女，却从不替她做作业。 | Although Grandpa adores his granddaughter, he never does her homework. |
| 9701 | 无比 | `wúbǐ` | `动` | `source_pos_analysis_caution` | 这份亲手做的礼物让她感到无比幸福。 | This handmade gift made her feel happier than ever. |
| 10373 | 由衷 | `yóuzhōng` | `动` | `source_pos_analysis_caution` | 看到旧桥重获新生，我由衷地感到高兴。 | Seeing the old bridge restored, I felt sincerely happy. |
| 10846 | 转眼 | `zhuǎnyǎn` | `动` | `source_pos_analysis_caution` | 转眼又到毕业季，校园里的栀子花开了。 | Graduation season has come around again, and the campus gardenias are blooming. |

## 2. End-Punctuation / Rhetorical Mismatches (ZH vs EN, 6 Cases)

Sentences where Chinese and English end punctuation diverge (e.g. rhetorical question or exclamation rendered as a statement, or vice versa):

| ID | Headword | Sentence (ZH) | English |
| ---: | --- | --- | --- |
| 6120 | 打搅 | 这么晚打电话，没打搅你休息吧？ | I hope my late call did not disturb your rest. |
| 6485 | 反问 | 他反问我，难道没有别的办法？ | He asked me in return whether there was no other way. |
| 8306 | 纳闷儿 | 我正纳闷儿呢，他怎么还没来？ | I was just wondering why he hasn't come. |
| 9657 | 未免 | 只看了第一页就说无聊，未免太早了吧。 | Isn't it too soon to call it boring after just one page? |
| 9772 | 稀奇 | 这种折叠椅我头一回见，真稀奇。 | This is my first time seeing this kind of folding chair; how unusual! |
| 9930 | 泄气 | 才试一次就泄气，未免太早了吧。 | Isn't it too soon to lose heart after just one attempt? |

## 3. Repeated-Headword Pairs (15 Pairs / 30 Rows)

Each pair shares the exact same simplified characters with different readings or senses; listed so reviewers can confirm no cross-sense leakage:

| Headword | IDs & Readings | Sentences |
| --- | --- | --- |
| 制服 | 10729 (`zhìfú`) / 10730 (`zhìfú`) | 展厅工作人员穿着统一的深蓝色制服。 / 故事里的勇士靠智慧制服了贪吃的怪兽。 |
| 呛 | 8644 (`qiāng`) / 8659 (`qiàng`) | 喝水别这么急，小心呛着。 / 炒辣椒的味道太重，呛得他直咳嗽。 |
| 圈 | 7668 (`juān`) / 7670 (`juàn`) | 牧人把散开的羊重新圈进围栏。 / 爷爷每天清早都去打扫猪圈。 |
| 大意 | 6145 (`dàyì`) / 6146 (`dàyi`) | 这段文章的大意，你能说说吗？ / 这回是我大意了，忘了检查日期。 |
| 担 | 6160 (`dān`) / 6174 (`dàn`) | 这点风险我来担，你放心试吧。 / 老人挑着一担蔬菜走向集市。 |
| 拧 | 8371 (`níng`) / 8376 (`nǐng`) | 她把湿毛巾拧干后晾在阳台上。 / 他拧开瓶盖，倒了一杯水。 |
| 挨 | 5402 (`āi`) / 5404 (`ái`) | 你的椅子挨着窗户，坐着凉快。 / 作业忘带了，他又挨了一顿批评。 |
| 晃 | 7172 (`huǎng`) / 7175 (`huàng`) | 镜子反射的阳光晃得我睁不开眼。 / 别晃桌子，杯子里的水快洒了。 |
| 码 | 8129 (`mǎ`) / 8130 (`mǎ`) | 她买了两码布，准备做条裙子。 / 工人把砖整齐地码在墙边。 |
| 粉丝 | 6568 (`fěnsī`) / 6569 (`fěnsī`) | 粉丝泡软以后，再放进汤里。 / 演出结束后，粉丝们仍在门外等候。 |
| 缝 | 6616 (`féng`) / 6621 (`fèng`) | 衬衫袖口开线了，我给你缝一下。 / 门缝里透进一线灯光，看来他还没睡。 |
| 自负 | 10913 (`zìfù`) / 10914 (`zìfù`) | 活动提供午餐，往返交通费由参加者自负。 / 他太自负，不肯听取任何修改意见。 |
| 蒙 | 8179 (`mēng`) / 8182 (`méng`) | 别让他蒙了，这票根本不用买。 / 他用布蒙住双眼，参加辨声游戏。 |
| 闷 | 8174 (`mēn`) / 8178 (`mèn`) | 窗户关得太严，屋里真闷。 / 整天待在家里，我觉得闷得慌。 |
| 麻 | 8119 (`má`) / 8120 (`má`) | 蹲得太久，我的腿都麻了。 / 这条绳子是用麻搓成的。 |

## 4. Top Surrounding-Word Polyphony Review Prompts

High-frequency non-target polyphonic characters/compounds flagged in `reading_review_flags` for contextual tone confirmation:

| Token | Flag Kind | Occurrences |
| --- | --- | ---: |
| 为 | `single_character_polyphony_needs_context_review` | 103 |
| 好 | `single_character_polyphony_needs_context_review` | 85 |
| 只 | `single_character_polyphony_needs_context_review` | 83 |
| 将 | `single_character_polyphony_needs_context_review` | 75 |
| 这种 | `compound_polyphony_needs_context_review` | 38 |
| 长 | `single_character_polyphony_needs_context_review` | 23 |
| 修好 | `compound_polyphony_needs_context_review` | 20 |
| 还有 | `compound_polyphony_needs_context_review` | 19 |
| 曾 | `single_character_polyphony_needs_context_review` | 19 |
| 这场 | `compound_polyphony_needs_context_review` | 19 |
| 正 | `single_character_polyphony_needs_context_review` | 15 |
| 处 | `single_character_polyphony_needs_context_review` | 14 |
| 远处 | `compound_polyphony_needs_context_review` | 14 |
| 一只 | `compound_polyphony_needs_context_review` | 14 |
| 一场 | `compound_polyphony_needs_context_review` | 13 |
| 种 | `single_character_polyphony_needs_context_review` | 12 |
| 传来 | `compound_polyphony_needs_context_review` | 12 |
| 便 | `single_character_polyphony_needs_context_review` | 12 |
| 几种 | `compound_polyphony_needs_context_review` | 11 |
| 一种 | `compound_polyphony_needs_context_review` | 10 |

## 5. Metadata Enrichment Summary (`0.1.0`)

- **Output file:** [hsk3_level7-9_0.1.0.json](../importer/hsk/hsk3_level7-9_0.1.0.json) (`data_version`: `0.1.0`, 9,250,638 bytes)
- **English meanings (`meaning_en`):** 5,600 / 5,600 populated (5,598 CC-CEDICT + 2 editorial)
- **POS distribution (`primary_pos_id`):** {'verb': 2322, 'noun': 1848, 'adjective': 786, 'fixed-expression': 424, 'adverb': 156, 'conjunction': 25, 'classifier': 18, 'pronoun': 7, 'quantifier': 4, 'preposition': 4}
- **Top topics (`primary_topic_id`):** {'qualities-feelings': 686, 'daily-actions': 577, 'abstract-concepts': 445, 'leisure-media': 441, 'animals-weather': 363, 'home-objects': 343, 'society-government-law': 311, 'shopping-money': 289, 'places-directions': 284, 'work-jobs': 234}
