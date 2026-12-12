import { describe, expect, it } from 'vitest';
import { partitionLessonCards } from './lesson-fit-grid';

describe('lesson section association order', () => {
  it('sorts associated cards by frequency rank, with stable ties and unranked last', () => {
    const entries = [
      { id: 'unmatched-1', associated: false, rank: 1 },
      { id: '请问', associated: true, rank: 2411 },
      { id: 'unranked-1', associated: true, rank: null },
      { id: '谢谢', associated: true, rank: 85 },
      { id: 'same-rank', associated: true, rank: 85 },
      { id: '你好', associated: true, rank: 2021 },
      { id: 'unmatched-2', associated: false, rank: 2 },
      { id: 'unranked-2', associated: true, rank: null },
    ];
    const { matched, unmatched } = partitionLessonCards(entries);
    expect(matched.map(entry => entry.id)).toEqual(['谢谢', 'same-rank', '你好', '请问', 'unranked-1', 'unranked-2']);
    expect(unmatched.map(entry => entry.id)).toEqual(['unmatched-1', 'unmatched-2']);
    expect(entries[1]?.id).toBe('请问');
  });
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