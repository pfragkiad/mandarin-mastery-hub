import { describe, expect, it } from 'vitest';
import { exampleListState, examplePage } from './example-pagination';

describe('Example pages', () => {
  const rows = Array.from({ length: 406 }, (_, index) => `record ${index + 1}`);
  it('defaults to five source-ordered records, replacing rather than accumulating pages', () => {
    expect(examplePage(rows, rows, '', 1).entries).toEqual(rows.slice(0, 5));
    expect(examplePage(rows, rows, '', 2).entries).toEqual(rows.slice(5, 10));
    expect(examplePage(rows, rows, '', 82)).toMatchObject({ entries: rows.slice(405), current: 82, pages: 82, total: 406, range: '406–406' });
  });
  it.each([10, 20] as const)('supports exactly %i examples per page', perPage => {
    expect(examplePage(rows, rows, '', 2, perPage).entries).toEqual(rows.slice(perPage, perPage * 2));
  });
  it('searches every record, including those outside the mounted page', () => {
    expect(examplePage(rows, rows, 'record 406', 1)).toMatchObject({ entries: ['record 406'], pages: 1, total: 1 });
  });
  it('clamps stale pages after filtering and handles no matches', () => {
    expect(examplePage(rows, rows, 'record 406', 41).current).toBe(1);
    expect(examplePage(rows, rows, 'absent', 41)).toMatchObject({ entries: [], current: 1, pages: 1, total: 0, range: '0' });
  });
  it('restores URL state only for the exact card and example kind', () => {
    const value = JSON.stringify({ key: 'Characters:对:phrase', page: 12, query: 'home' });
    expect(exampleListState(value, 'Characters:对:phrase')).toEqual({ page: 12, query: 'home', perPage: 5 });
    expect(exampleListState(value, 'Characters:对:idiom')).toEqual({ page: 1, query: '', perPage: 5 });
    expect(exampleListState(value, 'Characters:爱:phrase')).toEqual({ page: 1, query: '', perPage: 5 });
  });
});