import type { PracticeMode } from './practice-mode';

/** A session snapshot of the actual filtered grid, not a second filtering engine.
 * Exact IDs distinguish duplicate headwords and family-qualified radical forms. */
export type PracticeGridRecord = {
  id: string; hanzi: string; character?: string; stroke?: string;
  family?: number; variant?: string;
};
export type PracticeGrid = { origin: string; pageSize: number; records: PracticeGridRecord[] };
const snapshots = new Map<string, PracticeGrid>();
export function savePracticeGrid(grid: PracticeGrid): string {
  const key = crypto.randomUUID();
  snapshots.set(key, grid);
  try { sessionStorage.setItem(`tutor-practice-grid:${key}`, JSON.stringify(grid)); } catch { /* In-memory navigation remains available. */ }
  return key;
}
export function loadPracticeGrid(key: string): PracticeGrid | null {
  const cached = snapshots.get(key);
  if (cached) return cached;
  try {
    const raw = sessionStorage.getItem(`tutor-practice-grid:${key}`);
    if (!raw) return null;
    const value = JSON.parse(raw) as PracticeGrid;
    if (typeof value.origin !== 'string' || !Number.isInteger(value.pageSize) || value.pageSize < 1 || !Array.isArray(value.records) || !value.records.every(r => typeof r.id === 'string' && typeof r.hanzi === 'string')) return null;
    snapshots.set(key, value);
    return value;
  } catch { return null; }
}
/** Only exact record IDs locate a neighbour; never match by a shared spelling. */
export function practiceGridIndex(grid: PracticeGrid | null, record: string | undefined): number {
  return grid && record ? grid.records.findIndex(r => r.id === record) : -1;
}
export function practiceGridSearch(record: PracticeGridRecord, grid: string, mode: PracticeMode) {
  return { grid, record: record.id, mode,
    ...(record.stroke ? { stroke: record.stroke } : { character: record.character ?? record.hanzi }),
    ...(record.family ? { family: record.family } : {}),
    ...(record.variant ? { variant: record.variant } : {}) };
}
/** Return to the current record's page without losing applied filters or sort. */
export function practiceGridReturn(grid: PracticeGrid, index: number): string {
  const url = new URL(grid.origin, 'http://x');
  url.searchParams.delete('id'); url.searchParams.delete('word'); url.searchParams.delete('variant');
  url.searchParams.set('page', String(Math.floor(index / grid.pageSize) + 1));
  return `${url.pathname}${url.search}`;
}