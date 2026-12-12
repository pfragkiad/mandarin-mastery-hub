import { describe, expect, it } from 'vitest';
import { partitionLessonCards } from './lesson-fit-grid';

describe('lesson section association order', () => {
  it('puts associated entries first while preserving each group’s recorded order', () => {
    const entries = [
      { id: '对不起', associated: false }, { id: '请问', associated: true },
      { id: '你好吗', associated: false }, { id: '你好', associated: true },
    ];
    const { matched, unmatched } = partitionLessonCards(entries);
    expect(matched.map(entry => entry.id)).toEqual(['请问', '你好']);
    expect(unmatched.map(entry => entry.id)).toEqual(['对不起', '你好吗']);
    expect(entries.map(entry => entry.id)).toEqual(['对不起', '请问', '你好吗', '你好']);
  });
});