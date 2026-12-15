import { referenceCatalog, rowSearchText, type ReferenceKind, type RowSearchText } from './character-library';
import { includeScript, type CharacterScript } from './learning-preferences';
import { vocabularyKind, type Word } from './mandarin';
import { usageRank, type RankSource } from './usage-frequency';
import { cardReadingSplit } from './glyph-presentation';
import { glyphMeaning } from './vocabulary-meaning';
import { pinyinReadingMatches } from './pinyin-tones';
import { normalizeHanziWhitespace } from './hanzi-whitespace';

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Global search scans every word and catalogue row on each keystroke, so the
// normalized free text of each record is cached per record object (a WeakMap,
// so replaced or hydrated rows simply get fresh entries). Reference text uses
// the same reviewed-reading adapter as the Glyphs library.
const wordText = new WeakMap<Word, { source: string; hanziPinyinMeaning: string; all: string; hanzi: string; meaning: string; meaningWords: string[] }>();
const wordSearchText = (w: Word) => {
  let text = wordText.get(w);
  // Session edits may replace a word's fields, so rebuild if the source text changed.
  if (!text || text.source !== `${w.hanzi}\u0000${w.pinyin}\u0000${w.meaning}\u0000${w.translation}`) {
    const meaning = normalize(w.meaning);
    text = { source: `${w.hanzi}\u0000${w.pinyin}\u0000${w.meaning}\u0000${w.translation}`, hanziPinyinMeaning: normalize(`${w.hanzi} ${w.pinyin} ${w.meaning}`), all: normalize(`${w.hanzi} ${w.pinyin} ${w.meaning} ${w.translation}`), hanzi: normalize(w.hanzi), meaning, meaningWords: meaning.split(/[^a-z]+/) };
    wordText.set(w, text);
  }
  return text;
};
export type SearchHit =
  | { kind: 'Word'; word: Word }
  | { kind: ReferenceKind; hanzi: string; pinyin: string; meaning: string; note: string; script?: CharacterScript; readingSplit?: { reading: string; meaning: string }[]; /** Search everything row for this exact secondary reading (secondary-reading-results.ts). */ matchedReading?: string };

// Pinyin search modes shared with the library filters: 'pinyin' restricts the
// query to readings, 'exact' additionally requires the whole reading to match
// (tone numbers like `shi4` count as fourth-tone shi via pinyinReadingMatches).
export type GlobalPinyinMode = 'any' | 'pinyin' | 'exact';
// The Start page search adds two narrower modes: 'english' matches only recorded
// meanings, and 'hanzi' (chosen automatically when the query contains a hanzi)
// matches only written forms — never readings or translations.
export type SearchMode = GlobalPinyinMode | 'english' | 'hanzi';

// Han script covers characters, Kangxi and supplementary radical forms; CJK Strokes
// (U+31C0–U+31EF) are Common script but are written forms too.
const HANZI = /[\p{Script=Han}\u31C0-\u31EF]/u;
export const containsHanzi = (query: string) => HANZI.test(query);

/** Start page rule: a lone Latin letter matches thousands of records and is never
 * searched; any hanzi (even one) is a real search. */
export const isSearchableQuery = (query: string) => {
  const trimmed = query.trim();
  return trimmed !== '' && (containsHanzi(trimmed) || [...trimmed].length >= 2);
};

/** The Start page's effective mode: hanzi input always searches written forms,
 * otherwise the Pinyin/English toggle (with Exact under Pinyin) decides. */
export const startSearchMode = (query: string, language: 'pinyin' | 'english', exact: boolean): SearchMode =>
  containsHanzi(query) ? 'hanzi' : language === 'english' ? 'english' : exact ? 'exact' : 'pinyin';

/** `phrases` (default on) lists phrases and idioms after everything else; `wordRank` supplies a
 * word's recorded spoken frequency rank (lower = more frequent) once that lazy table is loaded.
 * Characters use their selected spoken source, then Written; components/radicals have Written only. */
export type SearchOptions = { phrases?: boolean; wordRank?: (word: Word) => number | null; characterRankSource?: RankSource };

/**
 * Result order (owner rule): how a record matched decides first, frequency second.
 *   0 the written form is exactly the query · 1 a whole reading is the query (wei → wéi, wèi) or
 *   the written form contains it · 2 a reading contains it (wei → wēixìn) · 3 a whole word of the
 *   translation · 4 inside the translation · 5 other text (example sentence, source note).
 * Within one step words precede glyphs. Words order by lower recorded HSK level, then spoken
 * frequency; characters by spoken then Written rank; components/radicals by Written exposure.
 * Unlevelled/unranked records stay last in source order. Phrases and idioms follow everything else.
 */
export function searchAll(items: Word[], query: string, includeTraditional = false, limit = 20, pinyinMode: SearchMode = 'any', options: SearchOptions = {}): SearchHit[] {
  query = normalizeHanziWhitespace(query);
  const q = normalize(query.trim());
  if (!q) return [];
  // In pinyin modes the hanzi/meaning free text is dropped so only readings decide.
  const written = query.trim();
  // A query holding hanzi matches written forms only (the glyph and its sourced radical
  // identity glyphs), never the source note, whose "· 干 radical" text would otherwise make
  // every character filed under 干 (年, 平, 幸…) look like a match for 干.
  const hanQuery = /\p{Script=Han}/u.test(written);
  const wordMatch = pinyinMode === 'any'
    ? (w: Word) => wordSearchText(w).all.includes(q) || pinyinReadingMatches(w.pinyin, query, false)
    : pinyinMode === 'hanzi' ? (w: Word) => w.hanzi.includes(written)
    // English: the word's own recorded meaning only, not its example sentence translation.
    : pinyinMode === 'english' ? (w: Word) => wordSearchText(w).meaning.includes(q)
    : (w: Word) => pinyinReadingMatches(w.pinyin, query, pinyinMode === 'exact');
  const wordHits: SearchHit[] = items
    // Keep free-text discovery while sharing tone-number matching with library filters.
    .filter(w => includeScript(w.script, includeTraditional) && wordMatch(w))
    .map(word => ({ kind: 'Word' as const, word }));
  const wordTier = (word: Word) => {
    const text = wordSearchText(word);
    if (text.hanzi === q) return 0;
    if (hanQuery) return word.hanzi.includes(written) ? 1 : 5;
    if (pinyinMode !== 'english' && pinyinReadingMatches(word.pinyin, query, true)) return 1;
    if (pinyinMode !== 'english' && pinyinReadingMatches(word.pinyin, query, false)) return 2;
    return text.meaningWords.includes(q) ? 3 : text.meaning.includes(q) ? 4 : 5;
  };
  const refTier = (row: (typeof referenceCatalog)[number]['entries'][number]) => {
    const [hanzi, pinyin, meaning, note] = row;
    const text = rowSearchText(row, hanzi, pinyin, meaning, note);
    if (hanzi === written) return 0;
    if (hanQuery) return text.written.includes(written) ? 1 : 5;
    if (pinyinMode !== 'english' && text.readings.some(reading => pinyinReadingMatches(reading, query, true))) return 1;
    if (pinyinMode !== 'english' && (text.normalizedPinyin.includes(q) || text.readings.some(reading => pinyinReadingMatches(reading, query, false)))) return 2;
    return text.meaning.split(/[^a-z]+/).includes(q) ? 3 : text.meaning.includes(q) ? 4 : 5;
  };
  // Mirror the library filters: 'any' keeps loose tone-number reading matches on
  // top of free text; 'pinyin' matches readings loosely; 'exact' whole readings only.
  // Hanzi mode also accepts the row's sourced radical search glyphs (e.g. 氵 for
  // radical 85), the same identities free-text search already uses.
  const refMatch = (text: RowSearchText) =>
    pinyinMode === 'hanzi' ? text.written.includes(written)
    : pinyinMode === 'english' ? text.meaning.includes(q)
    : pinyinMode === 'any'
      ? text.normalizedPinyin.includes(q) || text.readings.some(reading => pinyinReadingMatches(reading, query, false))
      : text.readings.some(reading => pinyinReadingMatches(reading, query, pinyinMode === 'exact'));
  const refHits: { hit: SearchHit; tier: number }[] = referenceCatalog.flatMap(({ kind, entries }) =>
    entries
      // Free-text fields belong only to unrestricted search; Pinyin/Exact must
      // not admit translation or source-note matches for reference entries.
      .filter(row => { const [hanzi, pinyin, meaning, note, script] = row; if (!includeScript(script, includeTraditional)) return false; const text = rowSearchText(row, hanzi, pinyin, meaning, note); return refMatch(text) || (pinyinMode === 'any' && (hanQuery ? text.written.includes(written) : text.text.includes(q))); })
      .map(row => { const [hanzi, pinyin, meaning, note, script] = row; const readingSplit = cardReadingSplit(hanzi, pinyin, meaning); return { tier: refTier(row), hit: { kind, hanzi, pinyin, meaning: glyphMeaning(kind, hanzi, pinyin, meaning), note, ...(script ? { script } : {}), ...(readingSplit ? { readingSplit } : {}) } }; }),
  );
  // Glyph kinds compare their recorded numeric ranks rather than catalogue group order.
  // Only Characters have spoken sources; components/radicals keep their Written exposure rank.
  const rank = (hit: SearchHit, source: RankSource = 'written'): number => {
    if (hit.kind === 'Word') return Infinity;
    const kind = hit.kind === 'Character' ? 'Characters' : hit.kind === 'Component' ? 'Components' : 'Radicals';
    const kangxiIndex = hit.kind === 'Radical' ? Number(hit.note.match(/\bRadical #(\d+)\b/i)?.[1]) : undefined;
    return usageRank({ id: `${kind}:${hit.hanzi}`, hanzi: hit.hanzi, ...(kangxiIndex !== undefined ? { kangxiIndex } : {}) }, kind, includeTraditional, source) ?? Infinity;
  };
  const isWord = (hit: SearchHit): hit is Extract<SearchHit, { kind: 'Word' }> => hit.kind === 'Word' && vocabularyKind(hit.word) === 'word';
  const wordFrequency = (word: Word) => options.wordRank?.(word) ?? Infinity;
  const spokenSource: RankSource = options.characterRankSource === 'chipola' ? 'chipola' : 'subtlex';
  const hskLevel = (hit: SearchHit) => hit.kind === 'Word' ? hit.word.entry?.hskLevel ?? Infinity : Infinity;
  const spokenRank = (hit: SearchHit) => hit.kind === 'Word' ? wordFrequency(hit.word) : rank(hit, spokenSource);
  const writtenRank = (hit: SearchHit) => hit.kind === 'Word' ? Infinity : rank(hit);
  // Infinity - Infinity is NaN, so rank and unlevelled comparisons use an explicit ordering.
  const order = (a: number, b: number) => a === b ? 0 : a < b ? -1 : 1;
  // Match step remains the outer rule. Words then precede glyphs; lower HSK levels lead each
  // word group, followed by higher spoken frequency and finally Written frequency. Stable ties
  // retain source order, and no missing level or rank is inferred from another record.
  const ordered = [
    ...wordHits.filter(isWord).map(hit => ({ hit, tier: wordTier(hit.word) })),
    ...refHits,
  ].map(item => ({ ...item, hsk: hskLevel(item.hit), spoken: spokenRank(item.hit), written: writtenRank(item.hit) }))
  .sort((a, b) => a.tier - b.tier
      || Number(a.hit.kind !== 'Word') - Number(b.hit.kind !== 'Word')
      || order(a.hsk, b.hsk)
      || order(a.spoken, b.spoken)
      || order(a.written, b.written)
  ).map(({ hit }) => hit);
  const phraseHits = wordHits.flatMap(hit => hit.kind === 'Word' && vocabularyKind(hit.word) !== 'word' ? [hit] : []);
  const phrases = options.phrases === false ? [] : phraseHits
    .sort((a, b) => wordTier(a.word) - wordTier(b.word) || order(hskLevel(a), hskLevel(b)));
  return [...ordered, ...phrases].slice(0, limit);
}
