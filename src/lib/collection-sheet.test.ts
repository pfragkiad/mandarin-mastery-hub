import { describe, expect, it } from 'vitest';
import { buildSheetPages, sheetRowsPerColumn, type SheetGroup, type SheetRow } from './collection-sheet';

const entries = (count: number, prefix: string) => Array.from({ length: count }, (_, i) => ({ hanzi: `${prefix}${i + 1}`, pinyin: 'p', meaning: 'm' }));
const numbers = (rows: SheetRow[]) => rows.flatMap(row => row.kind === 'entry' ? [row.number] : []);

describe('collection study sheet layout', () => {
  it('fits 26 rows per column on A4 and 24 on Letter', () => {
    expect([sheetRowsPerColumn('A4'), sheetRowsPerColumn('Letter')]).toEqual([26, 24]);
  });

  it('fills 1, 2 or 3 columns per page in order, numbering entries across groups', () => {
    const groups: SheetGroup[] = [{ label: 'Words', entries: entries(30, 'w') }, { label: 'Empty', entries: [] }, { label: 'Characters', entries: entries(30, 'c') }];
    // 62 rows (2 headings + 60 entries) at 26 rows per column = 3 columns.
    expect(buildSheetPages(groups, 1, 'A4').map(page => page.length)).toEqual([1, 1, 1]);
    expect(buildSheetPages(groups, 2, 'A4').map(page => page.length)).toEqual([2, 1]);
    const [page] = buildSheetPages(groups, 3, 'A4');
    expect(buildSheetPages(groups, 3, 'A4')).toHaveLength(1);
    expect(page!.map(column => column.length)).toEqual([26, 26, 10]);
    expect(page![0]![0]).toEqual({ kind: 'heading', label: 'Words', count: 30 });
    expect(numbers(page!.flat())).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
    expect(page!.flat().filter(row => row.kind === 'heading').map(row => row.label)).toEqual(['Words', 'Characters']);
  });

  it('never leaves a group heading alone at the foot of a column', () => {
    const pages = buildSheetPages([{ label: 'Words', entries: entries(24, 'w') }, { label: 'Characters', entries: entries(2, 'c') }], 2, 'A4');
    expect(pages[0]!.map(column => column.length)).toEqual([25, 3]);
    expect(pages[0]![1]![0]).toMatchObject({ kind: 'heading', label: 'Characters' });
  });
});
