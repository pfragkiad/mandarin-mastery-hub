# Website review of three stroke-name pairs

Reviewed **531 positions across 396 exact traditional glyphs**. **398 positions** have matching detailed names in both dictionaries; **133 remain slash alternatives**.

| Pair | Positions | Website-supported | Remaining | Selected names |
| --- | ---: | ---: | ---: | --- |
| 捺 / 点 | 259 | 259 | 0 | 点: 254, 捺: 5 |
| 提 / 横 | 139 | 139 | 0 | 提: 100, 横: 39 |
| 竖弯 / 竖折 | 133 | 0 | 133 | None |

## Evidence and limits

The review uses per-stroke names from [古诗句汉语字典](https://gushiju.net/zidian/) and [单词乎笔顺](https://www.dancihu.com/bishun/). For 綠 and 鴻, which lack detailed names in the first dictionary, [好查](https://www.hao86.com/bishun/) supplies the second detailed sequence. Exact page URLs, downloaded-byte SHA-256, stroke numbers, count/order checks, original alternatives and geometry bindings are recorded for every position in [the JSON ledger](stroke-name-web-review.json). Website agreement is corroboration, not proof that the sites have independent upstream sources. Results stay attributed provisional versions; existing recorded names retain priority.

[Position spreadsheet](stroke-name-web-review.csv) · [Remaining visual review](stroke-name-review-batches.html)

Only full exact-glyph sequences with compatible five-category order qualify. The broad codes are used to reject order mismatches, never to distinguish 提/横 or 捺/点. A different regional stroke order cannot be aligned by count alone. No simplified/traditional substitution, decomposition transfer or global pair preference is applied.

The Ministry of Education’s [GF 2001—2001 table](https://www.moe.gov.cn/ewebeditor/uploadfile/2015/01/12/20150112170016626.pdf) distinguishes 竖折 (山、世…) from 竖弯 (四、西、范). Dictionary entries that explicitly publish 竖折/竖弯 do not resolve that distinction. Such positions retain both labels.

Taiwan’s official [國字筆畫名稱表](https://language.moe.gov.tw/001/Upload/files/SITE_CONTENT/M0001/STD/fu.htm?open) is also preserved with both original chart images and verified byte hashes. It explicitly distinguishes 點、長頓點、捺 and uses 挑 for the rising stroke. These are official naming references, not animation-based guesses. A chart supplies a type inventory; it does not by itself assign a name to all 531 parent-character occurrences. Regional terminology must stay attached rather than being silently unified. Official animation availability is not used as evidence for a detailed stroke name.

- published-alternatives: 133 positions.

Source pages are local reference snapshots under [the input guide](../importer/data/stroke-names/web-review/README.md), not redistributed website content or a new open-license dataset. Runtime exports carry only stroke-name facts and individual attribution. Generate/check offline with `python scripts/review-stroke-name-web-evidence.py --write` / `--check`.
