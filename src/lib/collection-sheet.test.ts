import { describe, expect, it } from 'vitest';
import { buildSheetPages, sheetRowsPerColumn, type SheetGroup, type SheetRow } from './collection-sheet';

const entries = (count: number, prefix: string) => Array.from({ length: count }, (_, i) => ({ hanzi: `${prefix}${i + 1}`, pinyin: 'p', meaning: 'm' }));
const numbers = (rows: SheetRow[]) => rows.flatMap(row => row.kind === 'entry' ? [row.number] : []);

describe('collection study sheet layout', () => {
  it('allows at most 15 entries per column on both paper sizes', () => {
    expect([sheetRowsPerColumn('A4'), sheetRowsPerColumn('Letter')]).toEqual([15, 15]);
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
});
