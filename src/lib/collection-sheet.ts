/**
 * Printable study sheet for a bookmark collection: pure page layout, no DOM.
 *
 * Every entry is one fixed-height row (pinyin is one line, meanings at most two), so pages can be
 * filled deterministically: rows fill a column top to bottom, columns fill a page left to
 * right, and the practice sheet and its solution share the same pages and entry numbers —
 * number 17 on the practice sheet is answered by number 17 on the solution.
 */
import { PRACTICE_PAPER, type PracticePaper } from './practice-layout';

export type SheetEntry = { hanzi: string; pinyin: string; meaning: string };
export type SheetGroup = { label: string; entries: readonly SheetEntry[] };
export type SheetRow = { kind: 'entry'; number: number } & SheetEntry;
export type SheetColumns = 1 | 2 | 3;
/** A page is its columns; a column is its rows. */
export type SheetPage = SheetRow[][];

/** Millimetres; the stylesheet draws with the same numbers (styles.css .collection-sheet-*). */
export const SHEET_MARGIN_MM = 12;
export const SHEET_HEADER_MM = 12;
export const SHEET_ROW_MM = 16;

/** Rows that fit under the page header. One millimetre is kept free, as on the handwriting
 * sheet, so a printer's rounding never pushes the last row onto an empty page. */
export function sheetRowsPerColumn(paper: PracticePaper): number {
  return Math.min(15, Math.floor((PRACTICE_PAPER[paper].height - 1 - SHEET_MARGIN_MM * 2 - SHEET_HEADER_MM) / SHEET_ROW_MM));
}

/** Flatten record types into one numbered sheet, retaining their entry order without
 * headings or forced breaks. Larger writing rows hold at most 15 entries per column. */
export function buildSheetPages(groups: readonly SheetGroup[], columns: SheetColumns, paper: PracticePaper): SheetPage[] {
  const perColumn = sheetRowsPerColumn(paper);
  const filled: SheetRow[][] = [];
  let column: SheetRow[] = [];
  let number = 0;
  const close = () => { if (column.length) { filled.push(column); column = []; } };
  for (const group of groups) {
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

/** Small seeded generator (mulberry32): one seed always gives the same order, so the practice
 * sheet, its solution, the preview and the print all agree until Shuffle picks a new seed. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Which entries a sheet prints: the whole collection in its own order, or — after Shuffle —
 * a seeded random order (Fisher–Yates), then at most `limit` of them. A limit with a shuffle
 * is therefore a random sample; a limit alone keeps the first entries. `limit` null, or a
 * number that is not a positive whole count, prints everything. Entries are never changed. */
export function selectSheetEntries(groups: readonly SheetGroup[], seed: number | null, limit: number | null): SheetEntry[] {
  const all = groups.flatMap(group => group.entries);
  if (seed !== null) {
    const random = seededRandom(seed);
    for (let index = all.length - 1; index > 0; index -= 1) {
      const other = Math.floor(random() * (index + 1));
      const moved = all[index]!;
      all[index] = all[other]!;
      all[other] = moved;
    }
  }
  return limit !== null && Number.isInteger(limit) && limit > 0 ? all.slice(0, limit) : all;
}
