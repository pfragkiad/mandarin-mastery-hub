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
};
export type LicenseGroup = { id: string; title: string; note?: string; entries: LicenseEntry[] };

const CC = (path: string) => `https://creativecommons.org/${path}`;
const HOWELL_LICENSES = 'https://github.com/conscientiousCode/Etymological-Dictionary-of-Han-Chinese-Characters-Database/tree/377b75896d5fbe454c6dd3d643311c16f0395469/LICENSES';

export const LICENSE_GROUPS: LicenseGroup[] = [
  { id: 'dictionary', title: 'Dictionary and character data', entries: [
    { name: 'Unicode Unihan and Character Database 17.0.0', url: 'https://www.unicode.org/Public/17.0.0/ucd/', use: 'Character readings, meanings, radicals, stroke counts and simplified/traditional links.', credits: ['© Unicode, Inc.'], license: 'Unicode License V3', licenseUrl: 'https://www.unicode.org/license.txt' },
    { name: 'CC-CEDICT (MDBG)', url: 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict', use: 'Reading-specific meanings, variant-form glosses and the pinyin syllable list. English glosses are adapted.', credits: ['CEDICT by Paul Denisowski and community contributors'], license: 'CC BY-SA 4.0', licenseUrl: CC('licenses/by-sa/4.0/') },
  ] },
  { id: 'structure', title: 'Character structure and strokes', entries: [
    { name: 'Make Me a Hanzi', url: 'https://github.com/skishore/makemeahanzi', use: 'Character breakdowns and stroke outlines.', license: 'LGPL (dictionary) · Arphic Public License (outlines)' },
    { name: 'Hanzi Writer and Hanzi Writer Data 2.0.1', url: 'https://hanziwriter.org', use: 'Stroke animation, tracing and the handwriting finder.', license: 'MIT (software) · Arphic Public License (outlines)' },
    { name: 'AnimCJK', url: 'https://github.com/parsimonhi/animCJK', use: 'Stroke outlines for radical forms missing from Hanzi Writer Data.', license: 'Arphic Public License' },
    { name: 'BabelStone IDS', url: 'https://www.babelstone.co.uk/CJK/IDS.HTML', use: 'Graphical breakdowns and graphical components.', license: 'Personal and commercial use permitted by the maintainer' },
    { name: 'cjklib', url: 'https://github.com/cburgmer/cjklib', use: 'Radical family forms and stroke names.', license: 'LGPL-3.0-or-later' },
    { name: 'cnchar-order 3.2.6', url: 'https://github.com/theajack/cnchar', use: 'Stroke order names.', license: 'MIT' },
  ] },
  { id: 'etymology', title: 'Etymology', entries: [
    { name: 'Etymological Dictionary of Han/Chinese Characters', url: 'https://github.com/conscientiousCode/Etymological-Dictionary-of-Han-Chinese-Characters-Database', use: 'Howell etymology notes.', credits: ['Copyright (c) 2024 Lawrence J. Howell', 'Parser and output: Copyright (c) 2024 Daniel B. Herman'], license: 'MIT', licenseUrl: HOWELL_LICENSES },
    { name: 'Shuowen Jiezi (Shuowen.org)', url: 'https://github.com/shuowenjiezi/shuowen', use: 'Shuowen Jiezi entries in Chinese.', credits: ['Copyright 2019 Shuowen.org'], license: 'Apache-2.0', licenseUrl: 'https://www.apache.org/licenses/LICENSE-2.0' },
  ] },
  { id: 'audio', title: 'Audio recordings', note: 'Recordings play unchanged, apart from the playback speed you choose.', entries: [
    { name: 'audio-cmn syllable recordings', url: 'https://github.com/hugolpz/audio-cmn', use: 'Single-syllable recordings on the Sound chart and character cards.', credits: ['Chen Wang 王琛, Hugo Lopez, Nicolas Vion'], license: 'CC BY-SA 3.0', licenseUrl: CC('licenses/by-sa/3.0/') },
    { name: 'Shtooka · cmn-caen-tan', url: 'https://github.com/hugolpz/audio-cmn', use: 'Most word recordings, Tone pairs and Tone changes.', credits: ['© 2009 Yue Tan', 'MP3 processing: Hugo Lopez and Nicolas Vion (audio-cmn)'], license: 'CC BY-SA 3.0 US', licenseUrl: CC('licenses/by-sa/3.0/us/') },
    { name: 'Shtooka · cmn-balm-congcong', url: 'http://shtooka.net', use: 'Word recordings.', credits: ['Congcong (傅琮琮)'], license: 'CC BY 3.0 US', licenseUrl: CC('licenses/by/3.0/us/') },
    { name: 'Shtooka · cmn-balm-hsk1', url: 'http://shtooka.net', use: 'Word recordings.', credits: ['Wei Gao'], license: 'CC BY 2.0 FR', licenseUrl: CC('licenses/by/2.0/fr/') },
    { name: 'Wikimedia Commons · Lingua Libre', url: 'https://lingualibre.org', use: 'Word recordings.', credits: ['Fake estate, Luilui6666, Jouketou, 雲角, Aa087159 and other contributors'], license: 'CC BY-SA 4.0', licenseUrl: CC('licenses/by-sa/4.0/') },
    { name: 'Wikimedia Commons · Lingua Libre (public domain)', url: 'https://lingualibre.org', use: 'Word recordings.', credits: ['CanonNi, Levi Highway and other contributors'], license: 'CC0', licenseUrl: CC('publicdomain/zero/1.0/') },
  ] },
  { id: 'sentences', title: 'Example sentences', entries: [
    { name: 'Tatoeba', url: 'https://tatoeba.org', use: 'Character example sentences. Each sentence keeps links to its own contributors in its source note; some are shortened or edited.', license: 'CC BY 2.0 FR', licenseUrl: CC('licenses/by/2.0/fr/') },
  ] },
  { id: 'frequency', title: 'Frequency lists', entries: [
    { name: 'Jun Da · Modern Chinese character frequency list (2004)', url: 'https://lingua.mtsu.edu/chinese-computing/statistics/char/download.php?Which=MO', use: 'Written ranks for characters, and the character-frequency basis for estimated component exposure and radical assignment ranks.', license: 'Research, teaching and learning only; commercial use needs Jun Da’s written permission' },
    { name: 'SUBTLEX-CH (2010)', url: 'https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch/overview.htm', use: 'SUBTLEX ranks for characters and words.', credits: ['Cai, Qing & Brysbaert, Marc (2010). SUBTLEX-CH: Chinese Word and Character Frequencies Based on Film Subtitles. PLOS ONE 5(6), e10729.'], license: 'Published for research use' },
    { name: 'Chipola (2025)', url: 'https://osf.io/mu7r2/', use: 'Chipola ranks for characters and words.', credits: ['Zhao, Ning & Lei, Lei (2025). Chipola: A Chinese Podcast Lexical Database for capturing spoken language nuances and predicting behavioral data. Behavior Research Methods 57, 166.'], license: 'No licence published by the authors' },
  ] },
  { id: 'fonts', title: 'Fonts', entries: [
    { name: 'LXGW WenKai TC, Noto Sans SC, Noto Serif SC', url: 'https://fonts.google.com', use: 'The three character styles.', license: 'SIL Open Font License 1.1', licenseUrl: 'https://openfontlicense.org' },
    { name: 'DM Sans, Lora', url: 'https://fonts.google.com', use: 'Interface text and headings.', license: 'SIL Open Font License 1.1', licenseUrl: 'https://openfontlicense.org' },
    { name: 'BabelStone Han PUA', url: 'https://www.babelstone.co.uk/Fonts/PUA.html', use: 'Graphical components that have no standard character.', license: 'See the font’s page for its terms' },
  ] },
];
