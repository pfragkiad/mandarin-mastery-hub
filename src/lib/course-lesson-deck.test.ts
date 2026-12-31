import { describe, expect, it } from 'vitest';
import { extractLessonFlashcards, loadCourseLessonDeck, parseLessonContent, parseLessonIdsParam } from './course-lesson-deck';
import { loadLesson } from './lessons';

describe('course-lesson-deck', () => {
  it('extracts vocabulary, key expressions, or both from a Conversational Mandarin lesson', async () => {
    const doc = await loadLesson('convm-asking-directions');
    expect(doc).not.toBeNull();
    const vocab = extractLessonFlashcards(doc!, 'vocabulary');
    const expr = extractLessonFlashcards(doc!, 'expressions');
    const both = extractLessonFlashcards(doc!, 'both');

    expect(vocab.length).toBeGreaterThan(0);
    expect(expr.length).toBeGreaterThan(0);
    expect(both.length).toBeGreaterThanOrEqual(Math.max(vocab.length, expr.length));
    expect(both.length).toBeLessThanOrEqual(vocab.length + expr.length);
    expect(vocab[0]?.id).toMatch(/^lesson:convm-asking-directions:/);
    expect(vocab[0]?.hanzi).toBeTruthy();
    expect(vocab[0]?.pinyin).toBeTruthy();
    expect(vocab[0]?.meaning).toBeTruthy();
  });

  it('collects every named word group of a general lesson, apart from its key expressions', async () => {
    const doc = (await loadLesson('grammar-time-and-dates'))!;
    const vocab = extractLessonFlashcards(doc, 'vocabulary').map(c => c.hanzi);
    const expr = extractLessonFlashcards(doc, 'expressions').map(c => c.hanzi);
    expect(vocab).toEqual(expect.arrayContaining(['两点半', '星期一', '星期天', '十二月', '后年']));
    expect(expr).toContain('今天几月几号？');
    expect(vocab).not.toContain('今天几月几号？');
  });

  it('deduplicates cards across multiple lessons', async () => {
    const deck = await loadCourseLessonDeck(['convm-asking-directions', 'convm-asking-directions'], 'vocabulary');
    const uniqueHanzi = new Set(deck.map(c => c.hanzi));
    expect(deck.length).toBe(uniqueHanzi.size);
  });

  it('parses content mode and comma-separated lesson IDs safely', () => {
    expect(parseLessonContent('vocabulary')).toBe('vocabulary');
    expect(parseLessonContent('expressions')).toBe('expressions');
    expect(parseLessonContent('unknown')).toBe('both');
    expect(parseLessonIdsParam('a,b,a, ')).toEqual(['a', 'b']);
    expect(parseLessonIdsParam(undefined)).toEqual([]);
  });
});