/**
 * Printable study sheet for a bookmark collection: pure page layout, no DOM.
 *
 * Every entry is one fixed-height row (its texts are cropped to a line), so pages can be
 * filled deterministically: rows fill a column top to bottom, columns fill a page left to
 * right, and the practice sheet and its solution share the same pages and entry numbers —
 * number 17 on the practice sheet is answered by number 17 on the solution.
 */
import { PRACTICE_PAPER, type PracticePaper } from './practice-layout';

export type SheetEntry = { hanzi: string; pinyin: string; meaning: string };
export type SheetGroup = { label: string; entries: readonly SheetEntry[] };
export type SheetRow = { kind: 'heading'; label: string; count: number } | ({ kind: 'entry'; number: number } & SheetEntry);
export type SheetColumns = 1 | 2 | 3;
/** A page is its columns; a column is its rows. */
export type SheetPage = SheetRow[][];

/** Millimetres; the stylesheet draws with the same numbers (styles.css .collection-sheet-*). */
export const SHEET_MARGIN_MM = 12;
export const SHEET_HEADER_MM = 12;
export const SHEET_ROW_MM = 10;

/** Rows that fit under the page header. One millimetre is kept free, as on the handwriting
 * sheet, so a printer's rounding never pushes the last row onto an empty page. */
export function sheetRowsPerColumn(paper: PracticePaper): number {
  return Math.floor((PRACTICE_PAPER[paper].height - 1 - SHEET_MARGIN_MM * 2 - SHEET_HEADER_MM) / SHEET_ROW_MM);
}

/** Lay the groups out in reading order. A group heading takes one row and never ends a
 * column on its own; empty groups are left out. */
export function buildSheetPages(groups: readonly SheetGroup[], columns: SheetColumns, paper: PracticePaper): SheetPage[] {
  const perColumn = sheetRowsPerColumn(paper);
  const filled: SheetRow[][] = [];
  let column: SheetRow[] = [];
  let number = 0;
  const close = () => { if (column.length) { filled.push(column); column = []; } };
  for (const group of groups) {
    if (!group.entries.length) continue;
    if (column.length >= perColumn - 1) close();
    column.push({ kind: 'heading', label: group.label, count: group.entries.length });
    for (const entry of group.entries) {
      if (column.length >= perColumn) close();
      number += 1;
      column.push({ kind: 'entry', number, ...entry });
    }
  }
  close();
  const pages: SheetPage[] = [];
  for (let index = 0; index < filled.length; index += columns) pages.push(filled.slice(index, index + columns));
  return pages;
}
