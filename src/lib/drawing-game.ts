import { filterLibrary, type LibraryEntry } from './character-library';
import { kindRankSource } from './usage-frequency';
import { matchesLevel, matchesTopic, partOfSpeechList, vocabularyKind, type Word } from './mandarin';
import { includeScript } from './learning-preferences';
import { ALL_SUBTOPICS, inSubtopic } from './vocabulary-subtopics';
import { lessonCourseIds, lessonDeckIds } from './flashcard-lessons';
import { defaultWordRankSource, parseWordRankSource, parseWordUsageFilter, wordFrequencyStore, wordRank, wordRankMatches } from './word-frequency';
import { strokeOutlineMissing } from './stroke-availability';

import type { DrawingSearch } from './drawing-search';
export { drawingKinds, drawingSearch } from './drawing-search';
export type { DrawingKind, DrawingSearch } from './drawing-search';

export type DrawingCard = LibraryEntry & { word?: Word; characterIndex?: number };
export type DrawingResult = 'correct' | 'guided' | 'passed' | 'unavailable';

function drawingLessonIds(search: DrawingSearch, items: readonly Word[] = []) {
  const kind = search.kind ?? 'Characters';
  if (kind !== 'Characters' && kind !== 'Words') return undefined;
  if (search.lesson) return lessonDeckIds(search.lesson, kind, items);
  return search.course ? lessonCourseIds(search.course, kind, items) : undefined;
}

/** Use actual recorded clues, explicit script flags and the library's corpus frequency groups. */
export function drawingPool(entries: LibraryEntry[], search: DrawingSearch, includeTraditional: boolean, savedIds?: readonly string[], /** Preferences default rank source, used when `search.rank` is absent. */ defaultRank?: unknown) {
  const filtered = search.kind !== 'Words';
  const inLesson = drawingLessonIds(search);
  return filterLibrary(entries, '', filtered ? search.strokes : '', false, includeTraditional, search.kind === 'Words' ? undefined : search.usage, search.saved ? savedIds : undefined, false, false, search.usageUpTo === '1', search.strokesUpTo === '1', kindRankSource(search.kind ?? 'Characters', search.rank ?? defaultRank))
    .filter(entry => (!inLesson || inLesson.has(entry.id)) && Array.from(entry.hanzi).length === 1 && !strokeOutlineMissing(entry.hanzi) && entry.pinyin.trim() && entry.meaning.trim());
}

const wordCharacters = (word: Word) => Array.from(word.hanzi).flatMap((hanzi, index) => /\p{Unified_Ideograph}/u.test(hanzi) && !strokeOutlineMissing(hanzi) ? [{ hanzi, index }] : []);

/** Mask the target even from accessible labels; pinyin comes from exact word tokens only. */
export function drawingWordClues(card: DrawingCard) {
  if (!card.word) return [];
  const tokens = card.word.entry?.tokens ?? [];
  const aligned = tokens.map(token => token.text).join('') === card.word.hanzi;
  const readings = aligned ? tokens.flatMap(token => Array.from(token.text).map(() => Array.from(token.text).length === 1 ? token.pinyin ?? '' : '')) : [];
  return Array.from(card.word.hanzi).map((glyph, index) => ({
    glyph: index === card.characterIndex ? '' : glyph,
    pinyin: readings[index] ?? '', selected: index === card.characterIndex, index,
  }));
}

/** Keep words and exact vocabulary IDs; sample words first, then character occurrences. */
export function drawingWordPool(items: Word[], search: DrawingSearch, includeTraditional: boolean, savedIds?: readonly string[], /** Preferences default word rank source, used when `search.rank` is absent. */ defaultWordRank?: unknown): DrawingCard[] {
  const inLesson = drawingLessonIds({ ...search, kind: 'Words' }, items);
  const wordUsage = parseWordUsageFilter(search.usage);
  const wordSource = parseWordRankSource(search.rank, defaultWordRankSource(defaultWordRank));
  return items.filter(word => vocabularyKind(word) === 'word' && includeScript(word.script, includeTraditional)
    && (!search.saved || (savedIds ?? []).includes(word.id))
    && (!inLesson || inLesson.has(word.id))
    && (!wordUsage || !wordFrequencyStore.loaded || wordRankMatches(wordRank(word, wordSource), wordUsage, search.usageUpTo === '1'))
    && matchesTopic(word, search.collection || '') && inSubtopic(word, search.subtopic || ALL_SUBTOPICS)
    && matchesLevel(word.level, search.level)
    && (!search.pos || partOfSpeechList(word).includes(search.pos))
    && word.pinyin.trim() && word.meaning.trim() && wordCharacters(word).length > 0)
    .map(word => ({ id: word.id, hanzi: wordCharacters(word)[0]?.hanzi ?? '', pinyin: word.pinyin, meaning: word.meaning, note: '', word }));
}

export function shuffledDrawingDeck(entries: DrawingCard[], size = 10): DrawingCard[] {
  const deck = [...entries];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = deck[i]; const b = deck[j];
    if (a && b) { deck[i] = b; deck[j] = a; }
  }
  return deck.slice(0, size).map(card => {
    if (!card.word || card.characterIndex !== undefined) return card;
    const characters = wordCharacters(card.word);
    const selected = characters[Math.floor(Math.random() * characters.length)];
    return selected ? { ...card, hanzi: selected.hanzi, characterIndex: selected.index } : card;
  });
}
