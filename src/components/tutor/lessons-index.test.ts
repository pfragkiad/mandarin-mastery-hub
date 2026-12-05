// The course note's (i) text must name every level the course's own sections record, so a
// six-level course never reads as a two-level one. Pure copy helpers — no rendering.
import { describe, expect, it } from 'vitest';
import { courses } from '@/lib/lesson-curricula';
import { courseCaveat, levelRun } from './lessons-index';

describe('course caveat levels', () => {
  const hsk = courses.find(c => c.id === 'hsk3-2025')!;
  const conversational = courses.find(c => c.id === 'conversational-mandarin')!;

  it('names every recorded level of the HSK 3.0 Levels 1–6 course', () => {
    expect(hsk.sections.map(s => s.level)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(courseCaveat(hsk)).toBe('A suggested order for learning the Level 1–6 words. It is not an official HSK sequence.');
  });

  it('never repeats the two-level wording', () => {
    expect(courseCaveat(hsk)).not.toContain('Level 1 and 2');
  });

  it('keeps the generic caveat for a non-HSK course', () => {
    expect(courseCaveat(conversational)).toBe('A suggested order. Lessons can be opened in any order.');
  });

  it('reads recorded levels as a range, one number, a gapped list or nothing', () => {
    expect(levelRun([6, 5, 4, 3, 2, 1])).toBe('1–6');
    expect(levelRun([3])).toBe('3');
    expect(levelRun([1, 2, 5])).toBe('1, 2 and 5');
    expect(levelRun([])).toBe('');
  });
});
