# Idiom pronunciation review (`flagged_for_review` audit)

Reviewed 2026-12-20 against [idiom-pronunciation-audit.md](idiom-pronunciation-audit.md),
[idiom-pronunciation-audit.tsv](idiom-pronunciation-audit.tsv), character-reading
triage (`public/data/characters.json`), and targeted web-search cross-checks
(Mainland *现代汉语词典* / Baidu Hanyu / Zdic and Taiwan MOE Revised Mandarin
Dictionary). This review does **not** modify runtime data (`public/data/idioms.json`)
or `importer/data/idioms/pronunciation-corrections.json`.

All **2,461** `status=flagged_for_review` entries from the audit are classified in
the companion [idiom-pronunciation-review.tsv](idiom-pronunciation-review.tsv).

## Summary by review bucket and assessment

| Review bucket | Entries | `correction_needed` | `supplied_correct` | `attested_variation` | `provisional_single_source` | `unverified_no_source` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `xinhua_wiktionary_disagree` | 31 | 12 | 14 | 5 | 0 | 0 |
| `wiktionary_only_diff` | 18 | 13 | 1 | 4 | 0 | 0 |
| `xinhua_only_diff` | 236 | 203 | 27 | 6 | 0 | 0 |
| `xinhua_only_match` | 1,419 | 0 | 0 | 0 | 1,419 | 0 |
| `wiktionary_only_match` | 51 | 0 | 0 | 0 | 51 | 0 |
| `no_lexical_reference` | 706 | 63 | 0 | 0 | 0 | 643 |
| **Total** | **2,461** | **291** | **42** | **15** | **1,470** | **643** |

## Key findings

### 1. Both Xinhua and Wiktionary present, disagreeing (`xinhua_wiktionary_disagree`: 31)
All 31 entries were cross-checked via web search:
- **12 `correction_needed`**:
  - `idiom-1150` 一哄而上: `yī hòng ér shàng` (supplied `hōng` and Xinhua `hǒng` are wrong).
  - `idiom-1984` 各有所长: `gè yǒu suǒ cháng` (supplied `zhǎng` wrong; Xinhua `chéng` typo).
  - `idiom-3761` 塞上江南: `sài shàng jiāng nán` (both supplied and Xinhua have `sāi`).
  - `idiom-5620` 出头露面: `chū tóu lòu miàn` (Wiktionary `lòu` matches *现代汉语词典* & Taiwan MOE; supplied/Xinhua `lù` is non-standard here).
  - `idiom-5730` 击中要害: `jī zhòng yào hài` (supplied & Wiktionary `zhōng` wrong).
  - `idiom-5777` 反攻倒算: `fǎn gōng dǎo suàn` (supplied & Wiktionary `dào` wrong).
  - `idiom-5908` 三年五载: `sān nián wǔ zǎi` (supplied & Xinhua `zài` wrong).
  - `idiom-6173` 帝王将相: `dì wáng jiàng xiàng` (supplied `jiāng` wrong; Xinhua `jiòn` typo).
  - `idiom-7440` 败军之将: `bài jūn zhī jiàng` (supplied & Wiktionary `jiāng` wrong).
  - `idiom-7681` 易地而处: `yì dì ér chǔ` (supplied `de`/`chù` and Wiktionary `chù` wrong).
  - `idiom-7868` 出乖露丑: `chū guāi lòu chǒu` (Wiktionary `lòu` matches dictionaries; supplied/Xinhua `lù` non-standard).
  - `idiom-7896` 手脚干净: `shǒu jiǎo gān jìng` (both supplied and Xinhua have `gàn jìng`).
- **14 `supplied_correct`**: Supplied pinyin is standard; the discrepancy is a Xinhua typo (`idiom-5716` 以德报德 `yu`, `idiom-6040` 喜怒不形于色 `xìng`, `idiom-6656` 岁寒三友 `sā`, `idiom-6744` 尺寸之功 `cù`, `idiom-7945` 如之奈何 `nai`), a Xinhua tone error (`idiom-1229` 无可比拟 `nì`, `idiom-2494` 望闻问切 `qiē`, `idiom-6156` 百花争妍 `yàn`, `idiom-8006` 有隙可乘 `chèng`), or a Wiktionary error/variant (`idiom-683` 口口相传 `xiàng`, `idiom-1980` 蜂拥而上 `yǒng`, `idiom-6523` 额手称庆 `chéng`, `idiom-6767` 祸福相依 `xiàng`, `idiom-7192` 掎角之势 `jī`).
- **5 `attested_variation`**:
  - Mainland vs. Taiwan MOE: `idiom-5206` 前呼后拥 (`yōng` vs. `yǒng`), `idiom-5869` 春秋笔法 (`fǎ` vs. `fá`).
  - Literary vs. Mainland textbook: `idiom-6187` 杀人不见血 (`xuè` vs. `xiě`).
  - Citation full tone vs. neutral tone: `idiom-6397` 绣花枕头 (`tóu` vs. `tou`), `idiom-7515` 过河卒子 (`zǐ` vs. `zi`).

### 2. Wiktionary-only differs from supplied (`wiktionary_only_diff`: 18)
All 18 entries were cross-checked via web search:
- **13 `correction_needed`**: Clear supplied-pinyin polyphone/tone errors confirmed against Wiktionary and web dictionaries — `idiom-722` 令人咋舌 (`zǎ` → `zé`), `idiom-1449` 填海造地 (`de` → `dì`), `idiom-1884` 取之不尽 (`jǐn` → `jìn`), `idiom-2608` 吹拉弹唱 (`dàn` → `tán`), `idiom-2629` 大喝一声 (`hē` → `hè`), `idiom-2826` 勿以善小而不为 (`wèi` → `wéi`), `idiom-3197` 勿以恶小而为之 (`wèi` → `wéi`), `idiom-3700` 曲终人散 (`qū` → `qǔ`), `idiom-3706` 丈二和尚摸不着头脑 (`zhe` → `zháo`), `idiom-4834` 种瓜得瓜 (`zhǒng` → `zhòng`), `idiom-6084` 气数已尽 (`jǐn` → `jìn`), `idiom-6788` 多不胜数 (`shù` → `shǔ`; `shèng` Mainland / `shēng` traditional), `idiom-8028` 干卿何事 (`gàn` → `gān`).
- **1 `supplied_correct`**: `idiom-4657` 倾囊相助 (`xiāng zhù` is correct; Wiktionary `xiàngzhù` is wrong).
- **4 `attested_variation`**: `idiom-4811` 无心插柳柳成荫 (`chéng yīn` Mainland vs. `chéng yìn` Taiwan MOE), `idiom-6137` 刀子嘴豆腐心 (citation `zǐ`/`fǔ` vs. neutral `zi`/`fu`), `idiom-6942` 不见棺材不掉泪 (`guāncái` vs. `guāncai`), `idiom-8219` 不自由毋宁死 (`wú níng` vs. `wú nìng`, `bù`/`bú` sandhi).

### 3. Xinhua-only differs from supplied (`xinhua_only_diff`: 236)
- **203 `correction_needed`**:
  - **198** entries where `supplied_pinyin` has character-default polyphone/tone errors (most commonly `地=de`, `为=wèi`, `长=zhǎng`, `重=zhòng`, `尽=jǐn`, `省=shěng`, `乐=lè`, `薄=báo`, `分=fēn`, `难=nán`, `发=fā`, `兴=xìng`, `磅礴=bàng bó`, `羽扇纶巾=lún`, `臧否=fǒu`, `北门锁钥=yào`, `味如嚼蜡=jué`, `叨陪末座=dāo`, `如切如磋=qiè`, `半部论语治天下=lùn`, `予取予夺=yǔ`, `谓予不信=yǔ`, `曲意迎合=qū`, `形只影单=zhǐ`) and `chinese_xinhua` is standard.
  - **5** entries where **both** supplied and Xinhua have errors (do not blindly copy Xinhua):
    - `idiom-7554` 卖文为生: supplied `wèi`, Xinhua `shēn` typo → `mài wén wéi shēng`.
    - `idiom-7750` 失败为成功之母: supplied `wèi`, Xinhua truncated `m` → `shī bài wéi chéng gōng zhī mǔ`.
    - `idiom-8016` 不贪为宝: supplied `wèi`, Xinhua `wé` typo → `bù tān wéi bǎo`.
    - `idiom-8310` 穷形尽相: supplied `jǐn xiāng`, Xinhua `jì` typo → `qióng xíng jìn xiàng`.
    - `idiom-8402` 与民更始: supplied `gèng`, Xinhua `rén` (wrong char) → `yǔ mín gēng shǐ`.
- **27 `supplied_correct`**: Xinhua contains source typos, missing/truncated syllables, wrong characters, or wrong tones/readings (e.g., `idiom-817` 切身体会 `qiē`, `idiom-1527` 受制于人 `yù`, `idiom-1528` 扼腕叹息 `wǎn`, `idiom-3001` 虚晃一枪 `xiù`, `idiom-3079` 令人捧腹 `fǔ`, `idiom-3312` 开怀畅饮 `huán`, `idiom-3351` 英雄辈出 `xóng`, `idiom-3925` 钢筋铁骨 `jīng`, `idiom-3943` 书声琅琅 `lǎng lǎng`, `idiom-4596` 关门闭户 `guēn`, `idiom-4741` 以身殉国 `shēng`, `idiom-5119` 半丝半缕 `lǜ`, `idiom-5356` 缺吃少穿 `xhǎo`, `idiom-5515` 水至清则无鱼 missing `zé`, `idiom-5776` 汪洋恣肆 `zī`, `idiom-5823` 习焉不察 `xī`, `idiom-6092` 罢黜百家 `bā`, `idiom-6128` 内圣外王 `zhǔ`, `idiom-6222` 人才难得 `cái`, `idiom-6380` 胜败乃兵家常事 truncated `shì`, `idiom-7199` 岁月不居 `jú`, `idiom-8263` 子曰诗云 `yuè`, `idiom-8355` 现世现报 `bòo`).
- **6 `attested_variation`**: `idiom-5135` 人生自古谁无死 (`shéi`/`shuí`), `idiom-4097` 远水解不了近渴 (`le`/`liǎo`), and 4 neutral-vs-full tone pairs (`idiom-6613`, `idiom-7267`, `idiom-7534`, `idiom-8086`).

### 4. No lexical reference (`no_lexical_reference`: 706)
All 706 entries aligned cleanly against `public/data/characters.json`, with 17 containing toneless syllables in `supplied_pinyin` and 216 containing polyphonic-character suspects.
- **63 `correction_needed`** (confirmed via polyphone triage and web-search checks):
  - `地=de → dì` (9 entries: `idiom-3941`, `idiom-5030`, `idiom-6905`, `idiom-6985`, `idiom-7002`, `idiom-7024`, `idiom-7070`, `idiom-7967`, `idiom-8366`).
  - `着=zhe → zháo / zhāo` (4 entries: `idiom-4459` 前不着村后不着店 `zháo`, `idiom-7837` 上不着天 `zháo`, `idiom-5642` 一着不慎 `zhāo`, `idiom-7918` 一着不慎满盘皆输 `zhāo`).
  - `了=le → liǎo` (`idiom-4631` 大事化小小事化了).
  - High-frequency polyphone errors: `idiom-207` 率先垂范 (`lǜ` → `shuài`), `idiom-354` 重建家园 (`zhòng` → `chóng`), `idiom-848` 铺平道路 (`pù` → `pū`), `idiom-925` 还本付息 (`hái` → `huán`), `idiom-1459` 长足进展 (`zhǎng` → `cháng`), `idiom-4051` 差之毫厘 & `idiom-8453` 差之毫厘谬以千里 (`chà` → `chā`), `idiom-4864` 仁者乐山 (`lè` → `yào`), `idiom-5798` 鲜克有终 (`xiān` → `xiǎn`), `idiom-6236` 砍瓜切菜 (`qiè` → `qiē`), `idiom-6388` 一朝权在手 (`cháo` → `zhāo`), `idiom-8114` 千年万载 (`zài` → `zǎi`), `idiom-8380` 如临深渊如履薄冰 (`báo` → `bó`), `idiom-8480` 患难相恤 (`nán` → `nàn`), plus `为=wèi → wéi`, `兴=xìng → xīng`, `尽=jǐn → jìn`, `种=zhǒng → zhòng`, `薄=báo → bó`, `将=jiāng → jiàng`, `宁=níng → nìng`, `好=hǎo → hào`, `难=nán → nàn`, `干=gàn → gān`, `更=gèng → gēng`, `分=fēn → fèn`.
- **643 `unverified_no_source`**: Passed syllable-inventory and high-risk polyphone triage; retained as unverified due to absent dictionary coverage.

### 5. Single-source matches (`xinhua_only_match`: 1,419; `wiktionary_only_match`: 51)
All **1,470** entries match their single available lexical source (ignoring spacing/apostrophes/hyphens/case) and have zero toneless or invalid syllables. They remain `provisional_single_source` under the owner's two-source agreement rule.

## Verification and limits
- Programmatic checks covered all 2,461 flagged rows in `reports/idiom-pronunciation-audit.tsv`.
- Web-search verification covered all 31 `xinhua_wiktionary_disagree` entries, all 18 `wiktionary_only_diff` entries, disputed `xinhua_only_diff` entries, and representative `no_lexical_reference` polyphone errors.
- The 1,470 `provisional_single_source` and 643 `unverified_no_source` entries were audited programmatically rather than individually web-searched.
- Notice also a source-headword typo in `idiom-8090`: `严于律已` (uses `已` instead of `己`, with `supplied_pinyin` `yán yú lǜ yǐ` vs. Xinhua `yán yú lǜ jǐ`).
