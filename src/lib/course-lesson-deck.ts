/**
 * Course-lesson custom flashcard collections (browser-safe, no React).
 *
 * Extracts recorded Vocabulary and/or Key expressions from one or more study
 * lessons so learners can practise them as a custom collection in Flashcards.
 * Every card comes strictly from recorded lesson items; audio attaches only an
 * exact-hanzi vocabulary recording when one exists (never inferred).
 */
import { loadLesson, type LessonDocument } from './lessons';
import type { FlashCard } from '@/components/tutor/flashcard-session';
import type { Word } from './mandarin';

export type LessonFlashcardContent = 'both' | 'vocabulary' | 'expressions';

export const LESSON_CONTENT_OPTIONS: { value: LessonFlashcardContent; label: string }[] = [
  { value: 'both', label: 'Both' },
  { value: 'vocabulary', label: 'Vocabulary' },
  { value: 'expressions', label: 'Key expressions' },
];

export const parseLessonContent = (value: unknown): LessonFlashcardContent =>
  value === 'vocabulary' || value === 'expressions' || value === 'both' ? value : 'both';

export const lessonContentLabel = (content: LessonFlashcardContent): string =>
  LESSON_CONTENT_OPTIONS.find(o => o.value === content)?.label ?? 'Both';

type RawLessonItem = { key: string; hanzi: string; pinyin: string; meaning: string };

function extractVocabularyItems(doc: LessonDocument): RawLessonItem[] {
  const items: RawLessonItem[] = [];
  // General lessons store vocabulary in 'study-vocabulary' or in named groups (weekdays, months…);
  // every review_set except 'key-expressions' is vocabulary.
  for (const block of doc.sections.blocks ?? []) {
    if (block.kind === 'review_set' && block.id !== 'key-expressions') {
      block.items.forEach((item, i) => {
        if (item.hanzi && item.meaning_en) {
          items.push({ key: item.expression_id ?? `vocab-${i}`, hanzi: item.hanzi, pinyin: item.pinyin, meaning: item.meaning_en });
        }
      });
    }
  }
  // Topic lessons (HSK 3.0) store vocabulary in topic.items.
  for (const item of doc.topic?.items ?? []) {
    if (item.hanzi && item.meaning_en) {
      items.push({ key: item.id, hanzi: item.hanzi, pinyin: item.pinyin, meaning: item.meaning_en });
    }
  }
  // Character/standard lessons store vocabulary in sections.vocabulary.items.
  for (const item of doc.sections.vocabulary?.items ?? []) {
    if (item.hanzi && item.meaning_en) {
      items.push({ key: item.id, hanzi: item.hanzi, pinyin: item.pinyin, meaning: item.meaning_en });
    }
  }
  return items;
}

function extractExpressionItems(doc: LessonDocument): RawLessonItem[] {
  const items: RawLessonItem[] = [];
  // General / Conversational Mandarin lessons store key expressions in a 'key-expressions' review_set.
  for (const block of doc.sections.blocks ?? []) {
    if (block.kind === 'review_set' && block.id === 'key-expressions') {
      block.items.forEach((item, i) => {
        if (item.hanzi && item.meaning_en) {
          items.push({ key: item.expression_id ?? `expr-${i}`, hanzi: item.hanzi, pinyin: item.pinyin, meaning: item.meaning_en });
        }
      });
    }
  }
  // Topic lessons: pattern examples serve as key expressions when present.
  for (const pattern of doc.topic?.plan?.patterns ?? []) {
    pattern.examples.forEach((ex, i) => {
      if (ex.hanzi && ex.english) {
        items.push({ key: `${pattern.id}-ex-${i}`, hanzi: ex.hanzi, pinyin: ex.pinyin, meaning: ex.english });
      }
    });
  }
  // Standard lessons: construction examples when present.
  for (const c of doc.sections.constructions?.items ?? []) {
    if (c.example?.hanzi && c.example.meaning_en) {
      items.push({ key: `constr-${c.id}`, hanzi: c.example.hanzi, pinyin: c.example.pinyin, meaning: c.example.meaning_en });
    }
  }
  return items;
}

/** Extract flashcards from one loaded LessonDocument, deduplicated by exact hanzi. */
export function extractLessonFlashcards(
  doc: LessonDocument,
  content: LessonFlashcardContent,
  vocabItems: readonly Word[] = [],
): FlashCard[] {
  const raw: RawLessonItem[] = [];
  if (content === 'vocabulary' || content === 'both') raw.push(...extractVocabularyItems(doc));
  if (content === 'expressions' || content === 'both') raw.push(...extractExpressionItems(doc));

  // Exact-hanzi audio lookup from recorded vocabulary entries.
  const audioByHanzi = new Map<string, Word['audio']>();
  for (const w of vocabItems) {
    if (w.audio && !audioByHanzi.has(w.hanzi)) audioByHanzi.set(w.hanzi, w.audio);
  }

  const seen = new Set<string>();
  const cards: FlashCard[] = [];
  for (const item of raw) {
    const key = item.hanzi.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const audio = audioByHanzi.get(key);
    cards.push({
      id: `lesson:${doc.summary.id}:${item.key}`,
      hanzi: item.hanzi,
      pinyin: item.pinyin,
      meaning: item.meaning,
      ...(audio ? { audio } : {}),
    });
  }
  return cards;
}

/** Load one or more lessons in parallel and build a deduplicated flashcard deck. */
export async function loadCourseLessonDeck(
  lessonIds: readonly string[],
  content: LessonFlashcardContent,
  vocabItems: readonly Word[] = [],
): Promise<FlashCard[]> {
  const docs = await Promise.all(lessonIds.map(id => loadLesson(id)));
  const seen = new Set<string>();
  const result: FlashCard[] = [];
  for (const doc of docs) {
    if (!doc) continue;
    for (const card of extractLessonFlashcards(doc, content, vocabItems)) {
      const key = card.hanzi.trim();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(card);
    }
  }
  return result;
}

/** Parse a comma-separated `lessons` URL parameter into unique non-empty IDs. */
export function parseLessonIdsParam(value: string | undefined): string[] {
  if (!value) return [];
  return [...new Set(value.split(',').map(s => s.trim()).filter(Boolean))];
}