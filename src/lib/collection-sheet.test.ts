import { describe, expect, it } from 'vitest';
import { buildSheetPages, maskSheetAnswer, selectSheetEntries, sheetRowsPerColumn, type SheetGroup, type SheetRow } from './collection-sheet';

const entries = (count: number, prefix: string) => Array.from({ length: count }, (_, i) => ({ hanzi: `${prefix}${i + 1}`, pinyin: 'p', meaning: 'm' }));
const numbers = (rows: SheetRow[]) => rows.flatMap(row => row.kind === 'entry' ? [row.number] : []);

describe('collection study sheet layout', () => {
  it('allows at most 15 standard entries per column and repaginates for double-size tiles', () => {
    expect([sheetRowsPerColumn('A4'), sheetRowsPerColumn('Letter')]).toEqual([15, 15]);
    expect([sheetRowsPerColumn('A4', 2), sheetRowsPerColumn('Letter', 2)]).toEqual([8, 7]);
    const groups: SheetGroup[] = [{ label: 'Words', entries: entries(18, 'w') }];
    expect(buildSheetPages(groups, 1, 'A4', 2).map(page => page[0]!.length)).toEqual([8, 8, 2]);
  });

  it('replaces every answer character in a practice translation with a square', () => {
    expect(maskSheetAnswer('会', 'meeting; association (noun sense of 会)')).toBe('meeting; association (noun sense of □)');
    expect(maskSheetAnswer('他们', '他们 means they; 他 appears here too; unrelated 你 stays')).toBe('□□ means they; □ appears here too; unrelated 你 stays');
    expect(maskSheetAnswer('一', 'one; first')).toBe('one; first');
  });

  it('fits normal ×1.5 rows on each paper with continuous numbering', () => {
    expect([sheetRowsPerColumn('A4', 1.5), sheetRowsPerColumn('Letter', 1.5)]).toEqual([10, 10]);
    const groups: SheetGroup[] = [{ label: 'Words', entries: entries(23, 'w') }];
    const pages = buildSheetPages(groups, 2, 'A4', 1.5);
    expect(pages.map(page => page.map(column => column.length))).toEqual([[10, 10], [3]]);
    expect(numbers(pages.flat(2))).toEqual(Array.from({ length: 23 }, (_, i) => i + 1));
  });

  it('fills 1, 2 or 3 columns per page in order, numbering entries across groups', () => {
    const groups: SheetGroup[] = [{ label: 'Words', entries: entries(30, 'w') }, { label: 'Empty', entries: [] }, { label: 'Characters', entries: entries(30, 'c') }];
    expect(buildSheetPages(groups, 1, 'A4').map(page => page.length)).toEqual([1, 1, 1, 1]);
    expect(buildSheetPages(groups, 2, 'A4').map(page => page.length)).toEqual([2, 2]);
    const pages = buildSheetPages(groups, 3, 'A4');
    expect(pages.map(page => page.map(column => column.length))).toEqual([[15, 15, 15], [15]]);
    expect(numbers(pages.flat(2))).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
  });

  it('continues across types without headings or a column break', () => {
    const pages = buildSheetPages([{ label: 'Words', entries: entries(14, 'w') }, { label: 'Characters', entries: entries(2, 'c') }], 2, 'Letter');
    expect(pages[0]!.map(column => column.length)).toEqual([15, 1]);
    expect(pages[0]![0]![14]).toMatchObject({ kind: 'entry', hanzi: 'c1', number: 15 });
    expect(pages[0]![1]![0]).toMatchObject({ kind: 'entry', hanzi: 'c2', number: 16 });
  });

  it('prints every entry in collection order unless shuffled or limited', () => {
    const groups: SheetGroup[] = [{ label: 'Words', entries: entries(3, 'w') }, { label: 'Characters', entries: entries(2, 'c') }];
    const hanzi = (seed: number | null, limit: number | null) => selectSheetEntries(groups, seed, limit).map(entry => entry.hanzi);
    expect(hanzi(null, null)).toEqual(['w1', 'w2', 'w3', 'c1', 'c2']);
    expect(hanzi(null, 2)).toEqual(['w1', 'w2']);
    expect(hanzi(null, 0)).toHaveLength(5);
    expect(hanzi(null, 99)).toHaveLength(5);
  });

  it('shuffles every entry once, repeatably per seed, and samples a limited number', () => {
    const groups: SheetGroup[] = [{ label: 'Words', entries: entries(40, 'w') }];
    const hanzi = (seed: number | null, limit: number | null) => selectSheetEntries(groups, seed, limit).map(entry => entry.hanzi);
    const ordered = hanzi(null, null);
    const shuffled = hanzi(7, null);
    expect(shuffled).not.toEqual(ordered);
    expect([...shuffled].sort()).toEqual([...ordered].sort());
    expect(hanzi(7, null)).toEqual(shuffled);
    expect(hanzi(8, null)).not.toEqual(shuffled);
    expect(hanzi(7, 10)).toEqual(shuffled.slice(0, 10));
    expect(groups[0]!.entries.map(entry => entry.hanzi)).toEqual(ordered);
  });
});
