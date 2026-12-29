// Licence and credit register shown at the bottom of Preferences. This is the single
// learner-facing home for licence terms: hints, tooltips and source notes name where a
// record comes from but never repeat its licence. Values mirror the licence fields
// recorded with each imported source; a source with no recorded licence says so instead
// of receiving an assumed one.

export type LicenseEntry = {
  /** Upstream name, shown as the row title (linked when `url` is recorded). */
  name: string;
  url?: string;
  /** What the app uses it for, in plain words. */
  use: string;
  /** Credit lines the licence asks to keep (authors, speakers, copyright notices). */
  credits?: string[];
  /** Short licence name shown on the right; `licenseUrl` links its full text. */
  license: string;
  licenseUrl?: string;
  /** A credit list too long to write here, read from the data when the popup opens. */
  contributors?: 'tatoeba';
};
export type LicenseGroup = { id: string; title: string; note?: string; entries: LicenseEntry[] };

const CC = (path: string) => `https://creativecommons.org/${path}`;
const HOWELL_LICENSES = 'https://github.com/conscientiousCode/Etymological-Dictionary-of-Han-Chinese-Characters-Database/tree/377b75896d5fbe454c6dd3d643311c16f0395469/LICENSES';

export const LICENSE_GROUPS: LicenseGroup[] = [
  { id: 'dictionary', title: 'Dictionary and character data', entries: [
    { name: 'Unicode Unihan and Character Database 17.0.0', url: 'https://www.unicode.org/reports/tr38/', use: 'Character readings, meanings, radicals, stroke counts, simplified/traditional links and the list of basic strokes.', credits: ['© Unicode, Inc.'], license: 'Unicode License V3', licenseUrl: 'https://www.unicode.org/license.txt' },
    { name: 'OpenCC 1.4.2', url: 'https://github.com/BYVoid/OpenCC', use: 'Which written shape of a character is recorded for Taiwan and for Hong Kong, and spelling notes for simplified/traditional pairs.', credits: ['Carbo Kuo (BYVoid) and contributors'], license: 'Apache License 2.0', licenseUrl: 'https://www.apache.org/licenses/LICENSE-2.0' },
    { name: 'CC-CEDICT (MDBG)', url: 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict', use: 'Reading-specific meanings, variant-form glosses, sourced English prefixes for reference-only words, idiom meanings, practical English leads for characters used in compounds, and the pinyin syllable list. English glosses are adapted; compound meanings retain their word context.', credits: ['CEDICT by Paul Denisowski and community contributors'], license: 'CC BY-SA 4.0', licenseUrl: CC('licenses/by-sa/4.0/') },
    { name: 'English Wiktionary lexical definitions · Kaikki / Wiktextract', url: 'https://kaikki.org/dictionary/Chinese/', use: 'Character and compound definitions used to prepend practical English translations to usage-only glosses, and exact word entries cited by meaning references. Original usage, qualifiers and reading scope are retained; individual source links accompany the adaptations. Source-context expressions remain qualified and unattested word readings/definitions stay explicit.', credits: ['English Wiktionary contributors', 'Extraction: Kaikki / Wiktextract, Tatu Ylonen'], license: 'CC BY-SA 4.0; source notices retained', licenseUrl: 'https://en.wiktionary.org/wiki/Wiktionary:Copyrights' },
    { name: 'Han Dian · historical dictionary references', url: 'https://www.zdic.net/', use: 'Dictionary evidence for rare-character English adaptations, including Kangxi Dictionary and other individually named historical references. Exact source evidence is retained; English is an AI-assisted adaptation.', credits: ['Han Dian (漢典 / ZDIC.NET); historical dictionary authors and compilers are identified in the source entries.', 'Han Dian’s dedication covers rights it owns or may dispose of; third-party rights are excluded.'], license: 'CC0 1.0 for Han Dian-owned rights', licenseUrl: 'https://www.zdic.net/terms/' },
  ] },
  { id: 'vocabulary', title: 'Words, phrases and idioms', entries: [
    { name: 'HSK 3.0 vocabulary syllabus', use: 'The Words list with its levels and syllabus numbers; Phrases come from the example sentences of these words. Examples include reviewed material and drafts, and are not native-speaker certified.', license: 'No licence recorded' },
    { name: 'THUOCL chengyu frequency list', url: 'https://github.com/thunlp/THUOCL', use: 'The Idioms list and its frequency ranks.', license: 'No licence recorded' },
    { name: 'English Wiktionary', url: 'https://en.wiktionary.org', use: 'Idiom meanings. English glosses are unreviewed; some are assistant drafts.', license: 'CC BY-SA 4.0', licenseUrl: 'https://en.wiktionary.org/wiki/Wiktionary:Copyrights' },
    { name: 'PETCI', url: 'https://github.com/kenantang/petci', use: 'Idiom meanings (dictionary translations only).', license: 'Apache-2.0', licenseUrl: 'https://www.apache.org/licenses/LICENSE-2.0' },
  ] },
  { id: 'mnemonics', title: 'Mnemonic hints', entries: [
    { name: 'Make Me a Hanzi mnemonic hints', url: 'https://github.com/skishore/makemeahanzi', use: 'Unreviewed pedagogical hints in Facts. Original text is unchanged; exact field selection and JSON packaging only.', credits: ['Make Me a Hanzi contributors; dictionary derived from Unihan and CJKlib.'], license: 'LGPL-3.0-or-later', licenseUrl: 'https://www.gnu.org/licenses/lgpl-3.0.html' },
  ] },
  { id: 'structure', title: 'Character structure and strokes', entries: [
    { name: 'Make Me a Hanzi', url: 'https://github.com/skishore/makemeahanzi', use: 'The Components list, character breakdowns (IDS bddc96d) and stroke outlines, including printed handwriting practice sheets.', license: 'LGPL (dictionary) · Arphic Public License (outlines)' },
    { name: 'Hanzi Writer and Hanzi Writer Data 2.0.1', url: 'https://hanziwriter.org', use: 'Stroke order, animation, tracing, the stroke-to-component grouping (with Make Me a Hanzi breakdowns), printed handwriting practice sheets and the stroke data the Hanzi finder compares drawings with.', license: 'MIT (software) · Arphic Public License (outlines)' },
    { name: 'AnimCJK', url: 'https://github.com/parsimonhi/animCJK', use: 'Exact recorded stroke outlines for radical and component forms missing from Hanzi Writer Data, in practice and the Hanzi finder; regional styles remain attributed.', license: 'Arphic Public License' },
    { name: 'KanjiVG', url: 'https://kanjivg.tagaini.net/', use: 'Explicitly provisional Japanese stroke-type name versions for five exact component glyphs.', credits: ['Copyright (C) 2009–2013 Ulrich Apel'], license: 'CC BY-SA 3.0', licenseUrl: CC('licenses/by-sa/3.0/') },
    { name: 'BabelStone IDS', url: 'https://www.babelstone.co.uk/CJK/IDS.HTML', use: 'Graphical breakdowns and graphical components (IDS 2025-06-27 · Unicode 16.0).', license: 'Personal and commercial use permitted by the maintainer' },
    { name: 'cjklib', url: 'https://github.com/cburgmer/cjklib', use: 'Radical family forms on the Radicals list and stroke names.', license: 'LGPL-3.0-or-later' },
    { name: 'cnchar-order 3.2.6', url: 'https://github.com/theajack/cnchar', use: 'Stroke order names.', license: 'MIT' },
    { name: 'cnchar-trad 3.2.6', url: 'https://github.com/theajack/cnchar', use: 'Complementary exact Traditional stroke-name sequences.', license: 'MIT' },
    { name: 'hanzilib 0.0.12', url: 'https://pypi.org/project/hanzilib/0.0.12/', use: 'Complementary stroke names and clearly marked source-derived name versions.', license: 'LGPL-3.0-or-later', licenseUrl: 'https://www.gnu.org/licenses/lgpl-3.0.html' },
    { name: '单词乎 · stroke-name references', url: 'https://www.dancihu.com/bishun/', use: 'Detailed names used to compare specific disputed strokes; individual pages are attributed with each source version.', license: 'No open licence recorded; name facts only' },
    { name: '古诗句 · stroke-name references', url: 'https://gushiju.net/zidian/', use: 'Detailed names used to compare specific disputed strokes; individual pages are attributed with each source version.', license: 'No open licence recorded; name facts only' },
    { name: '好查 · stroke-name references', url: 'https://www.hao86.com/bishun/', use: 'Additional detailed stroke-name references for 綠 and 鴻, with exact page attribution.', license: 'No open licence recorded; name facts only' },
  ] },
  { id: 'etymology', title: 'Etymology', entries: [
    { name: 'Wiktionary glyph origin', url: 'https://en.wiktionary.org', use: 'Independent unreviewed glyph-origin notes on the Etymology tab, retaining full word-history context where recorded. Source text unchanged; selection and JSON packaging only. Individual source and contributor-history links accompany each passage; this source layer retains CC BY-SA share-alike terms.', credits: ['English Wiktionary contributors; extracted by Kaikki / Wiktextract (Tatu Ylonen).'], license: 'CC BY-SA 4.0', licenseUrl: CC('licenses/by-sa/4.0/') },
    { name: 'Etymological Dictionary of Han/Chinese Characters', url: 'https://github.com/conscientiousCode/Etymological-Dictionary-of-Han-Chinese-Characters-Database', use: 'Lawrence J. Howell’s etymology notes on the Etymology tab.', credits: ['Copyright (c) 2024 Lawrence J. Howell', 'Parser and output: Copyright (c) 2024 Daniel B. Herman'], license: 'MIT', licenseUrl: HOWELL_LICENSES },
    { name: 'Shuowen Jiezi (Shuowen.org)', url: 'https://github.com/shuowenjiezi/shuowen', use: 'Shuowen Jiezi entries on the Etymology tab, in the original Chinese. The English beside them is an AI-generated draft.', credits: ['Copyright 2019 Shuowen.org'], license: 'Apache-2.0', licenseUrl: 'https://www.apache.org/licenses/LICENSE-2.0' },
  ] },
  { id: 'audio', title: 'Audio recordings', note: 'Recordings play unchanged, apart from the playback speed you choose.', entries: [
    { name: 'audio-cmn syllable recordings', url: 'https://github.com/hugolpz/audio-cmn', use: 'Single-syllable recordings on the Sound chart and character cards (Mainland speaker).', credits: ['Chen Wang 王琛, Hugo Lopez, Nicolas Vion'], license: 'CC BY-SA 3.0', licenseUrl: CC('licenses/by-sa/3.0/') },
    { name: 'Shtooka · cmn-caen-tan', url: 'https://github.com/hugolpz/audio-cmn', use: 'Most word recordings, including most Tone pairs and Tone changes words. Preferred on the Sound chart wherever an existing single-character word recording matches the exact syllable and tone; also supplies neutral-tone recordings.', credits: ['© 2009 Yue Tan', 'MP3 processing: Hugo Lopez and Nicolas Vion (audio-cmn)'], license: 'CC BY-SA 3.0 US', licenseUrl: CC('licenses/by-sa/3.0/us/') },
    { name: 'Shtooka · cmn-balm-congcong', url: 'http://shtooka.net', use: 'Word recordings, including some Tone pairs and Tone changes words.', credits: ['Congcong (傅琮琮)'], license: 'CC BY 3.0 US', licenseUrl: CC('licenses/by/3.0/us/') },
    { name: 'Shtooka · cmn-balm-hsk1', url: 'http://shtooka.net', use: 'Word recordings.', credits: ['Wei Gao'], license: 'CC BY 2.0 FR', licenseUrl: CC('licenses/by/2.0/fr/') },
    { name: 'Wikimedia Commons · Lingua Libre', url: 'https://lingualibre.org', use: 'Word recordings, including some Tone pairs and Tone changes words.', credits: ['Fake estate, Luilui6666, Jouketou, 雲角, Aa087159, Shangkuanlc and other contributors'], license: 'CC BY-SA 4.0', licenseUrl: CC('licenses/by-sa/4.0/') },
    { name: 'Wikimedia Commons · Lingua Libre (public domain)', url: 'https://lingualibre.org', use: 'Word recordings, including some Tone pairs and Tone changes words.', credits: ['CanonNi, Levi Highway and other contributors'], license: 'CC0', licenseUrl: CC('publicdomain/zero/1.0/') },
  ] },
  { id: 'sentences', title: 'Example sentences', entries: [
    { name: 'Tatoeba', url: 'https://tatoeba.org', use: 'Character example sentences and their English translations; some are shortened or edited.', contributors: 'tatoeba', license: 'CC BY 2.0 FR', licenseUrl: CC('licenses/by/2.0/fr/') },
  ] },
  { id: 'frequency', title: 'Frequency lists', entries: [
    { name: 'Jun Da · Modern Chinese character frequency list (2004)', url: 'https://lingua.mtsu.edu/chinese-computing/', use: 'Written ranks for characters, and the character-frequency basis for estimated component exposure and radical assignment ranks.', license: 'Research, teaching and learning only' },
    { name: 'SUBTLEX-CH (2010)', url: 'https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch/overview.htm', use: 'SUBTLEX ranks for characters and words.', credits: ['Cai, Qing & Brysbaert, Marc (2010). SUBTLEX-CH: Chinese Word and Character Frequencies Based on Film Subtitles. PLOS ONE 5(6), e10729.'], license: 'Published for research use' },
    { name: 'Chipola (2025)', url: 'https://osf.io/mu7r2/', use: 'Chipola ranks for characters and words.', credits: ['Zhao, Ning & Lei, Lei (2025). Chipola: A Chinese Podcast Lexical Database for capturing spoken language nuances and predicting behavioral data. Behavior Research Methods 57, 166.'], license: 'No licence published by the authors' },
  ] },
  { id: 'fonts', title: 'Fonts', entries: [
    { name: 'LXGW WenKai, LXGW WenKai TC, Noto Sans SC, Noto Serif SC', url: 'https://fonts.google.com', use: 'Self-hosted slices for the three character styles, loaded only for the characters shown.', license: 'SIL Open Font License 1.1', licenseUrl: 'https://openfontlicense.org' },
    { name: 'LXGW WenKai v1.530', url: 'https://github.com/lxgw/LxgwWenKai', use: 'Small embedded handwritten fallback subsets for rare characters; existing Kai forms keep priority.', credits: ['LXGW; The Klee Project Authors'], license: 'SIL Open Font License 1.1', licenseUrl: '/fonts/pinyin-character-coverage/OFL.txt' },
    { name: 'DM Sans, Lora', url: 'https://fonts.google.com', use: 'Self-hosted interface text and headings.', license: 'SIL Open Font License 1.1', licenseUrl: 'https://openfontlicense.org' },
    { name: 'BabelStone Han PUA', url: 'https://www.babelstone.co.uk/Fonts/PUA.html', use: 'Graphical components that have no standard character.', license: 'See the font’s page for its terms' },
    { name: 'BabelStone Han 16.0.3', url: 'https://www.babelstone.co.uk/Fonts/Han.html', use: 'Small embedded print-style subsets for rare characters, plus the legacy shared rare-character fallback. Original glyphs and notices are retained.', credits: ['Andrew West; Arphic Technology'], license: 'Arphic Public License', licenseUrl: '/fonts/wiktionary-character-expansion/arphic-license.txt' },
    { name: 'Plangothic P1/P2 V2.9.5795', url: 'https://github.com/Losketch/Plangothic-Project', use: 'Small embedded clean-sans subsets for rare characters, plus the legacy shared rare-character fallback. Original glyphs and notices are retained.', credits: ['Plangothic Project contributors'], license: 'SIL Open Font License 1.1', licenseUrl: '/fonts/wiktionary-character-expansion/plangothic-license.txt' },
    { name: 'Jigmo · 2025-09-12', url: 'https://kamichikoichi.github.io/jigmo/', use: 'Small embedded print-style subsets for characters not covered by the other print fonts. Recorded GlyphWiki forms are retained.', credits: ['Koichi Kamichi; GlyphWiki contributors'], license: 'CC0 1.0', licenseUrl: '/fonts/style-coverage/jigmo-LICENSE.txt' },
  ] },
];
