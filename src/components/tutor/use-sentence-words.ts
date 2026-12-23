import { useCallback, useMemo } from 'react';
import { vocabularyKind, type Word } from '@/lib/mandarin';
import { segmentLessonExpression, type SegmentGuard } from '@/lib/lesson-segments';
import { wordHskPill } from './word-identity-pills';
import { useWorkspace } from './workspace';

/**
 * The one shared words-first rule for recorded Chinese text (lesson lines and every
 * "In a phrase" example on detail cards), so grouping and navigation never drift.
 *
 * Returns `wordFor` (an exact, unique Vocabulary headword — one-character words too (owner-requested: 我's word entry carries HSK/lesson content, so it outranks the plain character), else null) and
 * `wordsFor` (per Array.from(text) index: the identified word the character sits in —
 * whole text first, else the words-first split of lesson-segments.ts — or null). `allowed`
 * is the recorded pinyin's word-boundary guard (pinyinWordGuard): callers that have the
 * line's pinyin pass it, so 看中文 read "kàn Zhōngwén" groups as 看 + 中文, never 看中 + 文.
 * Full sentences pass wholeFirst=false: a sentence recorded as its own phrase entry
 * (我有八本书。) still groups by the words inside it, not as one block.
 * Ambiguous headwords never match, so no identity is guessed; presentation only.
 */
export type SentenceWord = { hanzi: string; pinyin: string; meaning: string; search: { tab: 'word' | 'idiom' | 'phrase'; word: string }; audio: Word['audio']; hsk?: { label: string; title: string } | null };

/** Build every quick-card word context through one adapter. In particular, multi-character
 * words must retain the same recorded HSK pill as their library card and single-character
 * entries; callers must not reconstruct a partial HintWord and silently drop that identity. */
export function toSentenceWord(w: Word): SentenceWord {
  return { hanzi: w.hanzi, pinyin: w.pinyin, meaning: w.meaning, search: { tab: vocabularyKind(w), word: w.id }, audio: w.audio ?? null, hsk: wordHskPill(w) };
}

/** Headword lookups for one word list, built once and shared by every card, hint and sentence
 * that mounts (each used to rebuild both tables over the whole vocabulary on mount, which made
 * switching a card's form slow). A new list gets its own tables; old ones are collected. */
const headwordTables = new WeakMap<Word[], { unique: Map<string, Word | null>; all: Map<string, Word[]> }>();
function headwordTable(items: Word[]) {
  const hit = headwordTables.get(items);
  if (hit) return hit;
  const unique = new Map<string, Word | null>();
  const all = new Map<string, Word[]>();
  for (const w of items) {
    unique.set(w.hanzi, unique.has(w.hanzi) ? null : w);
    const list = all.get(w.hanzi);
    if (list) list.push(w);
    else all.set(w.hanzi, [w]);
  }
  const table = { unique, all };
  headwordTables.set(items, table);
  return table;
}

export function useSentenceWords() {
  const { items } = useWorkspace();
  const { unique: words, all: allByHanzi } = useMemo(() => headwordTable(items), [items]);
  const wordFor = useCallback((hanzi: string): SentenceWord | null => {
    const w = words.get(hanzi);
    return w ? toSentenceWord(w) : null;
  }, [words]);
  const wordsMatching = useCallback((hanzi: string): SentenceWord[] => {
    return (allByHanzi.get(hanzi) ?? []).map(toSentenceWord);
  }, [allByHanzi]);
  // `exclude` (optional): one headword never matched — a phrase's own heading is split into
  // the words it contains instead of matching itself as one block.
  // Recorded HSK level of a unique headword (unlevelled words count as least common): the
  // last tie-break between two equally sized readings of an ambiguous run.
  const levelFor = useCallback((hanzi: string) => Number(words.get(hanzi)?.level) || 99, [words]);
  const wordsFor = useCallback((text: string, wholeFirst = true, exclude?: string, allowed?: SegmentGuard): (SentenceWord | null)[] => {
    const whole = wholeFirst ? wordFor(text) : null;
    if (whole) return Array.from(text).map(() => whole);
    const out: (SentenceWord | null)[] = [];
    for (const seg of segmentLessonExpression(text, h => (h === exclude ? null : words.get(h)?.id ?? null), allowed, levelFor)) {
      const w = seg.kind === 'word' ? wordFor(seg.text) : null;
      for (const _ of Array.from(seg.text)) out.push(w);
    }
    return out;
  }, [wordFor, words, levelFor]);
  return { wordFor, wordsFor, wordsMatching };
}
