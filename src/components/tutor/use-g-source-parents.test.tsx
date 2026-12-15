// Grouped card availability includes exact displayed variants, while details
// remain exact-form scoped and duplicate parent records retain one identity.
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LibraryEntry } from '@/lib/character-library';
import { useGSourceParents } from './glyph-usage';

const records = vi.hoisted(() => {
  const grass = { id: 'Components:艸', hanzi: '艸', pinyin: 'cǎo', meaning: 'grass', note: '' } as LibraryEntry;
  const variant = { ...grass, id: 'Components:艹', hanzi: '艹' };
  const flower = { ...grass, id: 'Characters:花', hanzi: '花' };
  const zhuo = { id: 'Components:卓', hanzi: '卓', pinyin: 'zhuó', meaning: 'profound', note: '' } as LibraryEntry;
  const table = {
    id: 'Characters:桌', hanzi: '桌', pinyin: 'zhuō', meaning: 'table', note: '',
    decomposition: { root: { glyph: '⿱', position: 'root', children: [{ glyph: '卓', position: 'top' }, { glyph: '木', position: 'bottom' }] }, source: 'recorded', status: 'recorded' },
  } as LibraryEntry;
  return { grass, variant, flower, zhuo, table };
});
vi.mock('@/lib/character-library', async original => ({
  ...await original<typeof import('@/lib/character-library')>(),
  libraryEntries: (kind: string) => kind === 'Components' ? [records.grass, records.variant, records.zhuo] : [records.flower, records.table],
}));
vi.mock('@/lib/glyph-usage', async original => ({
  ...await original<typeof import('@/lib/glyph-usage')>(),
  glyphParentCharactersGSource: vi.fn(async (entry: LibraryEntry) => entry.hanzi === '艹' ? [records.flower] : []),
}));

describe('grouped component example availability', () => {
  it('finds the grass variant’s recorded parent when the main form has none', async () => {
    const { result } = renderHook(() => useGSourceParents(records.grass, 'Components', true, 0, ['艸', '艹']));
    await waitFor(() => expect(result.current?.map(row => row.id)).toEqual(['Characters:花']));
  });
  it('keeps a main-form detail empty rather than borrowing its variant’s examples', async () => {
    const { result } = renderHook(() => useGSourceParents(records.grass, 'Components', true, 0));
    await waitFor(() => expect(result.current).toEqual([]));
  });
  it('includes characters whose Hanzi decomposition contains the component (e.g. 卓 in 桌)', async () => {
    const { result } = renderHook(() => useGSourceParents(records.zhuo, 'Components', true, 0));
    await waitFor(() => expect(result.current?.map(row => row.id)).toEqual(['Characters:桌']));
  });
});