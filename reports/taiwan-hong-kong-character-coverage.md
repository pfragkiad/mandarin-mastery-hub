# Taiwan / Hong Kong character coverage audit

**Regional coverage is incomplete.** Checking all 2,006 existing script pairs does not cover regional forms outside those groups.

Generator: [`audit-regional-character-coverage.py`](../scripts/audit-regional-character-coverage.py). Exact source lines, ordered candidates, existing notes and checksums: [JSON report](taiwan-hong-kong-character-coverage.json).

The pinned tables contain **66 differing keys**: **58** with a different first target and **8** with the same first target but different alternatives. **12** have multiple candidates on at least one side; they must not automatically become one-to-one pairs.

**60** differences touch an exact row in `characters.json`. **18** of those have no associated pair in the current group dataset. Across all 66 keys, 42 have an associated group and 24 do not. An associated group is only a way to locate existing notes; it does not establish that the difference is explained.

**23 exact forms** in this inventory are absent from Characters: 叄、嫺、挩、捝、搵、敓、敚、枴、梲、棁、涗、涚、溼、糭、蒀、蒕、蔘、輼、醖、鋭、閲、鰛、鰮. Their [lexical-source availability](regional-character-import-sources.md) is separate from regional relationship coverage.

## Confirmed presentation gaps

- **Unpaired regional forms:** 峰/峯, 群/羣, 檐/簷, 污/汙 and 泄/洩 have catalogue records but no association group connecting these forms.
- **Related notes lack the regional explanation:** 里/裏/裡 notes discuss inside vs distance, but do not name Taiwan 裡 and Hong Kong 裏. The 啓/啟 and 鉤/鈎 notes likewise do not identify their distinct regional table outputs.
- **Partial regional explanations:** 卫/衛 mentions Hong Kong 衞 without explicitly naming the Taiwan output. 嫺/嫻 and 溼/濕 are described as alternatives without identifying which regional table supplies each output.
- **Hidden evidence is not displayed coverage:** 台/檯 and 台/臺 retain regional caveats in `lexicalEvidence.additionalRegionalCaveat`, which `AssociationNoteRow` does not render.
- **Context and alternatives:** 着/著, 臺/台, 蔘/參 and 麪/麵 need sense/context qualifications. 只, 妝, 棱, 糉, 線, 纔, 覈 and 麼 have equal first targets but different alternative lists. These are not unconditional interchangeable pairs.

## Scope and limits

- An absent row means the input stays unchanged at this dictionary stage only; it is not evidence of an official regional standard.
- First target means first recorded candidate, not an independently verified regional preference.
- This does not execute full OpenCC configurations, phrase dictionaries, vocabulary substitutions or reverse conversion.
- Catalogue matches are exact raw section rows, not selectable-library counts or script/reading/meaning equivalence.
- Associated pairs are discovery links through any shared exact glyph, not a finding that the current notes fully or accurately explain the regional difference.
- No character, relationship, pronunciation, meaning or geometry is imported or changed by this audit.

Source-table SHA-256 values bind exact upstream bytes. Repository JSON/TypeScript fingerprints normalize CRLF to LF only, so Windows and Unix checkouts agree. No glyph, Unicode normalization, whitespace, source-row or target-order normalization is applied.

Do not add these forms to `verified1to1` or merge their lexical data on the strength of this inventory. Preserve the existing reviewed notes and source bindings; regional annotations need a separate exact-form presentation layer or individually reviewed additions.

## Complete character-table inventory

Targets retain source order. A singleton input with no row is unchanged at that table stage. “Existing pairs” locates related app notes; “none” identifies absence from the group dataset, not absence from every app surface.

| Input | Taiwan targets | Hong Kong targets | Difference | Exact character rows | Existing pairs |
| --- | --- | --- | --- | --- | --- |
| 兌 | 兌 | 兑 | first target | 兌, 兑 | 兑/兌 |
| 叄 | 叄 | 叁 | first target | 叁 | none |
| 只 | 只 | 只, 衹 | alternatives only | 只, 衹 | 只/衹, 只/隻 |
| 啓 | 啟 | 啓, 啟 | first target | 啓, 啟 | 启/啓, 启/啟 |
| 囪 | 囪 | 囱 | first target | 囪, 囱 | 囱/囪 |
| 妝 | 妝 | 妝, 粧 | alternatives only | 妝, 粧 | 妆/妝 |
| 媼 | 媼 | 媪 | first target | 媪, 媼 | none |
| 嫺 | 嫻 | 嫺 | first target | 嫻 | 娴/嫻 |
| 峯 | 峰 | 峯 | first target | 峯, 峰 | none |
| 幺 | 么 | 幺 | first target | 么, 幺 | 么/麼, 么/麽 |
| 悅 | 悅 | 悦 | first target | 悅, 悦 | 悦/悅 |
| 慍 | 慍 | 愠 | first target | 愠, 慍 | 愠/慍 |
| 戶 | 戶 | 户 | first target | 戶, 户 | 户/戶 |
| 挩 | 挩 | 捝 | first target | none | none |
| 搵 | 搵 | 揾 | first target | 揾 | none |
| 敓 | 敓 | 敚 | first target | none | none |
| 敘 | 敘 | 敍, 敘 | first target | 敍, 敘 | 叙/敘 |
| 柺 | 柺 | 枴 | first target | 柺 | none |
| 梲 | 梲 | 棁 | first target | none | none |
| 棱 | 稜 | 稜, 棱 | alternatives only | 棱, 稜 | none |
| 榲 | 榲 | 榅 | first target | 榅, 榲 | 榅/榲 |
| 樑 | 梁, 樑 | 樑 | first target | 梁, 樑 | none |
| 檐 | 簷 | 檐 | first target | 檐, 簷 | none |
| 檯 | 檯 | 枱 | first target | 枱, 檯 | 台/檯 |
| 氳 | 氳 | 氲 | first target | 氲, 氳 | 氲/氳 |
| 污 | 汙 | 污 | first target | 汙, 污 | none |
| 泄 | 洩 | 泄 | first target | 泄, 洩 | none |
| 涗 | 涗 | 涚 | first target | none | none |
| 溫 | 溫 | 温 | first target | 温, 溫 | 温/溫 |
| 溼 | 溼 | 濕 | first target | 濕 | 湿/濕 |
| 熅 | 熅 | 煴 | first target | 煴, 熅 | none |
| 牀 | 床 | 牀 | first target | 床, 牀 | none |
| 痹 | 痺 | 痹 | first target | 痹, 痺 | none |
| 着 | 著 | 着 | first target | 着, 著 | 着/著 |
| 睾 | 睪 | 睾 | first target | 睪, 睾 | none |
| 稅 | 稅 | 税 | first target | 稅, 税 | 税/稅 |
| 糉 | 粽 | 粽, 糉, 糭 | alternatives only | 粽, 糉 | none |
| 線 | 線 | 線, 綫 | alternatives only | 綫, 線 | 线/線 |
| 縕 | 縕 | 緼 | first target | 緼, 縕 | 缊/縕 |
| 繮 | 韁 | 繮 | first target | 繮, 韁 | 缰/韁 |
| 纔 | 才 | 才, 纔 | alternatives only | 才, 纔 | 才/纔 |
| 羣 | 群 | 羣 | first target | 羣, 群 | none |
| 脫 | 脫 | 脱 | first target | 脫, 脱 | 脱/脫 |
| 膃 | 膃 | 腽 | first target | 腽, 膃 | 腽/膃 |
| 臥 | 臥 | 卧 | first target | 卧, 臥 | none |
| 臺 | 臺 | 台 | first target | 台, 臺 | 台/檯, 台/臺, 台/颱 |
| 菸 | 菸 | 煙, 菸 | first target | 煙, 菸 | 烟/煙 |
| 蒕 | 蒕 | 蒀 | first target | none | none |
| 蔘 | 參 | 蔘 | first target | 參 | 参/參 |
| 蔥 | 蔥 | 葱 | first target | 葱, 蔥 | 葱/蔥 |
| 蘊 | 蘊 | 藴 | first target | 藴, 蘊 | 蕴/蘊 |
| 蛻 | 蛻 | 蜕 | first target | 蛻, 蜕 | 蜕/蛻 |
| 衛 | 衛 | 衞 | first target | 衛, 衞 | 卫/衛 |
| 裏 | 裡 | 裏 | first target | 裏, 裡 | 里/裏, 里/裡 |
| 覈 | 核 | 核, 覈 | alternatives only | 核, 覈 | none |
| 說 | 說 | 説 | first target | 說, 説 | 说/說 |
| 轀 | 轀 | 輼 | first target | 轀 | 辒/轀 |
| 醞 | 醞 | 醖 | first target | 醞 | 酝/醞 |
| 鉤 | 鉤 | 鈎 | first target | 鈎, 鉤 | 钩/鈎, 钩/鉤 |
| 銳 | 銳 | 鋭 | first target | 銳 | 锐/銳 |
| 閱 | 閱 | 閲 | first target | 閱 | 阅/閱 |
| 鮎 | 鯰 | 鮎 | first target | 鮎, 鯰 | 鲶/鯰 |
| 鰮 | 鰮 | 鰛 | first target | none | none |
| 麪 | 麵 | 麪 | first target | 麪, 麵 | 面/麵 |
| 麼 | 麼, 么 | 麼 | alternatives only | 么, 麼 | 么/麼, 么/麽 |
| 齶 | 顎 | 齶 | first target | 顎, 齶 | 腭/齶, 颚/顎 |

## Verify

```powershell
python scripts/audit-regional-character-coverage.py --write
python scripts/audit-regional-character-coverage.py --check
```
