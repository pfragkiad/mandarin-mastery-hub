# Source-only etymology variants: historical-status audit request

Purpose: decide, per exact form, whether a source-only variant form (such as 爲 for 为/為)
may be labelled **"Historical variant"** in the app's form selector. Today the data
records these forms only as Unicode (Unihan) variants; nothing recorded states their age.
Until a row is verified here, the app may only use the neutral label "Variant form".

## Scope

- 248 source-only variant forms (`index.sourceHeadwords` in
  [public/data/etymology/index.json](../public/data/etymology/index.json)); none has a
  catalogue record, strokes, reading or frequency rank.
- 260 links from catalogue records to those forms
  (256 Characters, 4 Components).
- Recorded link kinds: 252 × Unihan `kTraditionalVariant` (7 of them reached through another form, marked "via")
  and 8 × Unihan `kZVariant` (3 marked "via").
- Link evidence today: `importer/data/etymology/unihan/Unihan_Variants.txt` only.
- Introduced by commit `554fd3b9` solely to carry Howell/Shuowen notes.

## What to fill in

For every row, complete the last three columns:

| Column | Allowed values |
| --- | --- |
| Verdict | `historical` / `not-historical` / `unclear` |
| Evidence source | A named, citable reference for this exact form (e.g. Kangxi dictionary headword, Shuowen headword, official variant table, a named dictionary). Not "looks older". |
| Note | Optional: e.g. "orthodox pre-reform form", "Japanese kyūjitai only", "regional variant still in use". |

Rules:

1. Judge the exact code point in the "Variant" column against the exact record in
   "Record ID"; a verdict for 爲 → 为 does not transfer to 爲 → 為 unless stated on that row.
2. Never infer from shape, from the Unihan field name, or from the mere existence of a
   Howell/Shuowen headword. A Shuowen headword may be cited as evidence only when the
   printed headword is this exact form.
3. `kTraditionalVariant` means "traditional counterpart" in Unihan, not "older form";
   it is not evidence on its own.
4. Rows whose link is not `kTraditionalVariant` need the closest look.
5. When evidence is missing or conflicting, use `unclear`; the app then keeps "Variant form".
6. Do not change catalogue records, readings, meanings, IDS, geometry or the etymology
   handoff; return this file (or a JSON/CSV with the same columns) with the columns filled.

## Region / standard information (not held today)

The repository stores only `Unihan_Variants.txt` for these forms: variant links
(`kTraditionalVariant`, `kZVariant`, `kSemanticVariant` with dictionary tags such as
`<kHKGlyph`). It holds no regional-standard or Kangxi data. If region/standard labels are
wanted (e.g. Taiwan standard vs Kangxi form), the reviewer may add them in the Note column
from Unihan `kIRG_TSource` / `kIRG_HSource` / `kIRG_JSource` / `kIRG_KSource` /
`kIRG_GSource` (Unihan_IRGSources.txt) and `kKangXi` / `kIRGKangXi`
(Unihan_DictionaryIndices.txt), citing the exact field and value.

## How the app will use the result

- `historical` → non-selectable white tile labelled "Historical variant".
- `not-historical` / `unclear` / empty → neutral "Variant form" (pending the owner's decision
  on whether to show the tile at all).

## Rows

| # | Record ID | Record | Variant | Unihan link | Notes carried (entry IDs) | Verdict | Evidence source | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `Characters:值` | 值 U+503C | 値 U+5024 | kZVariant | howell:5024, shuowen:5154 |  |  |  |
| 2 | `Characters:伛` | 伛 U+4F1B | 傴 U+50B4 | kTraditionalVariant | howell:50b4, shuowen:5145 |  |  |  |
| 3 | `Characters:伪` | 伪 U+4F2A | 僞 U+50DE | kTraditionalVariant | howell:50de, shuowen:5111 |  |  |  |
| 4 | `Characters:偽` | 偽 U+507D | 僞 U+50DE | kTraditionalVariant via 伪 | howell:50de, shuowen:5111 |  |  |  |
| 5 | `Characters:偾` | 偾 U+507E | 僨 U+50E8 | kTraditionalVariant | howell:50e8, shuowen:5129 |  |  |  |
| 6 | `Characters:傧` | 傧 U+50A7 | 儐 U+5110 | kTraditionalVariant | howell:5110, shuowen:5008 |  |  |  |
| 7 | `Characters:俦` | 俦 U+4FE6 | 儔 U+5114 | kTraditionalVariant | howell:5114, shuowen:5098 |  |  |  |
| 8 | `Characters:刭` | 刭 U+522D | 剄 U+5244 | kTraditionalVariant | howell:5244, shuowen:2790 |  |  |  |
| 9 | `Characters:剀` | 剀 U+5240 | 剴 U+5274 | kTraditionalVariant | howell:5274, shuowen:2737 |  |  |  |
| 10 | `Characters:刿` | 刿 U+523F | 劌 U+528C | kTraditionalVariant | shuowen:2752 |  |  |  |
| 11 | `Characters:劢` | 劢 U+52A2 | 勱 U+52F1 | kTraditionalVariant | shuowen:9174 |  |  |  |
| 12 | `Characters:厣` | 厣 U+53A3 | 厴 U+53B4 | kTraditionalVariant | howell:53b4 |  |  |  |
| 13 | `Characters:哓` | 哓 U+54D3 | 嘵 U+5635 | kTraditionalVariant | howell:5635, shuowen:913 |  |  |  |
| 14 | `Characters:哜` | 哜 U+54DC | 嚌 U+568C | kTraditionalVariant | shuowen:805 |  |  |  |
| 15 | `Characters:嘤` | 嘤 U+5624 | 嚶 U+56B6 | kTraditionalVariant | howell:56b6, shuowen:951 |  |  |  |
| 16 | `Characters:嗫` | 嗫 U+55EB | 囁 U+56C1 | kTraditionalVariant | howell:56c1 |  |  |  |
| 17 | `Characters:埚` | 埚 U+57DA | 堝 U+581D | kTraditionalVariant | howell:581d |  |  |  |
| 18 | `Characters:垲` | 垲 U+57B2 | 塏 U+584F | kTraditionalVariant | howell:584f, shuowen:9070 |  |  |  |
| 19 | `Characters:埘` | 埘 U+57D8 | 塒 U+5852 | kTraditionalVariant | howell:5852, shuowen:9035 |  |  |  |
| 20 | `Characters:填` | 填 U+586B | 塡 U+5861 | kZVariant | howell:5861, shuowen:9024 |  |  |  |
| 21 | `Characters:圹` | 圹 U+5739 | 壙 U+58D9 | kTraditionalVariant | howell:58d9, shuowen:9069 |  |  |  |
| 22 | `Characters:垆` | 垆 U+5786 | 壚 U+58DA | kTraditionalVariant | howell:58da, shuowen:8987 |  |  |  |
| 23 | `Characters:姗` | 姗 U+59D7 | 姍 U+59CD | kTraditionalVariant | shuowen:8286 |  |  |  |
| 24 | `Characters:媪` | 媪 U+5AAA | 媼 U+5ABC | kTraditionalVariant | howell:5abc, shuowen:8101 |  |  |  |
| 25 | `Characters:妫` | 妫 U+59AB | 嬀 U+5B00 | kTraditionalVariant | shuowen:8076 |  |  |  |
| 26 | `Characters:嫱` | 嫱 U+5AF1 | 嬙 U+5B19 | kTraditionalVariant | howell:5b19, shuowen:8307 |  |  |  |
| 27 | `Characters:峤` | 峤 U+5CE4 | 嶠 U+5DA0 | kTraditionalVariant | howell:5da0, shuowen:5875 |  |  |  |
| 28 | `Characters:帻` | 帻 U+5E3B | 幘 U+5E58 | kTraditionalVariant | howell:5e58, shuowen:4844 |  |  |  |
| 29 | `Characters:恽` | 恽 U+607D | 惲 U+60F2 | kTraditionalVariant | shuowen:6693 |  |  |  |
| 30 | `Characters:悫` | 悫 U+60AB | 愨 U+6128 | kTraditionalVariant | howell:6128, shuowen:6681 |  |  |  |
| 31 | `Characters:愦` | 愦 U+6126 | 憒 U+6192 | kTraditionalVariant | howell:6192, shuowen:6836 |  |  |  |
| 32 | `Characters:怃` | 怃 U+6003 | 憮 U+61AE | kTraditionalVariant | howell:61ae, shuowen:6744 |  |  |  |
| 33 | `Characters:怿` | 怿 U+603F | 懌 U+61CC | kTraditionalVariant | howell:61cc, shuowen:6945 |  |  |  |
| 34 | `Characters:懔` | 懔 U+61D4 | 懍 U+61CD | kTraditionalVariant | howell:61cd |  |  |  |
| 35 | `Characters:戬` | 戬 U+622C | 戩 U+6229 | kTraditionalVariant | howell:6229, shuowen:8352 |  |  |  |
| 36 | `Characters:掼` | 掼 U+63BC | 摜 U+645C | kTraditionalVariant | shuowen:7886 |  |  |  |
| 37 | `Characters:挢` | 挢 U+6322 | 撟 U+649F | kTraditionalVariant | howell:649f, shuowen:7926 |  |  |  |
| 38 | `Characters:枧` | 枧 U+67A7 | 梘 U+6898 | kTraditionalVariant | howell:6898 |  |  |  |
| 39 | `Characters:枨` | 枨 U+67A8 | 棖 U+68D6 | kTraditionalVariant | howell:68d6, shuowen:3718 |  |  |  |
| 40 | `Characters:桠` | 桠 U+6860 | 椏 U+690F | kTraditionalVariant | howell:690f |  |  |  |
| 41 | `Characters:椠` | 椠 U+6920 | 槧 U+69E7 | kTraditionalVariant | howell:69e7, shuowen:3750 |  |  |  |
| 42 | `Characters:柽` | 柽 U+67FD | 檉 U+6A89 | kTraditionalVariant | shuowen:3496 |  |  |  |
| 43 | `Characters:樯` | 樯 U+6A2F | 檣 U+6AA3 | kTraditionalVariant | howell:6aa3 |  |  |  |
| 44 | `Characters:椟` | 椟 U+691F | 櫝 U+6ADD | kTraditionalVariant | howell:6add, shuowen:3664 |  |  |  |
| 45 | `Characters:栌` | 栌 U+680C | 櫨 U+6AE8 | kTraditionalVariant | howell:6ae8, shuowen:3616 |  |  |  |
| 46 | `Characters:榇` | 榇 U+6987 | 櫬 U+6AEC | kTraditionalVariant | shuowen:3811 |  |  |  |
| 47 | `Characters:栊` | 栊 U+680A | 櫳 U+6AF3 | kTraditionalVariant | howell:6af3, shuowen:3808 |  |  |  |
| 48 | `Characters:欤` | 欤 U+6B24 | 歟 U+6B5F | kTraditionalVariant | howell:6b5f, shuowen:5505 |  |  |  |
| 49 | `Characters:殁` | 殁 U+6B81 | 歿 U+6B7F | kTraditionalVariant | howell:6b7f |  |  |  |
| 50 | `Characters:毵` | 毵 U+6BF5 | 毿 U+6BFF | kTraditionalVariant | howell:6bff |  |  |  |
| 51 | `Characters:颍` | 颍 U+988D | 潁 U+6F41 | kTraditionalVariant | shuowen:7025 |  |  |  |
| 52 | `Characters:涠` | 涠 U+6DA0 | 潿 U+6F7F | kTraditionalVariant | shuowen:7169 |  |  |  |
| 53 | `Characters:泶` | 泶 U+6CF6 | 澩 U+6FA9 | kTraditionalVariant | shuowen:7232 |  |  |  |
| 54 | `Characters:浍` | 浍 U+6D4D | 澮 U+6FAE | kTraditionalVariant | shuowen:6986 |  |  |  |
| 55 | `Characters:泺` | 泺 U+6CFA | 濼 U+6FFC | kTraditionalVariant | shuowen:7034 |  |  |  |
| 56 | `Characters:潴` | 潴 U+6F74 | 瀦 U+7026 | kTraditionalVariant | howell:7026, shuowen:7427 |  |  |  |
| 57 | `Characters:潋` | 潋 U+6F4B | 瀲 U+7032 | kTraditionalVariant | howell:7032 |  |  |  |
| 58 | `Characters:灏` | 灏 U+704F | 灝 U+705D | kTraditionalVariant | howell:705d, shuowen:7360 |  |  |  |
| 59 | `Characters:炜` | 炜 U+709C | 煒 U+7152 | kTraditionalVariant | howell:7152, shuowen:6465 |  |  |  |
| 60 | `Characters:烨` | 烨 U+70E8 | 燁 U+71C1 | kTraditionalVariant | howell:71c1 |  |  |  |
| 61 | `Characters:为` | 为 U+4E3A | 爲 U+7232 | kTraditionalVariant | howell:7232, shuowen:1874 |  |  |  |
| 62 | `Characters:為` | 為 U+70BA | 爲 U+7232 | kTraditionalVariant via 为 | howell:7232, shuowen:1874 |  |  |  |
| 63 | `Components:为` | 为 U+4E3A | 爲 U+7232 | kTraditionalVariant | howell:7232, shuowen:1874 |  |  |  |
| 64 | `Components:為` | 為 U+70BA | 爲 U+7232 | kTraditionalVariant via 为 | howell:7232, shuowen:1874 |  |  |  |
| 65 | `Characters:荦` | 荦 U+8366 | 犖 U+7296 | kTraditionalVariant | shuowen:741 |  |  |  |
| 66 | `Characters:狯` | 狯 U+72EF | 獪 U+736A | kTraditionalVariant | howell:736a, shuowen:6274 |  |  |  |
| 67 | `Characters:猃` | 猃 U+7303 | 獫 U+736B | kTraditionalVariant | shuowen:6278 |  |  |  |
| 68 | `Characters:狞` | 狞 U+72DE | 獰 U+7370 | kTraditionalVariant | howell:7370 |  |  |  |
| 69 | `Characters:獭` | 獭 U+736D | 獺 U+737A | kTraditionalVariant | howell:737a, shuowen:6349 |  |  |  |
| 70 | `Characters:珐` | 珐 U+73D0 | 琺 U+743A | kTraditionalVariant | howell:743a |  |  |  |
| 71 | `Characters:珲` | 珲 U+73F2 | 琿 U+743F | kTraditionalVariant | howell:743f |  |  |  |
| 72 | `Characters:瓒` | 瓒 U+74D2 | 瓚 U+74DA | kTraditionalVariant | howell:74da, shuowen:99 |  |  |  |
| 73 | `Characters:疡` | 疡 U+75A1 | 瘍 U+760D | kTraditionalVariant | howell:760d, shuowen:4696 |  |  |  |
| 74 | `Characters:瘗` | 瘗 U+7617 | 瘞 U+761E | kTraditionalVariant | shuowen:9092 |  |  |  |
| 75 | `Characters:瘘` | 瘘 U+7618 | 瘻 U+763B | kTraditionalVariant | howell:763b, shuowen:4704 |  |  |  |
| 76 | `Characters:疖` | 疖 U+7596 | 癤 U+7664 | kTraditionalVariant | howell:7664 |  |  |  |
| 77 | `Characters:瘿` | 瘿 U+763F | 癭 U+766D | kTraditionalVariant | howell:766d, shuowen:4703 |  |  |  |
| 78 | `Characters:皲` | 皲 U+76B2 | 皸 U+76B8 | kTraditionalVariant | howell:76b8, shuowen:1983 |  |  |  |
| 79 | `Characters:砗` | 砗 U+7817 | 硨 U+7868 | kTraditionalVariant | howell:7868 |  |  |  |
| 80 | `Characters:砀` | 砀 U+7800 | 碭 U+78AD | kTraditionalVariant | shuowen:5982 |  |  |  |
| 81 | `Characters:硙` | 硙 U+7859 | 磑 U+78D1 | kTraditionalVariant | howell:78d1, shuowen:6019 |  |  |  |
| 82 | `Characters:碛` | 碛 U+789B | 磧 U+78E7 | kTraditionalVariant | howell:78e7, shuowen:5991 |  |  |  |
| 83 | `Characters:硗` | 硗 U+7857 | 磽 U+78FD | kTraditionalVariant | howell:78fd, shuowen:6007 |  |  |  |
| 84 | `Characters:砺` | 砺 U+783A | 礪 U+792A | kTraditionalVariant | howell:792a, shuowen:6029 |  |  |  |
| 85 | `Characters:砾` | 砾 U+783E | 礫 U+792B | kTraditionalVariant | howell:792b, shuowen:5989 |  |  |  |
| 86 | `Characters:砻` | 砻 U+783B | 礱 U+7931 | kTraditionalVariant | howell:7931, shuowen:6016 |  |  |  |
| 87 | `Characters:窭` | 窭 U+7AAD | 窶 U+7AB6 | kTraditionalVariant | howell:7ab6 |  |  |  |
| 88 | `Characters:笕` | 笕 U+7B15 | 筧 U+7B67 | kTraditionalVariant | howell:7b67 |  |  |  |
| 89 | `Characters:箦` | 箦 U+7BA6 | 簀 U+7C00 | kTraditionalVariant | howell:7c00, shuowen:2897 |  |  |  |
| 90 | `Characters:篓` | 篓 U+7BD3 | 簍 U+7C0D | kTraditionalVariant | howell:7c0d, shuowen:2917 |  |  |  |
| 91 | `Characters:糁` | 糁 U+7CC1 | 糝 U+7CDD | kTraditionalVariant | howell:7cdd |  |  |  |
| 92 | `Characters:籴` | 籴 U+7C74 | 糴 U+7CF4 | kTraditionalVariant | howell:7cf4, shuowen:3267 |  |  |  |
| 93 | `Characters:粜` | 粜 U+7C9C | 糶 U+7CF6 | kTraditionalVariant | howell:7cf6, shuowen:3850 |  |  |  |
| 94 | `Characters:纴` | 纴 U+7EB4 | 紝 U+7D1D | kTraditionalVariant | howell:7d1d, shuowen:8491 |  |  |  |
| 95 | `Characters:绂` | 绂 U+7EC2 | 紱 U+7D31 | kTraditionalVariant | howell:7d31 |  |  |  |
| 96 | `Characters:绁` | 绁 U+7EC1 | 紲 U+7D32 | kTraditionalVariant | howell:7d32, shuowen:8674 |  |  |  |
| 97 | `Characters:绐` | 绐 U+7ED0 | 紿 U+7D3F | kTraditionalVariant | howell:7d3f, shuowen:8501 |  |  |  |
| 98 | `Characters:绔` | 绔 U+7ED4 | 絝 U+7D5D | kTraditionalVariant | shuowen:8618 |  |  |  |
| 99 | `Characters:绡` | 绡 U+7EE1 | 綃 U+7D83 | kTraditionalVariant | howell:7d83, shuowen:8480 |  |  |  |
| 100 | `Characters:绠` | 绠 U+7EE0 | 綆 U+7D86 | kTraditionalVariant | howell:7d86, shuowen:8678 |  |  |  |
| 101 | `Characters:绨` | 绨 U+7EE8 | 綈 U+7D88 | kTraditionalVariant | howell:7d88, shuowen:8555 |  |  |  |
| 102 | `Characters:绾` | 绾 U+7EFE | 綰 U+7DB0 | kTraditionalVariant | howell:7db0, shuowen:8576 |  |  |  |
| 103 | `Characters:绫` | 绫 U+7EEB | 綾 U+7DBE | kTraditionalVariant | howell:7dbe, shuowen:8561 |  |  |  |
| 104 | `Characters:缁` | 缁 U+7F01 | 緇 U+7DC7 | kTraditionalVariant | howell:7dc7, shuowen:8587 |  |  |  |
| 105 | `Characters:缃` | 缃 U+7F03 | 緗 U+7DD7 | kTraditionalVariant | howell:7dd7, shuowen:8723 |  |  |  |
| 106 | `Characters:缗` | 缗 U+7F17 | 緡 U+7DE1 | kTraditionalVariant | howell:7de1 |  |  |  |
| 107 | `Characters:缌` | 缌 U+7F0C | 緦 U+7DE6 | kTraditionalVariant | howell:7de6, shuowen:8702 |  |  |  |
| 108 | `Characters:缏` | 缏 U+7F0F | 緶 U+7DF6 | kTraditionalVariant | shuowen:8707 |  |  |  |
| 109 | `Characters:缇` | 缇 U+7F07 | 緹 U+7DF9 | kTraditionalVariant | howell:7df9, shuowen:8579 |  |  |  |
| 110 | `Characters:缒` | 缒 U+7F12 | 縋 U+7E0B | kTraditionalVariant | howell:7e0b, shuowen:8655 |  |  |  |
| 111 | `Characters:缣` | 缣 U+7F23 | 縑 U+7E11 | kTraditionalVariant | shuowen:8554 |  |  |  |
| 112 | `Characters:缧` | 缧 U+7F27 | 縲 U+7E32 | kTraditionalVariant | howell:7e32 |  |  |  |
| 113 | `Characters:絷` | 絷 U+7D77 | 縶 U+7E36 | kTraditionalVariant | howell:7e36 |  |  |  |
| 114 | `Characters:缫` | 缫 U+7F2B | 繅 U+7E45 | kTraditionalVariant | howell:7e45, shuowen:8475 |  |  |  |
| 115 | `Characters:缋` | 缋 U+7F0B | 繢 U+7E62 | kTraditionalVariant | howell:7e62, shuowen:8496 |  |  |  |
| 116 | `Characters:纩` | 纩 U+7EA9 | 纊 U+7E8A | kTraditionalVariant | howell:7e8a, shuowen:8685 |  |  |  |
| 117 | `Characters:缵` | 缵 U+7F35 | 纘 U+7E98 | kTraditionalVariant | howell:7e98, shuowen:8507 |  |  |  |
| 118 | `Characters:聍` | 聍 U+804D | 聹 U+8079 | kTraditionalVariant | howell:8079 |  |  |  |
| 119 | `Characters:膑` | 膑 U+8191 | 臏 U+81CF | kTraditionalVariant | howell:81cf |  |  |  |
| 120 | `Characters:舣` | 舣 U+8223 | 艤 U+8264 | kTraditionalVariant | howell:8264 |  |  |  |
| 121 | `Characters:舻` | 舻 U+823B | 艫 U+826B | kTraditionalVariant | howell:826b, shuowen:5417 |  |  |  |
| 122 | `Characters:苌` | 苌 U+82CC | 萇 U+8407 | kTraditionalVariant | shuowen:307 |  |  |  |
| 123 | `Characters:荪` | 荪 U+836A | 蓀 U+84C0 | kTraditionalVariant | shuowen:690 |  |  |  |
| 124 | `Characters:蒌` | 蒌 U+848C | 蔞 U+851E | kTraditionalVariant | shuowen:377 |  |  |  |
| 125 | `Characters:茑` | 茑 U+8311 | 蔦 U+8526 | kTraditionalVariant | howell:8526, shuowen:393 |  |  |  |
| 126 | `Characters:荨` | 荨 U+8368 | 蕁 U+8541 | kTraditionalVariant | howell:8541, shuowen:342 |  |  |  |
| 127 | `Characters:蒇` | 蒇 U+8487 | 蕆 U+8546 | kTraditionalVariant | shuowen:696 |  |  |  |
| 128 | `Characters:莶` | 莶 U+83B6 | 薟 U+859F | kTraditionalVariant | shuowen:406 |  |  |  |
| 129 | `Characters:荩` | 荩 U+8369 | 藎 U+85CE | kTraditionalVariant | shuowen:304 |  |  |  |
| 130 | `Characters:虬` | 虬 U+866C | 虯 U+866F | kTraditionalVariant | howell:866f, shuowen:8853 |  |  |  |
| 131 | `Characters:蚬` | 蚬 U+86AC | 蜆 U+8706 | kTraditionalVariant | howell:8706, shuowen:8806 |  |  |  |
| 132 | `Characters:觏` | 觏 U+89CF | 覯 U+89AF | kTraditionalVariant | howell:89af, shuowen:5468 |  |  |  |
| 133 | `Characters:觌` | 觌 U+89CC | 覿 U+89BF | kTraditionalVariant | howell:89bf, shuowen:5493 |  |  |  |
| 134 | `Characters:觯` | 觯 U+89EF | 觶 U+89F6 | kTraditionalVariant | howell:89f6, shuowen:2842 |  |  |  |
| 135 | `Characters:讦` | 讦 U+8BA6 | 訐 U+8A10 | kTraditionalVariant | shuowen:1679 |  |  |  |
| 136 | `Characters:诂` | 诂 U+8BC2 | 詁 U+8A41 | kTraditionalVariant | howell:8a41, shuowen:1529 |  |  |  |
| 137 | `Characters:讵` | 讵 U+8BB5 | 詎 U+8A4E | kTraditionalVariant | howell:8a4e, shuowen:1722 |  |  |  |
| 138 | `Characters:诎` | 诎 U+8BCE | 詘 U+8A58 | kTraditionalVariant | howell:8a58, shuowen:1694 |  |  |  |
| 139 | `Characters:诜` | 诜 U+8BDC | 詵 U+8A75 | kTraditionalVariant | howell:8a75, shuowen:1477 |  |  |  |
| 140 | `Characters:诔` | 诔 U+8BD4 | 誄 U+8A84 | kTraditionalVariant | howell:8a84, shuowen:1710 |  |  |  |
| 141 | `Characters:诰` | 诰 U+8BF0 | 誥 U+8AA5 | kTraditionalVariant | howell:8aa5, shuowen:1525 |  |  |  |
| 142 | `Characters:谇` | 谇 U+8C07 | 誶 U+8AB6 | kTraditionalVariant | howell:8ab6, shuowen:1689 |  |  |  |
| 143 | `Characters:诤` | 诤 U+8BE4 | 諍 U+8ACD | kTraditionalVariant | howell:8acd, shuowen:1570 |  |  |  |
| 144 | `Characters:诹` | 诹 U+8BF9 | 諏 U+8ACF | kTraditionalVariant | howell:8acf, shuowen:1506 |  |  |  |
| 145 | `Characters:谂` | 谂 U+8C02 | 諗 U+8AD7 | kTraditionalVariant | shuowen:1535 |  |  |  |
| 146 | `Characters:谝` | 谝 U+8C1D | 諞 U+8ADE | kTraditionalVariant | howell:8ade, shuowen:1631 |  |  |  |
| 147 | `Characters:谖` | 谖 U+8C16 | 諼 U+8AFC | kTraditionalVariant | howell:8afc, shuowen:1589 |  |  |  |
| 148 | `Characters:谡` | 谡 U+8C21 | 謖 U+8B16 | kTraditionalVariant | howell:8b16 |  |  |  |
| 149 | `Characters:雠` | 雠 U+96E0 | 讎 U+8B8E | kTraditionalVariant | howell:8b8e, shuowen:1483 |  |  |  |
| 150 | `Characters:谠` | 谠 U+8C20 | 讜 U+8B9C | kTraditionalVariant | howell:8b9c, shuowen:1720 |  |  |  |
| 151 | `Characters:贳` | 贳 U+8D33 | 貰 U+8CB0 | kTraditionalVariant | howell:8cb0, shuowen:3952 |  |  |  |
| 152 | `Characters:贶` | 贶 U+8D36 | 貺 U+8CBA | kTraditionalVariant | shuowen:3977 |  |  |  |
| 153 | `Characters:赇` | 赇 U+8D47 | 賕 U+8CD5 | kTraditionalVariant | howell:8cd5, shuowen:3969 |  |  |  |
| 154 | `Characters:赓` | 赓 U+8D53 | 賡 U+8CE1 | kTraditionalVariant | howell:8ce1 |  |  |  |
| 155 | `Characters:赙` | 赙 U+8D59 | 賻 U+8CFB | kTraditionalVariant | howell:8cfb, shuowen:3984 |  |  |  |
| 156 | `Characters:贗` | 贗 U+8D17 | 贋 U+8D0B | kTraditionalVariant via 赝 | howell:8d0b |  |  |  |
| 157 | `Characters:赝` | 赝 U+8D5D | 贋 U+8D0B | kTraditionalVariant | howell:8d0b |  |  |  |
| 158 | `Characters:赆` | 赆 U+8D46 | 贐 U+8D10 | kTraditionalVariant | howell:8d10 |  |  |  |
| 159 | `Characters:跸` | 跸 U+8DF8 | 蹕 U+8E55 | kTraditionalVariant | howell:8e55 |  |  |  |
| 160 | `Characters:轵` | 轵 U+8F75 | 軹 U+8EF9 | kTraditionalVariant | howell:8ef9, shuowen:9504 |  |  |  |
| 161 | `Characters:轺` | 轺 U+8F7A | 軺 U+8EFA | kTraditionalVariant | howell:8efa, shuowen:9471 |  |  |  |
| 162 | `Characters:辂` | 辂 U+8F82 | 輅 U+8F05 | kTraditionalVariant | howell:8f05, shuowen:9483 |  |  |  |
| 163 | `Characters:辁` | 辁 U+8F81 | 輇 U+8F07 | kTraditionalVariant | shuowen:9548 |  |  |  |
| 164 | `Characters:辎` | 辎 U+8F8E | 輜 U+8F1C | kTraditionalVariant | howell:8f1c, shuowen:9467 |  |  |  |
| 165 | `Characters:辏` | 辏 U+8F8F | 輳 U+8F33 | kTraditionalVariant | howell:8f33 |  |  |  |
| 166 | `Characters:辚` | 辚 U+8F9A | 轔 U+8F54 | kTraditionalVariant | howell:8f54, shuowen:9565 |  |  |  |
| 167 | `Characters:轹` | 轹 U+8F79 | 轢 U+8F62 | kTraditionalVariant | howell:8f62, shuowen:9533 |  |  |  |
| 168 | `Characters:逦` | 逦 U+9026 | 邐 U+9090 | kTraditionalVariant | howell:9090, shuowen:1145 |  |  |  |
| 169 | `Characters:邬` | 邬 U+90AC | 鄔 U+9114 | kTraditionalVariant | shuowen:4044 |  |  |  |
| 170 | `Characters:乡` | 乡 U+4E61 | 鄕 U+9115 | kZVariant via 鄉 | howell:9115 |  |  |  |
| 171 | `Characters:鄉` | 鄉 U+9109 | 鄕 U+9115 | kZVariant | howell:9115 |  |  |  |
| 172 | `Components:乡` | 乡 U+4E61 | 鄕 U+9115 | kZVariant via 鄉 | howell:9115 |  |  |  |
| 173 | `Components:鄉` | 鄉 U+9109 | 鄕 U+9115 | kZVariant | howell:9115 |  |  |  |
| 174 | `Characters:郐` | 郐 U+90D0 | 鄶 U+9136 | kTraditionalVariant | shuowen:4108 |  |  |  |
| 175 | `Characters:郦` | 郦 U+90E6 | 酈 U+9148 | kTraditionalVariant | shuowen:4164 |  |  |  |
| 176 | `Characters:酾` | 酾 U+917E | 釃 U+91C3 | kTraditionalVariant | howell:91c3, shuowen:9765 |  |  |  |
| 177 | `Characters:钫` | 钫 U+94AB | 鈁 U+9201 | kTraditionalVariant | shuowen:9341 |  |  |  |
| 178 | `Characters:钤` | 钤 U+94A4 | 鈐 U+9210 | kTraditionalVariant | shuowen:9302 |  |  |  |
| 179 | `Characters:钣` | 钣 U+94A3 | 鈑 U+9211 | kTraditionalVariant | howell:9211 |  |  |  |
| 180 | `Characters:铍` | 铍 U+94CD | 鈹 U+9239 | kTraditionalVariant | shuowen:9287 |  |  |  |
| 181 | `Characters:铊` | 铊 U+94CA | 鉈 U+9248 | kTraditionalVariant | howell:9248, shuowen:9356 |  |  |  |
| 182 | `Characters:缽` | 缽 U+7F3D | 鉢 U+9262 | kTraditionalVariant via 钵 | howell:9262 |  |  |  |
| 183 | `Characters:钵` | 钵 U+94B5 | 鉢 U+9262 | kTraditionalVariant | howell:9262 |  |  |  |
| 184 | `Characters:钲` | 钲 U+94B2 | 鉦 U+9266 | kTraditionalVariant | shuowen:9335 |  |  |  |
| 185 | `Characters:锑` | 锑 U+9511 | 銻 U+92BB | kTraditionalVariant | shuowen:9402 |  |  |  |
| 186 | `Characters:铗` | 铗 U+94D7 | 鋏 U+92CF | kTraditionalVariant | howell:92cf, shuowen:9239 |  |  |  |
| 187 | `Characters:锊` | 锊 U+950A | 鋝 U+92DD | kTraditionalVariant | shuowen:9327 |  |  |  |
| 188 | `Characters:锓` | 锓 U+9513 | 鋟 U+92DF | kTraditionalVariant | howell:92df |  |  |  |
| 189 | `Characters:锖` | 锖 U+9516 | 錆 U+9306 | kTraditionalVariant | howell:9306 |  |  |  |
| 190 | `Characters:锬` | 锬 U+952C | 錟 U+931F | kTraditionalVariant | shuowen:9358 |  |  |  |
| 191 | `Characters:锴` | 锴 U+9534 | 鍇 U+9347 | kTraditionalVariant | shuowen:9223 |  |  |  |
| 192 | `Characters:镀` | 镀 U+9540 | 鍍 U+934D | kTraditionalVariant | howell:934d |  |  |  |
| 193 | `Characters:锷` | 锷 U+9537 | 鍔 U+9354 | kTraditionalVariant | howell:9354 |  |  |  |
| 194 | `Characters:锸` | 锸 U+9538 | 鍤 U+9364 | kTraditionalVariant | howell:9364, shuowen:9284 |  |  |  |
| 195 | `Characters:锾` | 锾 U+953E | 鍰 U+9370 | kTraditionalVariant | howell:9370, shuowen:9328 |  |  |  |
| 196 | `Characters:鎮` | 鎮 U+93AE | 鎭 U+93AD | kZVariant | howell:93ad, shuowen:9312 |  |  |  |
| 197 | `Characters:镇` | 镇 U+9547 | 鎭 U+93AD | kZVariant via 鎮 | howell:93ad, shuowen:9312 |  |  |  |
| 198 | `Characters:镒` | 镒 U+9552 | 鎰 U+93B0 | kTraditionalVariant | howell:93b0 |  |  |  |
| 199 | `Characters:镞` | 镞 U+955E | 鏃 U+93C3 | kTraditionalVariant | howell:93c3, shuowen:9395 |  |  |  |
| 200 | `Characters:镟` | 镟 U+955F | 鏇 U+93C7 | kTraditionalVariant | shuowen:9277 |  |  |  |
| 201 | `Characters:镆` | 镆 U+9546 | 鏌 U+93CC | kTraditionalVariant | howell:93cc, shuowen:9350 |  |  |  |
| 202 | `Characters:镝` | 镝 U+955D | 鏑 U+93D1 | kTraditionalVariant | howell:93d1, shuowen:9364 |  |  |  |
| 203 | `Characters:铿` | 铿 U+94FF | 鏗 U+93D7 | kTraditionalVariant | howell:93d7 |  |  |  |
| 204 | `Characters:锵` | 锵 U+9535 | 鏘 U+93D8 | kTraditionalVariant | howell:93d8 |  |  |  |
| 205 | `Characters:镗` | 镗 U+9557 | 鏜 U+93DC | kTraditionalVariant | howell:93dc, shuowen:9347 |  |  |  |
| 206 | `Characters:镘` | 镘 U+9558 | 鏝 U+93DD | kTraditionalVariant | howell:93dd, shuowen:9322 |  |  |  |
| 207 | `Characters:镛` | 镛 U+955B | 鏞 U+93DE | kTraditionalVariant | shuowen:9339 |  |  |  |
| 208 | `Characters:镂` | 镂 U+9542 | 鏤 U+93E4 | kTraditionalVariant | howell:93e4, shuowen:9225 |  |  |  |
| 209 | `Characters:錾` | 錾 U+933E | 鏨 U+93E8 | kTraditionalVariant | howell:93e8, shuowen:9293 |  |  |  |
| 210 | `Characters:铙` | 铙 U+94D9 | 鐃 U+9403 | kTraditionalVariant | howell:9403, shuowen:9336 |  |  |  |
| 211 | `Characters:镦` | 镦 U+9566 | 鐓 U+9413 | kTraditionalVariant | howell:9413 |  |  |  |
| 212 | `Characters:镡` | 镡 U+9561 | 鐔 U+9414 | kTraditionalVariant | howell:9414, shuowen:9349 |  |  |  |
| 213 | `Characters:镫` | 镫 U+956B | 鐙 U+9419 | kTraditionalVariant | howell:9419, shuowen:9272 |  |  |  |
| 214 | `Characters:锏` | 锏 U+950F | 鐧 U+9427 | kTraditionalVariant | shuowen:9369 |  |  |  |
| 215 | `Characters:镌` | 镌 U+954C | 鐫 U+942B | kTraditionalVariant | howell:942b, shuowen:9294 |  |  |  |
| 216 | `Characters:铎` | 铎 U+94CE | 鐸 U+9438 | kTraditionalVariant | howell:9438, shuowen:9337 |  |  |  |
| 217 | `Characters:闶` | 闶 U+95F6 | 閌 U+958C | kTraditionalVariant | shuowen:7751 |  |  |  |
| 218 | `Characters:阍` | 阍 U+960D | 閽 U+95BD | kTraditionalVariant | howell:95bd, shuowen:7738 |  |  |  |
| 219 | `Characters:阕` | 阕 U+9615 | 闋 U+95CB | kTraditionalVariant | howell:95cb, shuowen:7744 |  |  |  |
| 220 | `Characters:阇` | 阇 U+9607 | 闍 U+95CD | kTraditionalVariant | howell:95cd, shuowen:7705 |  |  |  |
| 221 | `Characters:阗` | 阗 U+9617 | 闐 U+95D0 | kTraditionalVariant | shuowen:7735 |  |  |  |
| 222 | `Characters:闼` | 闼 U+95FC | 闥 U+95E5 | kTraditionalVariant | howell:95e5, shuowen:7750 |  |  |  |
| 223 | `Characters:霭` | 霭 U+972D | 靄 U+9744 | kTraditionalVariant | howell:9744, shuowen:7537 |  |  |  |
| 224 | `Characters:靥` | 靥 U+9765 | 靨 U+9768 | kTraditionalVariant | howell:9768, shuowen:5671 |  |  |  |
| 225 | `Characters:鞯` | 鞯 U+97AF | 韉 U+97C9 | kTraditionalVariant | shuowen:1843 |  |  |  |
| 226 | `Characters:韫` | 韫 U+97EB | 韞 U+97DE | kTraditionalVariant | howell:97de |  |  |  |
| 227 | `Characters:頹` | 頹 U+9839 | 頽 U+983D | kTraditionalVariant via 颓 | howell:983d |  |  |  |
| 228 | `Characters:颓` | 颓 U+9893 | 頽 U+983D | kTraditionalVariant | howell:983d |  |  |  |
| 229 | `Characters:糇` | 糇 U+7CC7 | 餱 U+9931 | kTraditionalVariant | howell:9931 |  |  |  |
| 230 | `Characters:驵` | 驵 U+9A75 | 駔 U+99D4 | kTraditionalVariant | shuowen:6202 |  |  |  |
| 231 | `Characters:骀` | 骀 U+9A80 | 駘 U+99D8 | kTraditionalVariant | howell:99d8, shuowen:6201 |  |  |  |
| 232 | `Characters:骐` | 骐 U+9A90 | 騏 U+9A0F | kTraditionalVariant | howell:9a0f, shuowen:6112 |  |  |  |
| 233 | `Characters:骜` | 骜 U+9A9C | 驁 U+9A41 | kTraditionalVariant | howell:9a41, shuowen:6137 |  |  |  |
| 234 | `Characters:骖` | 骖 U+9A96 | 驂 U+9A42 | kTraditionalVariant | howell:9a42, shuowen:6160 |  |  |  |
| 235 | `Characters:骠` | 骠 U+9AA0 | 驃 U+9A43 | kTraditionalVariant | howell:9a43, shuowen:6125 |  |  |  |
| 236 | `Characters:骢` | 骢 U+9AA2 | 驄 U+9A44 | kTraditionalVariant | howell:9a44, shuowen:6121 |  |  |  |
| 237 | `Characters:骁` | 骁 U+9A81 | 驍 U+9A4D | kTraditionalVariant | howell:9a4d, shuowen:6140 |  |  |  |
| 238 | `Characters:髅` | 髅 U+9AC5 | 髏 U+9ACF | kTraditionalVariant | howell:9acf, shuowen:2561 |  |  |  |
| 239 | `Characters:鲂` | 鲂 U+9C82 | 魴 U+9B74 | kTraditionalVariant | shuowen:7566 |  |  |  |
| 240 | `Characters:鲅` | 鲅 U+9C85 | 鮁 U+9B81 | kTraditionalVariant | shuowen:7637 |  |  |  |
| 241 | `Characters:鲇` | 鲇 U+9C87 | 鮎 U+9B8E | kTraditionalVariant | howell:9b8e, shuowen:7589 |  |  |  |
| 242 | `Characters:鲐` | 鲐 U+9C90 | 鮐 U+9B90 | kTraditionalVariant | howell:9b90, shuowen:7612 |  |  |  |
| 243 | `Characters:鲋` | 鲋 U+9C8B | 鮒 U+9B92 | kTraditionalVariant | howell:9b92, shuowen:7571 |  |  |  |
| 244 | `Characters:鲒` | 鲒 U+9C92 | 鮚 U+9B9A | kTraditionalVariant | shuowen:7631 |  |  |  |
| 245 | `Characters:鲕` | 鲕 U+9C95 | 鮞 U+9B9E | kTraditionalVariant | howell:9b9e, shuowen:7542 |  |  |  |
| 246 | `Characters:鲧` | 鲧 U+9CA7 | 鯀 U+9BC0 | kTraditionalVariant | howell:9bc0, shuowen:7554 |  |  |  |
| 247 | `Characters:鲠` | 鲠 U+9CA0 | 鯁 U+9BC1 | kTraditionalVariant | howell:9bc1, shuowen:7617 |  |  |  |
| 248 | `Characters:鳇` | 鳇 U+9CC7 | 鰉 U+9C09 | kTraditionalVariant | howell:9c09 |  |  |  |
| 249 | `Characters:鳅` | 鳅 U+9CC5 | 鰍 U+9C0D | kTraditionalVariant | howell:9c0d |  |  |  |
| 250 | `Characters:鱷` | 鱷 U+9C77 | 鰐 U+9C10 | kTraditionalVariant via 鳄 | howell:9c10 |  |  |  |
| 251 | `Characters:鳄` | 鳄 U+9CC4 | 鰐 U+9C10 | kTraditionalVariant | howell:9c10 |  |  |  |
| 252 | `Characters:鳆` | 鳆 U+9CC6 | 鰒 U+9C12 | kTraditionalVariant | howell:9c12, shuowen:7614 |  |  |  |
| 253 | `Characters:鳎` | 鳎 U+9CCE | 鰨 U+9C28 | kTraditionalVariant | howell:9c28, shuowen:7545 |  |  |  |
| 254 | `Characters:鳐` | 鳐 U+9CD0 | 鰩 U+9C29 | kTraditionalVariant | shuowen:7645 |  |  |  |
| 255 | `Characters:鸲` | 鸲 U+9E32 | 鴝 U+9D1D | kTraditionalVariant | shuowen:2454 |  |  |  |
| 256 | `Characters:鹇` | 鹇 U+9E47 | 鷳 U+9DF3 | kTraditionalVariant | shuowen:2444 |  |  |  |
| 257 | `Characters:黉` | 黉 U+9EC9 | 黌 U+9ECC | kTraditionalVariant | howell:9ecc |  |  |  |
| 258 | `Characters:黪` | 黪 U+9EEA | 黲 U+9EF2 | kTraditionalVariant | shuowen:6517 |  |  |  |
| 259 | `Characters:龀` | 龀 U+9F80 | 齔 U+9F54 | kTraditionalVariant | shuowen:1279 |  |  |  |
| 260 | `Characters:龆` | 龆 U+9F86 | 齠 U+9F60 | kTraditionalVariant | howell:9f60 |  |  |  |
