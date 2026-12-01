import { describe, expect, it } from 'vitest';
import { practiceGridIndex, practiceGridReturn, practiceGridSearch, type PracticeGrid } from './practice-grid';

const grid: PracticeGrid = { origin: '/vocabulary?level=HSK+1&sort=pinyin&page=1', pageSize: 2,
  records: [{ id: 'de', hanzi: '地' }, { id: 'di', hanzi: '地' }, { id: 'word3', hanzi: '大家' }] };
describe('Practice navigation from a grid', () => {
  it('follows the exact filtered record order, including duplicate headwords', () => {
    expect(practiceGridIndex(grid, 'di')).toBe(1);
    expect(practiceGridIndex(grid, 'missing')).toBe(-1);
    expect(practiceGridIndex(null, 'di')).toBe(-1);
  });
  it('keeps Recall mode and the exact family-qualified variant when stepping', () => {
    expect(practiceGridSearch({ id: 'form96', hanzi: '王', family: 96, variant: '96-2' }, 'grid1', 'recall'))
      .toEqual({ grid: 'grid1', record: 'form96', mode: 'recall', character: '王', family: 96, variant: '96-2' });
    expect(practiceGridSearch({ id: 'stroke1', hanzi: '㇐', stroke: '㇐' }, 'grid1', 'trace'))
      .toEqual({ grid: 'grid1', record: 'stroke1', mode: 'trace', stroke: '㇐' });
  });
  it('returns to the current card page with the original filters and order', () => {
    expect(practiceGridReturn(grid, 2)).toBe('/vocabulary?level=HSK+1&sort=pinyin&page=2');
  });
});