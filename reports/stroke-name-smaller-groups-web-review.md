# Website review of the 17 smaller stroke-name groups

Reviewed **408 positions across 186 exact traditional glyphs**. **333 positions** have matching detailed names in both dictionaries; **75 remain slash alternatives**.

| Pair | Positions | Website-supported | Remaining | Selected names |
| --- | ---: | ---: | ---: | --- |
| 横 / 点 | 121 | 121 | 0 | 点: 73, 横: 48 |
| 横 / 竖 | 101 | 41 | 60 | 竖: 23, 横: 18 |
| 点 / 竖 | 36 | 36 | 0 | 竖: 21, 点: 15 |
| 撇折 / 竖折 | 31 | 30 | 1 | 撇折: 30 |
| 撇 / 横 | 25 | 24 | 1 | 横: 13, 撇: 11 |
| 竖折弯钩 / 竖折折钩 | 25 | 25 | 0 | 竖折折钩: 25 |
| 撇 / 点 | 20 | 20 | 0 | 点: 14, 撇: 6 |
| 卧钩 / 斜钩 | 15 | 15 | 0 | 斜钩: 15 |
| 撇 / 竖 | 13 | 13 | 0 | 撇: 10, 竖: 3 |
| 横折 / 横撇 / 横钩 | 8 | 0 | 8 | None |
| 撇折 / 横折 | 4 | 4 | 0 | 撇折: 4 |
| 竖折折 / 竖折撇 | 3 | 0 | 3 | None |
| 横撇 / 横钩 | 2 | 0 | 2 | None |
| 卧钩 / 斜钩 / 竖钩 | 1 | 1 | 0 | 斜钩: 1 |
| 提 / 点 | 1 | 1 | 0 | 提: 1 |
| 提 / 竖 | 1 | 1 | 0 | 提: 1 |
| 竖折 / 竖提 | 1 | 1 | 0 | 竖提: 1 |

## Evidence and limits

The review uses per-stroke names from [古诗句汉语字典](https://gushiju.net/zidian/) and [单词乎笔顺](https://www.dancihu.com/bishun/). For 綠 and 鴻, which lack detailed names in the first dictionary, [好查](https://www.hao86.com/bishun/) supplies the second detailed sequence. Exact page URLs, downloaded-byte SHA-256, stroke numbers, count/order checks, original alternatives and geometry bindings are recorded for every position in [the JSON ledger](stroke-name-smaller-groups-web-review.json). Website agreement is corroboration, not proof that the sites have independent upstream sources. Results stay attributed provisional versions; existing recorded names retain priority.

[Position spreadsheet](stroke-name-smaller-groups-web-review.csv) · [Remaining visual review](stroke-name-review-batches.html)

Only full exact-glyph sequences with compatible five-category order qualify. The broad codes are used to reject order mismatches, never to distinguish 提/横 or 捺/点. A different regional stroke order cannot be aligned by count alone. No simplified/traditional substitution, decomposition transfer or global pair preference is applied.

The Ministry of Education’s [GF 2001—2001 table](https://www.moe.gov.cn/ewebeditor/uploadfile/2015/01/12/20150112170016626.pdf) distinguishes 竖折 (山、世…) from 竖弯 (四、西、范). Dictionary entries that explicitly publish 竖折/竖弯 do not resolve that distinction. Such positions retain both labels.

Taiwan’s official [國字筆畫名稱表](https://language.moe.gov.tw/001/Upload/files/SITE_CONTENT/M0001/STD/fu.htm?open) is also preserved with both original chart images and verified byte hashes. It explicitly distinguishes 點、長頓點、捺 and uses 挑 for the rising stroke. These are official naming references, not animation-based guesses. A chart supplies a type inventory; it does not by itself assign a name to all 408 parent-character occurrences. Regional terminology must stay attached rather than being silently unified. Official animation availability is not used as evidence for a detailed stroke name.

- hanzi-writer-order-contradiction: 62 positions.
- published-alternatives: 13 positions.

Source pages are local reference snapshots under [the input guide](../importer/data/stroke-names/web-review/README.md), not redistributed website content or a new open-license dataset. Runtime exports carry only stroke-name facts and individual attribution. Generate/check offline with `python scripts/review-smaller-stroke-name-groups.py --write` / `--check`.

## Hanzi Writer order checks

The app’s actual Hanzi Writer sequence is the position reference. In addition to count and source-sequence compatibility, this review rejects whole website sequences containing a clear basic-direction contradiction against the bound Hanzi Writer medians. The ledger lists each rejected source position and trajectory. Dot length is never used to assign a name; curved/compound conventions remain unassessed. A sequence without a detected contradiction is compatible with this check, not independently certified. No source names are shifted to another position to conceal a regional order difference.
