import type { MatchedMeaning } from './reviewed-translation-senses';
import { referenceCatalog, rowSearchText, type ReferenceKind, type RowSearchText } from './character-library';
import { includeScript, type CharacterScript } from './learning-preferences';
import { vocabularyKind, type Word } from './mandarin';
import { usageRank, type RankSource } from './usage-frequency';
import { cardReadingSplit } from './glyph-presentation';
import { glyphMeaning } from './vocabulary-meaning';
import { pinyinReadingMatches } from './pinyin-tones';
import { normalizeHanziWhitespace } from './hanzi-whitespace';
import { primaryReading, readingMeaning } from './catalog-store';
import { secondaryReadingMatches, secondaryMeaningMatch } from './secondary-reading-results';
import { hanziPronunciationSearch, pronunciationTier } from './hanzi-pronunciation-search';
import { recordedWordForms } from './word-forms';

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Global search scans every word and catalogue row on each keystroke, so the
// normalized free text of each record is cached per record object (a WeakMap,
// so replaced or hydrated rows simply get fresh entries). Reference text uses
// the same reviewed-reading adapter as the Glyphs library.
const wordText = new WeakMap<Word, { source: string; hanziPinyinMeaning: string; all: string; hanzi: string; meaning: string; meaningWords: string[] }>();
const wordSearchText = (w: Word) => {
  let text = wordText.get(w);
  const forms = recordedWordForms(w).join(' ');
  const readings = [w, ...(w.groupedSources ?? [])].map(source => source.pinyin).join(' ');
  const meanings = [w, ...(w.groupedSources ?? [])].map(source => source.meaning).join('; ');
  const source = `${forms}\u0000${readings}\u0000${meanings}\u0000${w.translation}`;
  // Session edits may replace a word's fields, so rebuild if the source text changed.
  if (!text || text.source !== source) {
    const meaning = normalize(meanings);
    text = { source, hanziPinyinMeaning: normalize(`${forms} ${readings} ${meanings}`), all: normalize(`${forms} ${readings} ${meanings} ${w.translation}`), hanzi: normalize(w.hanzi), meaning, meaningWords: meaning.split(/[^a-z]+/) };
    wordText.set(w, text);
  }
  return text;
};
export type SearchHit =
  | { kind: 'Word'; word: Word }
  | { kind: ReferenceKind; hanzi: string; pinyin: string; meaning: string; note: string; script?: CharacterScript; readingSplit?: { reading: string; meaning: string }[]; /** Search everything row for this exact secondary reading (secondary-reading-results.ts). */ matchedReading?: string; matchedMeaning?: MatchedMeaning };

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

/** The switch inside every reading-capable search box: no choice is Auto. */
export type SearchChoice = 'pinyin' | 'exact' | 'english';
/** Effective mode of a search box: hanzi input always searches written forms; otherwise
 * the chosen Pinyin / Exact / EN mode, or Auto ('any': readings first, then meanings). */
export const startSearchMode = (query: string, choice?: SearchChoice): SearchMode =>
  containsHanzi(query) ? 'hanzi' : choice ?? 'any';

/** `phrases` (default on) lists phrases and idioms after everything else; `wordRank` supplies a
 * word's recorded spoken frequency rank (lower = more frequent) once that lazy table is loaded.
 * Characters use their selected spoken source, then Written; components/radicals have Written only. */
export type SearchOptions = { phrases?: boolean; wordRank?: (word: Word) => number | null; characterRankSource?: RankSource;
  /** Search everything: a character matched through a secondary reading lists one row per matching
   * reading (matchedReading), each ordered by its own match step instead of beside the primary row. */
  splitReadings?: boolean };

// --- Match steps (owner rule, 2026-12-17) -------------------------------------------------
// A meaning is read as separate senses. Parenthesised or bracketed text (labels shown as pills,
// such as "(Numeral)", and side remarks) is set aside, so "six" equals the sense of
// "(Numeral) six"; that set-aside text is only searched in the last group of steps.
type Senses = { plain: string[]; plainText: string; plainWords: Set<string>; paren: string[]; parenText: string; parenWords: Set<string> };
const senseCache = new Map<string, Senses>();
const trimSense = (value: string) => value.replace(/\s+/g, ' ').trim().replace(/^(?:to|a|an|the)\s+/, '').replace(/[.!?]+$/, '').trim();
const senseList = (value: string) => value.split(/[;,/]/).map(trimSense).filter(Boolean);
const wordSet = (value: string) => new Set(value.split(/[^a-z0-9]+/).filter(Boolean));
function meaningSenses(meaning: string): Senses {
  let made = senseCache.get(meaning);
  if (!made) {
    const inside: string[] = [];
    const plainText = normalize(meaning).replace(/\(([^()]*)\)|\[([^\][]*)\]/g, (_all, round?: string, square?: string) => { inside.push(round ?? square ?? ''); return ' '; });
    const parenText = inside.join(' ; ');
    made = { plain: senseList(plainText), plainText, plainWords: wordSet(plainText), paren: senseList(parenText), parenText, parenWords: wordSet(parenText) };
    senseCache.set(meaning, made);
  }
  return made;
}
/** Steps inside one reading: 0 the query is its first meaning · 1 it is another whole meaning ·
 * 2 the whole reading · 3 part of the reading · 4 a whole word of a meaning · 5 inside a meaning.
 * Secondary readings add SECONDARY; matches found only in parenthesised text add PARENTHESISED. */
const SECONDARY = 10, PARENTHESISED = 20, OTHER_TEXT = 40, WRITTEN_FORM = -1;
function meaningStep(meaning: string, q: string): number | null {
  if (!meaning) return null;
  const senses = meaningSenses(meaning);
  const sense = trimSense(q) || q;
  if (senses.plain[0] === sense) return 0;
  if (senses.plain.includes(sense)) return 1;
  if (senses.plainWords.has(q)) return 4;
  if (senses.plainText.includes(q)) return 5;
  if (senses.paren.includes(sense)) return PARENTHESISED + 1;
  if (senses.parenWords.has(q)) return PARENTHESISED + 4;
  if (senses.parenText.includes(q)) return PARENTHESISED + 5;
  return null;
}
// Auto order (owner rule, 2027-01-01): exact matches lead (a whole reading, then a whole meaning),
// partial ones follow in the same reading-then-meaning order ("six" → 六 before sīxiǎng). The
// original step stays as the last key, keeping primary readings ahead of secondary ones, and
// text found only in parentheses counts as partial.
const AUTO_OTHER = 90000;
const autoRank = (field: 0 | 1, partial: boolean, step: number) => (partial ? 10000 : 0) + field * 1000 + step;
const meaningPartial = (step: number) => step % 10 > 1 || step >= PARENTHESISED;
const lowest = (...steps: (number | null | undefined)[]) => steps.reduce<number | null>((best, step) => step == null ? best : best == null || step < best ? step : best, null);

/**
 * Result order (owner rule, 2026-12-17): how a record matched decides first, frequency second.
 *   The exact written form leads. Then, for the primary reading: the query is exactly one of its
 *   meanings (first meaning before the others; "six" → 六) · a whole reading (wei → wéi, wèi) ·
 *   part of a reading (wei → wēixìn) · the rest of its meanings (whole word, then inside one).
 *   The same four steps follow for secondary readings, then both groups again for matches found
 *   only inside parenthesised text, and finally other text (example sentence, source note).
 * Within one step words precede glyphs. Words order by lower recorded HSK level, then spoken
 * frequency; characters by spoken then Written rank; components/radicals by Written exposure.
 * Unlevelled/unranked records stay last in source order. Phrases and idioms follow everything else.
 */
export function searchAll(items: Word[], query: string, includeTraditional = false, limit = 20, pinyinMode: SearchMode = 'any', options: SearchOptions = {}): SearchHit[] {
  query = normalizeHanziWhitespace(query);
  const q = normalize(query.trim());
  if (!q) return [];
  const pronunciation = hanziPronunciationSearch(query, pinyinMode === 'pinyin' || pinyinMode === 'exact', items);
  if (pronunciation) {
    // Reuse the exact-reading search and its per-reading cards/ranks. Only the typed form
    // receives containing-word expansion; a homophone never expands to its containing words.
    const writtenHits = searchAll(items, pronunciation.written, includeTraditional, Infinity, 'hanzi', options)
      .filter(hit => hit.kind === 'Word' ? recordedWordForms(hit.word).some(form => form.includes(pronunciation.written)) : hit.hanzi.includes(pronunciation.written));
    const soundHits = pronunciation.readings.flatMap(reading => searchAll(items, reading, includeTraditional, Infinity, 'exact', options));
    const seen = new Set<string>();
    return [...writtenHits, ...soundHits].filter(hit => {
      const key = hit.kind === 'Word' ? `Word:${hit.word.id}` : `${hit.kind}:${hit.hanzi}:${hit.matchedReading ?? ''}`;
      if (seen.has(key)) return false;
      seen.add(key); return true;
    }).sort((a, b) => pronunciationTier(pronunciation, a.kind === 'Word' ? a.word : a) - pronunciationTier(pronunciation, b.kind === 'Word' ? b.word : b)).slice(0, limit);
  }
  // In pinyin modes the hanzi/meaning free text is dropped so only readings decide.
  const written = query.trim();
  // A query holding hanzi matches written forms only (the glyph and its sourced radical
  // identity glyphs), never the source note, whose "· 干 radical" text would otherwise make
  // every character filed under 干 (年, 平, 幸…) look like a match for 干.
  const hanQuery = /\p{Script=Han}/u.test(written);
  const wordMatch = pinyinMode === 'any'
    ? (w: Word) => wordSearchText(w).all.includes(q) || [w, ...(w.groupedSources ?? [])].some(source => pinyinReadingMatches(source.pinyin, query, false))
    : pinyinMode === 'hanzi' ? (w: Word) => recordedWordForms(w).some(form => form.includes(written))
    // English: the word's own recorded meaning only, not its example sentence translation.
    : pinyinMode === 'english' ? (w: Word) => wordSearchText(w).meaning.includes(q)
    : (w: Word) => [w, ...(w.groupedSources ?? [])].some(source => pinyinReadingMatches(source.pinyin, query, pinyinMode === 'exact'));
  const wordHits: SearchHit[] = items
    // Keep free-text discovery while sharing tone-number matching with library filters.
    .filter(w => includeScript(w.script, includeTraditional) && wordMatch(w))
    .map(word => ({ kind: 'Word' as const, word }));
  const allowMeaning = pinyinMode === 'any' || pinyinMode === 'english';
  // Auto ('any') ranks with autoRank; text outside readings and meanings always comes last.
  const auto = pinyinMode === 'any';
  const OTHER = auto ? AUTO_OTHER : OTHER_TEXT;
  const allowPinyin = pinyinMode !== 'english' && pinyinMode !== 'hanzi';
  /** Best step of one reading (or reading group) with its own meaning text. */
  const scopeStep = (readings: string[], meaning: string, offset: number): number | null => {
    const reading = !allowPinyin ? null
      : readings.some(item => pinyinReadingMatches(item, query, true)) ? 2
      : readings.some(item => pinyinReadingMatches(item, query, false)) || normalize(readings.join(' / ')).includes(q) ? 3 : null;
    const sense = allowMeaning ? meaningStep(meaning, q) : null;
    if (auto) return lowest(reading == null ? null : autoRank(0, reading === 3, reading + offset), sense == null ? null : autoRank(1, meaningPartial(sense), sense + offset));
    const step = lowest(reading, sense);
    return step == null ? null : step + offset;
  };
  const wordTier = (word: Word) => {
    if (recordedWordForms(word).some(form => normalize(form) === q)) return WRITTEN_FORM;
    if (hanQuery) return recordedWordForms(word).some(form => form.includes(written)) ? 0 : OTHER;
    return lowest(scopeStep([word.pinyin], word.meaning, 0),
      ...(word.groupedSources ?? []).map(source => scopeStep([source.pinyin], source.meaning, SECONDARY))) ?? OTHER;
  };
  type RefRow = (typeof referenceCatalog)[number]['entries'][number];
  /** Steps of a glyph row per reading. Only a designated primary reading splits the readings;
   * only validated per-reading meanings are assigned to a reading, never the combined line. */
  const refSteps = (kind: ReferenceKind, row: RefRow) => {
    const [hanzi, pinyin, meaning, note] = row;
    const text = rowSearchText(row, hanzi, pinyin, meaning, note);
    if (hanzi === written) return { primary: WRITTEN_FORM, secondary: new Map<string, number>(), rest: OTHER };
    if (hanQuery) return { primary: text.written.includes(written) ? 0 : OTHER, secondary: new Map<string, number>(), rest: OTHER };
    const readings = text.readings.map(reading => reading.normalize('NFC'));
    const designated = primaryReading(hanzi)?.normalize('NFC');
    const main = designated && readings.includes(designated) ? designated : undefined;
    const primary = scopeStep(main ? [main] : readings, (main ? readingMeaning(hanzi, main) : undefined) ?? glyphMeaning(kind, hanzi, pinyin, meaning), 0);
    const secondary = new Map<string, number>();
    if (main) for (const reading of readings) {
      if (reading === main) continue;
      const step = scopeStep([reading], readingMeaning(hanzi, reading) ?? '', SECONDARY);
      if (step != null) secondary.set(reading, step);
    }
    // Meaning text not bound to one reading (the combined source line) ranks with the remaining meanings.
    const rest = allowMeaning && text.meaning.includes(q) ? (auto ? autoRank(1, true, SECONDARY + 5) : SECONDARY + 5) : OTHER;
    return { primary, secondary, rest };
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
      .flatMap(row => {
        const [hanzi, pinyin, meaning, note, script] = row;
        const readingSplit = cardReadingSplit(hanzi, pinyin, meaning);
        const hit = { kind, hanzi, pinyin, meaning: glyphMeaning(kind, hanzi, pinyin, meaning), note, ...(script ? { script } : {}), ...(readingSplit ? { readingSplit } : {}) };
        const steps = refSteps(kind, row);
        const split = options.splitReadings && kind === 'Character' && pinyinMode !== 'hanzi' ? secondaryReadingMatches(hanzi, pinyin, query, pinyinMode) : undefined;
        if (!split?.secondary.length) return [{ hit, tier: lowest(steps.primary, ...steps.secondary.values(), steps.rest) ?? OTHER }];
        // One row per matching secondary reading, each placed by its own step; the ordinary row
        // stays only when the primary reading (or its meaning) matched too.
        return [
          ...(split.primary ? [{ hit, tier: lowest(steps.primary, steps.rest) ?? OTHER }] : []),
          ...split.secondary.map(reading => ({ hit: { ...hit, matchedReading: reading }, tier: steps.secondary.get(reading) ?? steps.rest })),
        ];
      }),
  );
  // Exact sense selection is independent of secondary-reading classification.
  for (const result of refHits) if (result.hit.kind === 'Character') {
    const hit = result.hit;
    const meaning = secondaryMeaningMatch(hit.hanzi, hit.matchedReading ?? primaryReading(hit.hanzi) ?? '', query, pinyinMode === 'hanzi' ? 'pinyin' : pinyinMode);
    if (meaning) result.hit = { ...hit, matchedMeaning: meaning };
  }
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

/** Library grid order (owner rule, 2027-01-01): exact matches precede partial ones in every
 * mode — the typed written form, a whole reading, a whole meaning — and Auto lists reading
 * matches before meaning matches within each. Records that matched another way (linked record) stay last. */
export function searchMatchRank(mode: SearchMode, query: string, forms: readonly string[], readings: readonly string[], meanings: readonly string[]): number {
  const written = normalizeHanziWhitespace(query).trim();
  const q = normalize(written);
  if (!q) return 0;
  if (mode === 'hanzi' || containsHanzi(written)) return forms.includes(written) ? 0 : 1;
  const reading = mode === 'english' ? null
    : readings.some(item => pinyinReadingMatches(item, query, true)) ? autoRank(0, false, 0)
    : readings.some(item => pinyinReadingMatches(item, query, false)) ? autoRank(0, true, 0) : null;
  const sense = mode === 'pinyin' || mode === 'exact' ? null : lowest(...meanings.map(meaning => meaningStep(meaning, q)));
  return lowest(reading, sense == null ? null : autoRank(1, meaningPartial(sense), sense)) ?? AUTO_OTHER;
}
/** Glyph rows: a secondary-reading card ranks by its own reading and meaning. */
export const glyphMatchRank = (mode: SearchMode, query: string, entry: { hanzi: string; pinyin: string; meaning: string; note?: string | undefined; matchedReading?: string | undefined }): number =>
  searchMatchRank(mode, query, [entry.hanzi],
    entry.matchedReading ? [entry.matchedReading] : rowSearchText(entry, entry.hanzi, entry.pinyin, entry.meaning, entry.note ?? '').readings,
    [entry.matchedReading ? readingMeaning(entry.hanzi, entry.matchedReading) ?? '' : entry.meaning]);
/** Stable: records of one rank keep the order of the chosen sort. */
export function orderBySearchMatch<T extends object>(entries: readonly T[], query: string, rank: (entry: T) => number): T[] {
  if (!query.trim()) return entries as T[];
  const ranks = new Map(entries.map(entry => [entry, rank(entry)]));
  return [...entries].sort((a, b) => (ranks.get(a) ?? 0) - (ranks.get(b) ?? 0));
}
