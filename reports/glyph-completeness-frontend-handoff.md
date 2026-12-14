# Frontend handoff: Character and Component English/pinyin completeness

Audit date: 2026-12-14.

**Release handoff:** the definition fixes, generated catalogue metadata, supporting source reviews and these reports are bundled in the same delivery. The work was synced with upstream frontend commit `3c077e7d` before integration checks. Update the frontend checkout or Lovable to the delivery commit and verify deployment separately; a report does not establish that a live site has updated. Existing unrelated package.json/package-lock.json changes are excluded. Published history is preserved.

Full scans of all stored Characters and Components and all browsable Characters; complete inventories below contain every affected exact record. Same glyphs in different sections keep separate IDs.

## Coverage and exact counts

| Scope | Records scanned | Raw empty English | Raw empty pinyin | Raw both empty | Exact records affected |
| --- | ---: | ---: | ---: | ---: | ---: |
| Stored Characters | 9575 | 42 | 9 | 5 | 46 |
| Components | 1843 | 56 | 30 | 26 | 60 |

These are **106 separate record IDs across 67 glyphs**, not 106 distinct characters. Never merge Characters:<glyph> and Components:<glyph>.

Characters presentation has **9536** browsable records; **39** pure component rows stay excluded. Of the 46 raw Character gaps, **36** are browsable Characters and **10** are excluded component-only rows. All 9 raw Character pinyin blanks belong to those excluded forms; there is no browsable Character with missing pinyin.

Outcome for the audited implementation: **0** missing English and **0** missing pinyin among browsable Characters. Components have **0** missing descriptions and **1** without a recorded component-name/family pronunciation. **29** raw pinyin blanks already receive contextual family readings. Three of those family/context cases still need review; presence is not correctness.

## Completed implementation: frontend should reuse this

- **35** sourced English supplements cover blank imported Character meanings: **34** are browsable Characters, while 氺 stays component-only. The other **2** browsable gaps, 牚 and 箢, reuse their existing reviewed per-reading definitions.
- `public/data/catalog.json` has a new independent `definitionSupplements` object (`schemaVersion`, `reviewSha256`, `records`). Each record contains `recordedRow`, `meaning`, `source`, `sourceUrl`, `note`, `date`.
- `catalog-store.ts` loads that metadata through the existing lazy catalogue request and exports `definitionSupplement(glyph, pinyin, meaning)`. Exact tuple/reading or caller-text changes invalidate it. Already-applied glosses are accepted for idempotent rendering. Missing metadata is cleared on rehydration.
- Use the existing `glyphPresentation`, `cardMeaning` and `characterMeaning` adapters on cards, details, Practice, games, Finder, lessons and other Character surfaces. Do not render the raw empty row meaning directly or maintain a second frontend translation map.
- Shared `rowSearchText` supplies these English definitions in Global Search and Glyphs. It already includes all validated reviewed multi-reading pinyin/glosses. Keep existing in-memory caching and exact IDs; create no character static search index.
- Character detail source information exposes the definition attribution, scope note and dictionary link. English supplements are AI-assisted dictionary adaptations with retained evidence, not independent linguistic certification.
- Existing pinyin, audio and pronunciation eligibility are unchanged. 韰 already has `xiè` → `cmn-syl-xie4`; an absent English gloss never implied absent Mandarin audio. Use `audio.ts` and exact reading bindings, never infer speech from the English or a related glyph.
- Preserve component-only presentation. A component name such as 青字头 and a family reading such as 小 xiǎo are not standalone lexical pinyin for a fragment.

## Remaining frontend/source work: four exact follow-ups

| Record | Current result/problem | Evidence and scoped next action |
| --- | --- | --- |
| Components:⺀ | The shared adapter correctly describes a Unicode repeat/two-dot component. Its exact Unicode identity is radical 3 丶, but the family file records the same code point under family 15 冫, whose unqualified fallback says bīng / ice. These are separate sourced contexts, not one unconditional lexical identity. | Keep the two-dot description; review family-qualified usage and the owning context before choosing family audio or ice meanings. Never change it to standalone bīng merely because the raw English says ice. |
| Components:⺊ | The own description is divination-related, but the unqualified family fallback currently returns bo / bǔ and the card's lead meaning about radish. Source availability is not the problem; the family sense is. | Review the exact family-25 divination form's reading and meaning together. Keep the standalone character's other readings and original tuples intact; no generic first-reading override. [Dictionary evidence](https://stroke-order.learningweb.moe.edu.tw/dictMean.jsp?ID=21344&la=0). |
| Components:龶 | The shared description already says top component of 青 (青字头), but neither an own component-name pronunciation nor a family fallback is currently exposed. | If filling this gap, attach the attested component name and its multi-syllable pronunciation to the name field; keep standalone lexical pinyin empty. Do not assign 青 identity, qīng lexical pronunciation or borrowed audio/strokes. Name candidate: 青字头 (qīngzìtóu), component-name-only. |
| Components:𠘨 | The exact identity gives the 几 family and the meaning small table, while the current family fallback says jǐ. CC-CEDICT and MOE's concise dictionary explicitly give jī for small table; preserve other sources' historical variation rather than declaring every jǐ entry an error. | Review the exact family-16 table reading/sense separately from 几's jǐ how-many use. Retain the component's own blank lexical reading and source disagreement notes. [Dictionary evidence](https://dict.concised.moe.edu.tw/dictView.jsp?ID=21156&la=0&powerMode=0). |

These four are tracked findings, not applied corrections or new owner-approval records. Implement only within the exact documented name/family/context scope. Do not blanket-copy the first reading of a radical into its variants.

## Character English inventory: every recorded-pinyin/empty-English case

All 37 original rows below retain their empty imported English. The shared layer supplies the current result. The visibility column prevents 氺 from being reintroduced into Characters.

| Exact Character record | Imported pinyin | Characters visibility | Current English/description | Outcome |
| --- | --- | --- | --- | --- |
| Characters:侌 | yīn | Visible | shade; the sun obscured by clouds (old variant of 陰) | completed: source-bound definition supplement |
| Characters:倠 | suī | Visible | ugly in appearance (in 仳倠 and 倠丑) | completed: source-bound definition supplement |
| Characters:兓 | jīn | Visible | sharp; pointed (in 兓兓) | completed: source-bound definition supplement |
| Characters:冡 | méng | Visible | to cover (old variant of 蒙) | completed: source-bound definition supplement |
| Characters:匛 | jiù | Visible | coffin (old variant of 柩) | completed: source-bound definition supplement |
| Characters:厽 | lěi | Visible | to pile up lumps of earth to build a wall | completed: source-bound definition supplement |
| Characters:吂 | máng | Visible | a sound of refusal; unwilling to answer (archaic) | completed: source-bound definition supplement |
| Characters:嘼 | chù | Visible | livestock; domestic animals (ancient form of 畜) | completed: source-bound definition supplement |
| Characters:圤 | pú | Visible | clod of earth (variant of 墣) | completed: source-bound definition supplement |
| Characters:夃 | gǔ | Visible | to sell (archaic) | completed: source-bound definition supplement |
| Characters:媷 | rù | Visible | lazy; indolent | completed: source-bound definition supplement |
| Characters:屚 | lòu | Visible | to leak; a hole in a roof admitting water (old variant of 漏) | completed: source-bound definition supplement |
| Characters:巸 | yí | Visible | broad-chinned; to grow; to become strong; fine; beautiful | completed: source-bound definition supplement |
| Characters:惢 | suǒ | Visible | doubts; misgivings; good (archaic) | completed: source-bound definition supplement |
| Characters:斦 | yín | Visible | two axes (archaic) | completed: source-bound definition supplement |
| Characters:楱 | zòu | Visible | to insert; to thrust in (archaic) | completed: source-bound definition supplement |
| Characters:榍 | xiè | Visible | titanite; sphene (in 榍石, a mineral) | completed: source-bound definition supplement |
| Characters:氺 | shuǐ | Excluded; use Components | water, liquid, lotion, juice; component form of 水 | component-only; excluded from Characters |
| Characters:汒 | máng | Visible | vague; indistinct; unclear (same as 茫) | completed: source-bound definition supplement |
| Characters:泶 | xué | Visible | a spring that has water in summer and dries up in winter | completed: source-bound definition supplement |
| Characters:牚 | chèng / chēng | Visible | slanting pillar; crossbar between the legs of a table or chair | completed: existing reading review shown on lead card |
| Characters:犾 | yín | Visible | dogs biting or barking at each other (variant of 㹜) | completed: source-bound definition supplement |
| Characters:狊 | jú | Visible | the look of a watching dog; a bird spreading its wings; an ape-like animal in ancient texts | completed: source-bound definition supplement |
| Characters:猒 | yàn | Visible | satiated; satisfied (old variant of 厭) | completed: source-bound definition supplement |
| Characters:碹 | xuàn | Visible | an arch or vault in a bridge or culvert; to build an arch with brick or stone | completed: source-bound definition supplement |
| Characters:竘 | qǔ | Visible | imposing; grand; a craftsman (archaic) | completed: source-bound definition supplement |
| Characters:箢 | yuān | Visible | used in 箢箕 (yuān jī) and 箢篼 (yuān dōu); Taiwan pr. [wan3] | completed: existing reading review shown on lead card |
| Characters:羍 | dá | Visible | a little lamb | completed: source-bound definition supplement |
| Characters:臱 | mián | Visible | not visible; to gaze into the distance (archaic) | completed: source-bound definition supplement |
| Characters:舯 | zhōng | Visible | midships; the middle part of a ship | completed: source-bound definition supplement |
| Characters:豙 | yì | Visible | a pig bristling in anger; to cut away; to remove (archaic) | completed: source-bound definition supplement |
| Characters:镙 | luó | Visible | a small ancient warming vessel (in 锉镙) | completed: source-bound definition supplement |
| Characters:閵 | lìn | Visible | a kind of yellow bird (in 今閵); to trample (archaic) | completed: source-bound definition supplement |
| Characters:隡 | sà | Visible | used in place names (lexical meaning uncertain) | completed: source-bound definition supplement |
| Characters:韰 | xiè | Visible | narrow-minded; swift; surname Xie | completed: source-bound definition supplement |
| Characters:鬳 | yàn | Visible | an ancient cooking vessel similar to 鬲 | completed: source-bound definition supplement |
| Characters:魝 | jié | Visible | to cut open and dress fish (ancient Chu usage) | completed: source-bound definition supplement |

## Raw Character gaps that belong only in Components

These exact stored Character rows are intentionally absent from the Characters browser. Do not add lexical pinyin or new Characters cards just to eliminate raw null/empty fields.

| Stored Character ID | Empty raw fields | Existing destination | Existing component description |
| --- | --- | --- | --- |
| Characters:⺀ | pinyin | Components:⺀ | Two-dot component; Unicode radical repeat |
| Characters:⺈ | English, pinyin | Components:⺈ | Top-position knife component (刀 family) |
| Characters:⺊ | English, pinyin | Components:⺊ | Top-position component of 卜 |
| Characters:⺌ | English, pinyin | Components:⺌ | Top-position component of 小 |
| Characters:⺍ | English, pinyin | Components:⺍ | Top-position component of 小 |
| Characters:⺗ | pinyin | Components:⺗ | Bottom-position heart component (心 family) |
| Characters:⺳ | pinyin | Components:⺳ | net; network; component form of 网 |
| Characters:⺼ | pinyin | Components:⺼ | flesh; meat; component form of 肉 |
| Characters:氺 | English | Components:氺 | water, liquid, lotion, juice; component form of 水 |
| Characters:龶 | English, pinyin | Components:龶 | Top component of 青 (青字头) |

## Component inventory: every affected exact record

| Exact Component record | Empty raw fields | Current English/description | Offered pronunciation | Pronunciation scope | Follow-up |
| --- | --- | --- | --- | --- | --- |
| Components:⺀ | pinyin | Two-dot component; Unicode radical repeat | bīng | family-context | identity-versus-family-context-review |
| Components:⺈ | English, pinyin | Top-position knife component (刀 family) | dāo | family-context | Covered in audited implementation |
| Components:⺊ | English, pinyin | Top-position component of 卜 | bo / bǔ | family-context | family-reading-meaning-review |
| Components:⺌ | English, pinyin | Top-position component of 小 | xiǎo | family-context | Covered in audited implementation |
| Components:⺍ | English, pinyin | Top-position component of 小 | xiǎo | family-context | Covered in audited implementation |
| Components:⺗ | pinyin | Bottom-position heart component (心 family) | xīn | family-context | Covered in audited implementation |
| Components:⺳ | pinyin | net; network; component form of 网 | wǎng | family-context | Covered in audited implementation |
| Components:⺼ | pinyin | flesh; meat; component form of 肉 | ròu | family-context | Covered in audited implementation |
| Components:亀 | English, pinyin | turtle or tortoise; cuckold; component form of 龜 | guī | family-context | Covered in audited implementation |
| Components:侌 | English | shade; the sun obscured by clouds (old variant of 陰) | yīn | lexical | Covered in audited implementation |
| Components:倠 | English | ugly in appearance (in 仳倠 and 倠丑) | suī | lexical | Covered in audited implementation |
| Components:兓 | English | sharp; pointed (in 兓兓) | jīn | lexical | Covered in audited implementation |
| Components:冡 | English | to cover (old variant of 蒙) | méng | lexical | Covered in audited implementation |
| Components:匛 | English | coffin (old variant of 柩) | jiù | lexical | Covered in audited implementation |
| Components:厽 | English | to pile up lumps of earth to build a wall | lěi | lexical | Covered in audited implementation |
| Components:吂 | English | a sound of refusal; unwilling to answer (archaic) | máng | lexical | Covered in audited implementation |
| Components:嘼 | English | livestock; domestic animals (ancient form of 畜) | chù | lexical | Covered in audited implementation |
| Components:圤 | English | clod of earth (variant of 墣) | pú | lexical | Covered in audited implementation |
| Components:夃 | English | to sell (archaic) | gǔ | lexical | Covered in audited implementation |
| Components:媷 | English | lazy; indolent | rù | lexical | Covered in audited implementation |
| Components:屚 | English | to leak; a hole in a roof admitting water (old variant of 漏) | lòu | lexical | Covered in audited implementation |
| Components:巸 | English | broad-chinned; to grow; to become strong; fine; beautiful | yí | lexical | Covered in audited implementation |
| Components:惢 | English | doubts; misgivings; good (archaic) | suǒ | lexical | Covered in audited implementation |
| Components:斉 | English, pinyin | even, uniform, of equal length; component form of 齊 | qí | family-context | Covered in audited implementation |
| Components:斦 | English | two axes (archaic) | yín | lexical | Covered in audited implementation |
| Components:歯 | English, pinyin | teeth; gears, cogs; age; component form of 齒 | chǐ | family-context | Covered in audited implementation |
| Components:氺 | English | water, liquid, lotion, juice; component form of 水 | shuǐ | family-context | Covered in audited implementation |
| Components:汒 | English | vague; indistinct; unclear (same as 茫) | máng | lexical | Covered in audited implementation |
| Components:牚 | English | slanting pillar; crossbar between the legs of a table or chair | chèng / chēng | lexical | Covered in audited implementation |
| Components:犾 | English | dogs biting or barking at each other (variant of 㹜) | yín | lexical | Covered in audited implementation |
| Components:狊 | English | the look of a watching dog; a bird spreading its wings; an ape-like animal in ancient texts | jú | lexical | Covered in audited implementation |
| Components:猒 | English | satiated; satisfied (old variant of 厭) | yàn | lexical | Covered in audited implementation |
| Components:竘 | English | imposing; grand; a craftsman (archaic) | qǔ | lexical | Covered in audited implementation |
| Components:竜 | English, pinyin | dragon; component form of 龍 | lóng | family-context | Covered in audited implementation |
| Components:羍 | English | a little lamb | dá | lexical | Covered in audited implementation |
| Components:臱 | English | not visible; to gaze into the distance (archaic) | mián | lexical | Covered in audited implementation |
| Components:豙 | English | a pig bristling in anger; to cut away; to remove (archaic) | yì | lexical | Covered in audited implementation |
| Components:閵 | English | a kind of yellow bird (in 今閵); to trample (archaic) | lìn | lexical | Covered in audited implementation |
| Components:隡 | English | used in place names (lexical meaning uncertain) | sà | lexical | Covered in audited implementation |
| Components:韰 | English | narrow-minded; swift; surname Xie | xiè | lexical | Covered in audited implementation |
| Components:鬳 | English | an ancient cooking vessel similar to 鬲 | yàn | lexical | Covered in audited implementation |
| Components:魝 | English | to cut open and dress fish (ancient Chu usage) | jié | lexical | Covered in audited implementation |
| Components:鼡 | English, pinyin | rat, mouse; component form of 鼠 | shǔ | family-context | Covered in audited implementation |
| Components:龶 | English, pinyin | Top component of 青 (青字头) | Not recorded | unrecorded | component-name-candidate |
| Components:𠘨 | English, pinyin | small table; component form of 几 | jǐ | family-context | family-reading-meaning-review |
| Components:𡯂 | English, pinyin | weak; component form of 尢 | wāng | family-context | Covered in audited implementation |
| Components:𤴔 | English, pinyin | roll, bolt of cloth; foot; component form of 疋 | pǐ | family-context | Covered in audited implementation |
| Components:𥫗 | English, pinyin | bamboo; flute; component form of 竹 | zhú | family-context | Covered in audited implementation |
| Components:𦉫 | English, pinyin | net; network; component form of 网 | wǎng | family-context | Covered in audited implementation |
| Components:𦍋 | English, pinyin | sheep, goat; component form of 羊 | yáng | family-context | Covered in audited implementation |
| Components:𦍌 | English, pinyin | sheep, goat; component form of 羊 | yáng | family-context | Covered in audited implementation |
| Components:𦥑 | English, pinyin | mortar; bone joint socket; component form of 臼 | jiù | family-context | Covered in audited implementation |
| Components:𧢲 | English, pinyin | horn; angle, corner; point; 1st lunar mansion, determinative star Spica; component form of 角 | jiǎo | family-context | Covered in audited implementation |
| Components:𧾷 | English, pinyin | foot; attain, satisfy, enough; component form of 足 | zú | family-context | Covered in audited implementation |
| Components:𨸏 | English, pinyin | mound; abundant, ample, numerous; component form of 阜 | fù | family-context | Covered in audited implementation |
| Components:𩙿 | English, pinyin | eat; meal; food; component form of 食 | shí | family-context | Covered in audited implementation |
| Components:𩠐 | English, pinyin | head; first; leader, chief; a poem; component form of 首 | shǒu | family-context | Covered in audited implementation |
| Components:𫜹 | English, pinyin | snout; component form of 彐 | jì | family-context | Covered in audited implementation |
| Components:𱷥 | English, pinyin | dragon; component form of 龍 | lóng | family-context | Covered in audited implementation |
| Components:𲋄 | English, pinyin | wind; air; manners, atmosphere; component form of 風 | fēng | family-context | Covered in audited implementation |

## Source and meaning cautions

- Keep 隡 visibly qualified: used in place names, lexical meaning uncertain. Never silently replace it with a Bodhisattva meaning from 薩/萨.
- 韰 leads with narrow-minded/swift/surname senses, not a shallot gloss inherited from 薤. 媷 is lazy/indolent, not graceful/delicate; 閵 is a bird/trample entry, not threshold/door sill.
- Do not transfer ruǐ flower senses to 惢 suǒ, zhì cutting-support senses to 斦 yín, or còu fruit senses to 楱 zòu. 牚 has distinct chèng pillar/crossbar and chēng support senses.
- 兓, 冡 and 魝 retain recorded source disagreements in the supplement notes. This work does not retone or add pronunciations.
- The exact current Unicode identities put 𱷥 in the 龍 family and 𲋄 in the 風 family. The old proposal's rare-glyph guesses are not authoritative.
- No supplement or graphical membership establishes etymology, lexical equivalence, a pronunciation alias or a stroke binding. Preserve source trees and geometry.

## Frontend acceptance checklist

1. Sync the frontend to the delivery commit, then use `loadCatalog()`; large dictionary/source data remains outside page bundles. The raw section files still have blank fields by design.
2. Across Glyphs grid/details, Practice, Sound examples and shared Character cards, check 韰 xiè (narrow-minded), 媷 rù (indolent), 舯 zhōng (midships), 榍 xiè (titanite), plus 牚 and 箢. Confirm meaningful English, exact source notes, unchanged IDs/readings and existing audio behaviour.
3. In both Global Search and Glyphs, verify those English terms find the exact Character. Retain secondary-reading checks: 觉 nap/jiao4, 泡 puffed/pao1, 乐 music/yue4, 地 ground/di4; preserve wrong-tone rejection and script filtering.
4. Confirm the nine raw Character pinyin blanks remain component-only. Keep 214 radical headings, family-qualified selections, URL history and bookmarks unchanged.
5. For Components, show descriptive/name/family information in its own role. If adding 龶 speech, use the attested 青字头 name and validate multi-character audio/TTS eligibility; do not create a qīng lexical reading or borrow 青 recordings.
6. Resolve ⺊/𠘨 by a source-bound family reading-and-meaning decision; preserve standalone multi-reading characters. Resolve ⺀ through exact family/owner context, not an unconditional ice/dot alias.
7. Verify desktop and phone layouts with the same shared adapters and source controls. Recall must continue hiding answers/extra clues. No copied definitions in JSX, new static character index, guessed pinyin or invented audio.

## Reproduction and validation

Run from the repository root (the npm commands can be invoked as npm.cmd under PowerShell):

```text
python scripts/import-missing-character-definitions.py --check
python scripts/import-missing-character-definitions.test.py
python scripts/import-character-meaning-normalizations.py --check
python scripts/import-reading-meanings.py --check
node scripts/audit-component-completeness.mjs --check
node --test scripts/audit-component-completeness.test.mjs
node scripts/audit-glyph-completeness.mjs --check
node --test scripts/audit-glyph-completeness.test.mjs
npx tsc --noEmit
npm test -- src/lib/missing-character-definitions.test.ts src/components/tutor/character-definition-source.test.tsx src/lib/catalog-store.test.ts src/lib/character-library.test.ts src/lib/site-search.test.ts src/lib/reading-meanings.test.ts src/lib/syllable-characters.test.ts src/lib/vocabulary-meaning.test.ts src/components/tutor/pinyin-secondary-readings.test.tsx
```

On Node 26, the Sound-chart test may need `NODE_OPTIONS=--no-experimental-webstorage` exported to worker processes so jsdom supplies localStorage. This is a runner/environment setting, not a frontend feature change.

After syncing upstream frontend commit 3c077e7d, this release verified **181 targeted Vitest tests across nine files**, **four definition-importer tests**, **12 audit tests** (seven component and five combined), the source/reading/gloss checks and TypeScript. The Node runner setting above was exported to the Vitest workers. Re-run the listed checks after any frontend edits. Full repository formatting lint remains affected by existing formatting issues; substantive lint found zero errors and existing warnings.

To regenerate this handoff after source/implementation changes: `node scripts/audit-glyph-completeness.mjs --write`. The generator owns these three report files only.

## Files to pass to the frontend

- This Markdown is the complete standalone handoff.
- [Combined spreadsheet](glyph-completeness-frontend-handoff.csv): all affected exact records across both sections, with explicit visibility and pronunciation scope.
- [Combined JSON](glyph-completeness-frontend-handoff.json): exact tuples, source notes, audio IDs, counts, follow-ups and input fingerprints.
- [Complete Components JSON](component-completeness.json): the full 1,843-record inventory, beyond the affected rows in this handoff.
- [Character source review](../importer/data/character-meanings/README.md) and [Component source review](../importer/data/components/README.md): preserved evidence, checksums and scope rules.
