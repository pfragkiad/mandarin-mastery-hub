import { vocabularyKind, type Word } from './mandarin';
import { pinyinNumbered } from './pinyin-tones';
import { recordedWordForms } from './word-forms';

/** Exact multi-character vocabulary word lookup for inline meaning references
 * (e.g. "see 恆星系|恒星系[heng2 xing1 xi4]" or "abbr. for 统一发票").
 * Only explicit entryKind='word' records qualify; ambiguous or unmatched
 * references fail closed so no target is ever guessed. */
export type MeaningWordIndex = Map<string, Word[]>;

const indexCache = new WeakMap<readonly Word[], MeaningWordIndex>();
const MULTI_HANZI = /[\p{Script=Han}]{2,}/u;
const WORD_REF_PATTERN = /[\p{Script=Han}]{2,}(?:\s*[|/]\s*[\p{Script=Han}]{2,})*/gu;

export const hasMeaningWordCandidate = (text: string): boolean => MULTI_HANZI.test(text);

export function buildMeaningWordIndex(words: readonly Word[]): MeaningWordIndex {
  const cached = indexCache.get(words);
  if (cached) return cached;
  const index: MeaningWordIndex = new Map();
  for (const word of words) {
    if (vocabularyKind(word) !== 'word') continue;
    for (const form of recordedWordForms(word)) {
      if (Array.from(form).length < 2) continue;
      const bucket = index.get(form);
      if (!bucket) index.set(form, [word]);
      else if (!bucket.some(existing => existing.id === word.id)) bucket.push(word);
    }
  }
  indexCache.set(words, index);
  return index;
}

function matchesReading(word: Word, reading: string): boolean {
  const expected = pinyinNumbered(reading);
  if (!expected || !word.pinyin) return false;
  return word.pinyin.split('/').some(part => pinyinNumbered(part.trim()) === expected);
}

/** Resolve one written form or a script pair (e.g. ['恆星系', '恒星系']) to a single
 * recorded Vocabulary word. Every form in a pair must agree on the same word ID;
 * when an explicit reading is present, the word's recorded reading must match too. */
export function resolveMeaningWord(index: MeaningWordIndex, forms: readonly string[], reading?: string): Word | null {
  if (!forms.length) return null;
  let candidates: Word[] | null = null;
  for (const raw of forms) {
    const form = raw.trim();
    if (Array.from(form).length < 2) return null;
    const matches = index.get(form);
    if (!matches?.length) return null;
    if (!candidates) candidates = matches;
    else {
      const ids = new Set(matches.map(item => item.id));
      candidates = candidates.filter(item => ids.has(item.id));
      if (!candidates.length) return null;
    }
  }
  if (!candidates?.length) return null;
  if (reading) {
    const byReading = candidates.filter(word => matchesReading(word, reading));
    return byReading.length === 1 ? byReading[0]! : null;
  }
  return candidates.length === 1 ? candidates[0]! : null;
}

export type MeaningWordSegment = { text: string; word?: Word };

/** Split a plain meaning text chunk into plain runs and unambiguous word links.
 * `trailingReading`, when present, belongs only to a Hanzi reference at the very
 * end of `text` (immediately before the next MeaningReading token). */
export function meaningWordSegments(text: string, index: MeaningWordIndex | null, trailingReading?: string): MeaningWordSegment[] {
  if (!index || !hasMeaningWordCandidate(text)) return text ? [{ text }] : [];
  const segments: MeaningWordSegment[] = [];
  let start = 0;
  for (const match of text.matchAll(WORD_REF_PATTERN)) {
    const offset = match.index;
    if (offset === undefined) continue;
    const end = offset + match[0].length;
    const atEnd = /^\s*$/.test(text.slice(end));
    const forms = match[0].split(/\s*[|/]\s*/u);
    const word = resolveMeaningWord(index, forms, atEnd ? trailingReading : undefined);
    if (!word) continue;
    if (offset > start) segments.push({ text: text.slice(start, offset) });
    segments.push({ text: match[0], word });
    start = end;
  }
  if (start < text.length) segments.push({ text: text.slice(start) });
  return segments;
}