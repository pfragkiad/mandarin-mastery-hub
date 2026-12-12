# Vocabulary word-frequency import

Two independent word-frequency sources: SUBTLEX-CH and Chipola. There is no Written/Jun Da word-frequency source. HSK metadata is unchanged.

The runtime export binds 12,408 existing word record IDs and 12,738 distinct recorded written forms. Verbs are included; ranks remain global word ranks, not verb-only ranks.

## Coverage

| Source | Full source word types | Word token denominator | Matched exact forms | Form coverage | Matched record IDs | Corpus token coverage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| subtlex | 99,121 | 33,546,516 | 11,933 | 93.6803% | 12,237 | 94.028778% |
| chipola | 88,085 | 31,207,184 | 11,896 | 93.3899% | 12,195 | 94.302171% |

Form coverage uses distinct recorded written forms; record counts keep duplicate headwords/readings as separate IDs. Corpus token coverage counts each matched form once, divided by the full corpus token denominator.

## Selected word ranks

These are measured word ranks. Character ranks, HSK levels and HSK indices are not interchangeable with them. A word absent from Vocabulary is shown for comparison only and is not added by this import.

| Written form | Existing vocabulary form | SUBTLEX rank | Chipola rank |
| --- | --- | ---: | ---: |
| 是 | Yes | 4 | 2 |
| 说 | Yes | 18 | 13 |
| 做 | Yes | 42 | 44 |
| 吃 | Yes | 153 | 130 |
| 学习 | Yes | 1,217 | 436 |
| 喜欢 | Yes | 96 | 126 |
| 什么 | Yes | 17 | 36 |
| 其实 | Yes | 476 | 28 |
| 爸爸 | Yes | 190 | 845 |
| 苹果 | Yes | 2,938 | 1,194 |
| 铅笔 | Yes | 6,613 | 13,187 |
| 啥 | Yes | 726 | 326 |
| 哎 | Yes | 2,415 | 331 |

## Data contract and limits

- **rank:** Full-source word counts, descending numeric order, competition ties (1,2,2,4). Vocabulary and POS filters do not renumber ranks.
- **percent:** Recorded word count / full source word token denominator * 100. No character-frequency calculation or HSK/index proxy.
- **cumulative:** Full corpus coverage through the entire tied count group, before selecting application headwords.
- **identity:** Exact recorded simplified/traditional word forms only, with unchanged vocabulary record IDs. No Unicode normalization, script conversion, substring matching or inferred segmentation.
- **scope:** Explicit entryKind=word records, including verbs and all other recorded parts of speech. Not phrases or idioms. Measurements aggregate all source POS/readings/senses of the written form; never assign them to a particular verb use or reading.
- **missing:** Absent source entry means unavailable, not zero. Never substitute the other source or a character rank.
- **written:** No written word source is supplied. Jun Da is character-only. HSK level/index remain curriculum metadata, never empirical frequency.
- **coverage:** Form coverage counts each exact headword once; record-ID coverage preserves homographs. Source corpus token coverage has a separate denominator.

The runtime file exports only exact app headword matches, keeping it below 10 MB. All full-source ranks, denominators, top-rank coverage and top-word anchor values are calculated before that selection. Complete word tables remain in the offline reports/source snapshots. This import adds no vocabulary records or dictionary content.

The supplied context's approximate claims should not be used as data: for example, 啥 is word rank #726 in SUBTLEX and #326 in Chipola, not top 50–300. See measured values above rather than assuming any relationship between HSK ordering and corpus ordering.

Runtime: `public/data/word-frequency.json` (5,276,289 bytes), SHA-256 `7bff0fd746b89637a336ea5a8e7fce5d628edcd38440234f3c64540cc1350105`.

Source metadata and original attribution/reuse notices remain in the runtime JSON. Full input bindings, missing forms/record IDs and examples are in [word-import.json](word-import.json). The frontend contract is in [WORD_FREQUENCY.md](../../public/data/WORD_FREQUENCY.md).

```sh
python scripts/import-word-frequency.py --write
python scripts/import-word-frequency.py --check
python scripts/import-word-frequency.test.py
```

No frontend changes. Load the new sidecar lazily only when implementing word-frequency features; do not eagerly import it into vocabulary/page bundles.
