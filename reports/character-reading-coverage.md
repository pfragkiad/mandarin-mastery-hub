# Character and radical reading coverage

Audit date: 2026-12-21.

This broadens the earlier 76-record audit, which covered explicitly listed multi-reading Characters rows and the exact 艮 supplement. It checks every current character and all 214 radical headings for additional exact-headword dictionary readings. It changes no application content.

## Current display format

The existing shared renderer pairs each reviewed pinyin with its own translation and independent speaker. Consecutive readings with the same reviewed meaning share one translation while keeping one speaker per reading. Grid/search text prefixes meanings with their matching pinyin. Source popups retain the imported definition and linked dictionary evidence. A plain single-reading record with several senses keeps its semicolon-separated translation.

- **Characters**: 10166 raw records; 10127 selectable records; 9897 have exact single-glyph headwords in the pinned source; 0 have additional dictionary-headword reading candidates (0 glyph/reading bindings).
- **Radicals**: 214 raw records; 214 selectable records; 214 have exact single-glyph headwords in the pinned source; 0 have additional dictionary-headword reading candidates (0 glyph/reading bindings).
- **Components**: 1843 raw records; 1843 selectable records; 1710 have exact single-glyph headwords in the pinned source; 0 have additional dictionary-headword reading candidates (0 glyph/reading bindings).
- **Strokes**: 38 raw records; 38 selectable records; 0 have exact single-glyph headwords in the pinned source; 0 have additional dictionary-headword reading candidates (0 glyph/reading bindings).

The JSON records every reviewed display line and its exact-reading audio availability, plus all raw tuples and source matches. A missing dictionary match is unavailable evidence, never proof that the app is complete or incorrect.

0 exact library records have missing explicit pronunciation-note readings; 0 wording flags remain unreviewed. Exact notices and source-bound manual dispositions are retained under pronunciationNoteReview and each inventory record's pronunciationNotes.

## Existing augmentation and historical conventions

Dictionary additions belong in the established `catalog.json` metadata: `readingMeanings` binds each pinyin to its gloss, original `combined` definition, attribution, source links and contextual `note`. A missing/corrected reading uses the existing exact-tuple `readingRevisions` overlay, including explicitly reviewed sibling-section tuples and exact-reading audio. The authored source decisions live in `importer/data/character-readings/review.json` and generate through `scripts/import-reading-meanings.py`.

The existing historical section is already separate under `public/data/etymology/`: source-specific Howell/Shuowen entries, provenance, translations and exact record/family-form associations remain there. This audit records its current index coverage alongside each record. Historical-source text is not a substitute for a dictionary reading-to-meaning binding.

0 of the 0 character candidates already have an exact historical headword in that index. All eight source-reviewed examples below already have historical sections. This work identifies lexical coverage issues; it does not propose another historical section or new runtime schema.

## Source-reviewed examples

These representative findings were additionally checked against published dictionary pages. They describe the original captured source rows, which remain unchanged on disk. Their exact tuples, references and current application status are retained in the JSON and checksum-bound offline review. Applied additions use the existing readingMeanings/readingRevisions format and the separate unified additions audit.

### 好

The card records only hǎo. The separate hào reading and fond-of/prone-to senses are missing.

hǎo: good; well; suitable; easy to / hào: to be fond of; to be prone to

Other senses under hǎo also need semantic review; different dictionary wording alone does not establish an omission.

Sources: [Han Dian basic and detailed entries](https://zdic.net/hans/%E5%A5%BD).

### 中

The existing combined definition includes hitting a target under only zhōng. The exact dictionary sources attach that sense to zhòng.

zhōng: middle; center; within / zhòng: to hit a target; to be struck by; to win a prize

This is a reading-to-sense mismatch as well as a missing reading; the original row must remain preserved in any future correction.

Sources: [Han Dian basic and detailed entries](https://zdic.net/hans/%E4%B8%AD).

### 行

Both the character and radical heading record only xíng. The source also has háng for row/trade/firm and héng scoped to 道行.

xíng: to walk; to go; to do; capable / háng: row; line; trade; firm / héng: used in 道行

Han Dian additionally discusses hàng and xìng in restricted uses; CC-CEDICT also scopes a Taiwan xìng note to behavior/conduct. Do not copy every reading to every sense or treat compound readings as the radical's name.

Sources: [Han Dian basic, detailed and Guoyu entries](https://zdic.net/hans/%E8%A1%8C).

### 長

The existing character/radical definition combines long/length/excel with leader, but records only zhǎng. The first group belongs to cháng in the reviewed dictionary entries.

cháng: long; length; strong point; to excel / zhǎng: chief; elder; to grow; to increase

The exact simplified headword 长 is separately present in the same source entries and needs its own row binding. The Taiwan zhàng literary-surplus reading is separately scoped in the CC-CEDICT note and Han Dian page.

Sources: [Han Dian traditional-character entry](https://zdic.net/hans/%E9%95%B7); [Han Dian simplified-character entry](https://zdic.net/hans/%E9%95%BF).

### 几

The preserved CC-CEDICT and Han Dian mainland basic sections distinguish jī small table/almost from jǐ how many/several. The app records only jǐ with small table.

Mainland jī: small table; almost / jǐ: how many; several. Retain the separately attested Taiwan jǐ table reading.

Han Dian's Guoyu section also records jǐ for small table and jī for the radical. This is a regional/source disagreement; do not describe the current jǐ table reading as universally wrong or merge the historical 几 and 幾 identities.

Sources: [Han Dian basic, detailed and Guoyu entries](https://zdic.net/hans/%E5%87%A0).

### 角

The character and radical heading record only jiǎo. The separate jué theatrical-role/competition senses are missing.

jiǎo: horn; angle; corner / jué: theatrical role; to compete; an ancient wine vessel; a musical note

The original lunar-mansion annotation must retain its own attested reading; surname and historical senses remain separately qualified.

Sources: [Han Dian basic and detailed entries](https://zdic.net/hans/%E8%A7%92).

### 食

The character and radical heading record only shí. CC-CEDICT and Han Dian separately record sì to feed.

shí: to eat; food / sì: to feed (a person or animal)

Han Dian additionally records yì in personal-name usage. It is not a general pronunciation of the food/eat senses and is outside the pinned headword comparison's two readings.

Sources: [Han Dian basic and detailed entries](https://zdic.net/hans/%E9%A3%9F).

### 骨

The character and radical heading record only gǔ. The source has gū scoped to particular compounds; MOE additionally records gú in its own compound entries.

gǔ: bone; framework / gū: compound-bound uses, including 骨朵 / gú: MOE compound readings in 骨頭 and 骨碌

The corpus candidate count includes only headword gū. MOE gú is supplementary evidence and must keep its source/compound scope; none of these establish a new radical-family name or authorize a different tone for all bone senses.

Sources: [Han Dian basic and Guoyu entries](https://zdic.net/hans/%E9%AA%A8); [Taiwan MOE revised dictionary](https://dict.revised.moe.edu.tw/dictView.jsp?ID=4161&la=0&powerMode=0).

## Boundaries

- Exhaustive comparison against this pinned dictionary, not an exhaustive audit of Mandarin or all dictionary senses.
- Differences are candidates for contextual source review, not owner approvals or confirmed ordinary-Mandarin omissions. Radical names may differ from lexical character readings.
- Only exact single-glyph traditional/simplified headword fields are matched. No Unicode normalization of glyphs, shape matching, script substitution, decompositions or pronunciation inference from words.
- Pronunciation notices inside definitions are inventoried separately with their exact sense, qualifier and source entry. They are never additional headword readings or automatically approved meanings; they may apply only to a compound, sense or region. Unparsed pronunciation wording remains visible for manual review.
- Existing app-only readings are retained; CC-CEDICT absence never invalidates preserved MOE, Unihan or other reviewed evidence.
- All matching source entries and their per-reading senses are included for semantic review. Different English wording does not prove a missing meaning; no token-overlap verdict or automated gloss replacement is used.
- Written-source ranks only prioritize exact glyphs for review; corpus ranks and denominators are unchanged. They do not measure reading-specific frequency.
- Audio flags check existing exact-reading bindings only; they do not verify live URLs or spoken content. No recording is attached by this audit.
- Component-only Characters rows are inventoried but not treated as missing lexical pronunciation. Component and radical-family contextual identities remain independent.
- Existing historical-section index coverage is recorded separately. It establishes neither lexical reading completeness nor permission to inherit a headword explanation for a radical or component.

## All radical-heading candidates

These are dictionary reading differences on the exact glyph. Some are lexical alternatives, while others are radical/stroke terminology, old variants, names, regional readings, bound uses or a non-syllabic ending. They must retain that scope. The additional column uses numbered pinyin from the original entries; it is not an app edit.

| Radical | Current app reading | Additional source readings and source glosses |
| --- | --- | --- |

## Character candidates prioritized by written corpus rank

First 50 candidates in unchanged all-form written-source rank order. The JSON includes every candidate and all matching exact dictionary entries, including same-reading senses for manual comparison. Traditional and simplified records remain independent.

| Character | Current app reading | Additional source readings and source glosses |
| --- | --- | --- |

## Source exceptions and manual review dispositions

- **Pronunciation wording reviewed (9 records)**: 0 unresolved. Exact source lines, sense indices and reasons are pinned in pronunciation-note-selections.json and attached to each inventory notice. Reviewed wording cites Taiwanese Tai-lo, already-recorded Mandarin readings, or the English noun reading; none authorizes another Mandarin pronunciation.
- **Unsupported multi-syllable contracted glyphs (13 CC-CEDICT entries)**: 0 match current catalogue records. Exact source lines, exact record matches and dispositions remain in JSON; no syllable is inferred.
- **Unavailable single-glyph headword evidence**: 230 Characters records and 100 lexical Components records have no exact headword in this pinned source. Their imported data is retained. This is a source-coverage limit, not a finding that other dictionaries contain no additional information.
- **Components & Strokes scope**: 21 component-only rows carry no lexical reading; 39 pure component forms stay separate; 0 differing lexical tuples remain unreviewed. The exact narrower lexical tuples for 了 and 发 are explicitly bound to their reviewed reading splits. All 38 Strokes keep their recorded terminology.

## Completion of this source comparison

Status: complete-for-pinned-source-comparison. All four catalogue sections inventoried. Exact lexical headwords and explicit Mandarin pronunciation notices in the pinned CC-CEDICT release are reconciled; supplemental dictionary findings retain individual evidence in the additions audit.

Completion describes this reproducible source comparison and captured supplementary findings. Source absence does not establish that a glyph has no additional historical/regional readings or senses in other dictionaries.

## Reproduction and evidence

- Full inventory and exact source lines: [audit JSON](character-reading-coverage.json).
- All candidate records in spreadsheet form: [review list CSV](character-reading-review-list.csv). Includes current meanings, additional source readings/senses, scope flags and exact evidence.
- Preserved source, checksum manifest and licensing: [source guide](../importer/data/character-readings/README.md).
- Compare the source glosses with each inventory row’s recorded/displayed meanings; source senses are not assumed to be missing merely because the wording differs.
- Generate with `node scripts/audit-reading-coverage.mjs --write`; verify with `--check`.
