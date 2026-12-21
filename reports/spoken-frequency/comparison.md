# Spoken-frequency dataset comparison

Source snapshot: 2026-12-11. Offline analysis; character data is also available in usage-order.json and exact vocabulary word matches in word-frequency.json. These data imports do not implement frontend behavior.

Both sources provide **character and word tables**. Character counts include occurrences inside words; word counts follow each source's segmentation. Never use one as the other.

## Corpus statistics

| Source | Level | Types | Token denominator | Contexts |
| --- | --- | ---: | ---: | ---: |
| SUBTLEX-CH | characters | 5,936 | 46,841,097 | 6,243 |
| SUBTLEX-CH | words | 99,121 | 33,546,516 | 6,243 |
| Chipola | characters | 4,613 | 46,679,524 | 5,175 |
| Chipola | words | 88,085 | 31,207,184 | 5,175 |

## 啥: exact character comparison

| Source | Rank | Per million characters | Contexts containing it |
| --- | ---: | ---: | ---: |
| Current Jun Da | 2,082 | 32.72 | Not recorded here |
| SUBTLEX-CH | 1,060 | 93.27 | 24.51% |
| Chipola | 568 | 221.23 | 55.59% |

## Selected word comparisons

Ranks here are among words, not characters. Empty/missing measurements are shown as —.

| Word | SUBTLEX rank | SUBTLEX per million words | Chipola rank | Chipola per million words |
| --- | ---: | ---: | ---: | ---: |
| 啥 | 726 | 130.15 | 326 | 306.82 |
| 吗 | 15 | 7,428.10 | 79 | 1,940.87 |
| 呢 | 59 | 2,287.93 | 53 | 3,052.82 |
| 嗯 | 128 | 1,032.57 | 509 | 185.37 |
| 吧 | 25 | 5,785.52 | 63 | 2,501.86 |
| 哦 | 63 | 2,068.17 | 401 | 241.61 |
| 啊 | 38 | 3,903.92 | 40 | 3,887.50 |
| 什么 | 17 | 7,050.42 | 36 | 4,165.87 |
| 然后 | 145 | 886.89 | 15 | 9,031.25 |
| 就是 | 152 | 838.75 | 16 | 9,017.47 |
| 其实 | 476 | 210.66 | 28 | 5,700.35 |
| 觉得 | 87 | 1,521.68 | 21 | 6,893.64 |

## Cumulative corpus coverage

Includes every type tied at the cutoff. These percentages use each source's full corpus, independently of application matching.

| Source / level | Top 100 | Top 500 | Top 1,000 | Top 2,000 | Top 5,000 |
| --- | ---: | ---: | ---: | ---: | ---: |
| subtlex-characters | 58.1674% | 85.0241% | 93.9678% | 98.8619% | 99.9977% |
| subtlex-words | 56.0877% | 74.9017% | 81.5114% | 87.2948% | 93.3097% |
| chipola-characters | 62.4736% | 88.0994% | 95.5017% | 99.1720% | 100.0000% |
| chipola-words | 58.7118% | 76.7871% | 83.0098% | 88.2911% | 93.6134% |

## Exact application coverage

Character bindings refer to raw Characters catalogue rows; pure component presentation is outside this audit. Vocabulary bindings include only explicit entryKind=word records and their recorded simplified/traditional fields. No variant spellings are manufactured. Coverage counts each written form once even when several record IDs share it.

| Level | Unique app forms | Source | Exact matched forms | Matched record IDs | Corpus token coverage |
| --- | ---: | --- | ---: | ---: | ---: |
| characters | 10,166 | SUBTLEX-CH | 5,935 | 5,935 | 99.999985% |
| characters | 10,166 | Chipola | 4,613 | 4,613 | 100.000000% |
| words | 12,738 | SUBTLEX-CH | 11,933 | 12,237 | 94.028778% |
| words | 12,738 | Chipola | 11,896 | 12,195 | 94.302171% |

## Method and limitations

- **rank:** Descending token count, competition ranks (1, 2, 2, 4); source-row order within ties.
- **cumulative:** All corpus tokens through the entire tied count group, divided by the full source token denominator.
- **identity:** Exact written forms only. No script conversion, Unicode normalization, reading-specific inference, character-to-word aggregation, or cross-source blending.
- **missing:** Null/empty CSV cell means absent from that source table, not a measured zero.
- **contexts:** SUBTLEX: films/TV episodes. Chipola: transcript rows in Chipola_text.csv. Context percentages are not token frequencies.
- **wordUnits:** Each source's recorded word segmentation; word ranks are not directly interchangeable across tokenizers.
- **baseline:** Jun Da all-forms source ranks/percentages, unchanged; no spoken component/radical exposure is derived.
- Chipola's paper abstract reports 41.7 million characters. The downloaded character table sums to 46,679,524; its supplied perMILL values agree with that sum. Use the table denominator, not the abstract estimate.
- Chipola_char.csv is not sorted by numeric frequency. Source row positions are not character ranks.
- Subtitles and podcasts approximate spoken exposure; neither is a representative sample of all spontaneous conversation.
- Complete word rankings remain offline; exact vocabulary word matches are separately exported to public/data/word-frequency.json. Character ranks are imported into usage-order.json. Source reuse notices remain attached and do not assert additional permissions.

SUBTLEX context counts refer to 6,243 films/episodes; Chipola counts refer to 5,175 transcript rows. Their context percentages describe different sampling units and should not be pooled.

The existing public/data/usage-order.json exposes characterFrequencySources.written, .subtlex and .chipola for future frontend integration. The character rate ratio against Jun Da is descriptive of these corpora, not a universal spoken-importance score. Missing forms remain unranked, not zero-frequency. Do not derive spoken component/radical ranks without a separately validated exposure calculation.

## Provenance and reuse

- [SUBTLEX-CH](https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch/overview.htm): Cai, Qing & Brysbaert, Marc (2010). SUBTLEX-CH: Chinese Word and Character Frequencies Based on Film Subtitles. PLOS ONE 5(6), e10729. [Publication](https://doi.org/10.1371/journal.pone.0010729). Review before application redistribution: the publication is CC Attribution, but its dataset availability text expressly describes research use; no commercial permission is asserted here.
- [Chipola](https://osf.io/mu7r2/): Zhao, Ning & Lei, Lei (2025). Chipola: A Chinese Podcast Lexical Database for capturing spoken language nuances and predicting behavioral data. Behavior Research Methods 57, 166. [Publication](https://doi.org/10.3758/s13428-025-02697-0). No explicit license in checked OSF node metadata or GitHub repository. Public download is not treated as permission to redistribute in the application.

The source manifest binds exact extracted member bytes to checksummed upstream archives. Chipola's GitHub README points to Releases, but no releases were present when checked; the preserved snapshot comes from OSF.

## Outputs and reproduction

See [README.md](README.md) for all CSV columns and file purposes. [stats.json](stats.json) contains complete top-rank coverage, examples, application coverage, source notices, input checksums and output checksums.

```sh
python scripts/build-spoken-frequency.py --write
python scripts/build-spoken-frequency.py --check
python scripts/build-spoken-frequency.test.py
```
