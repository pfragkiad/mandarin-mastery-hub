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
  const gao = { id: 'Characters:杲', hanzi: '杲', pinyin: 'gǎo', meaning: 'bright sun', note: '' } as LibraryEntry;
  const zhuoCharacter = { ...zhuo, id: 'Characters:卓' } as LibraryEntry;
  const wood = { id: 'Components:木', hanzi: '木', pinyin: 'mù', meaning: 'wood', note: '' } as LibraryEntry;
  const woodCharacter = { ...wood, id: 'Characters:木' } as LibraryEntry;
  const table = {
    id: 'Characters:桌', hanzi: '桌', pinyin: 'zhuō', meaning: 'table', note: '',
    decomposition: { root: { glyph: '⿱', position: 'root', children: [{ glyph: '卓', position: 'top' }, { glyph: '木', position: 'bottom' }] }, source: 'recorded', status: 'recorded' },
  } as LibraryEntry;
  return { grass, variant, flower, zhuo, zhuoCharacter, wood, woodCharacter, gao, table };
});
vi.mock('@/lib/character-library', async original => ({
  ...await original<typeof import('@/lib/character-library')>(),
  libraryEntries: (kind: string) => kind === 'Components' ? [records.grass, records.variant, records.zhuo, records.wood] : [records.flower, records.table, records.gao],
}));
vi.mock('@/lib/glyph-usage', async original => ({
  ...await original<typeof import('@/lib/glyph-usage')>(),
  glyphParentCharactersGSource: vi.fn(async (entry: LibraryEntry) => entry.hanzi === '艹' ? [records.flower] : entry.hanzi === '杲' || entry.hanzi === '木' ? [records.table] : []),
}));

describe('recorded parent-character availability', () => {
  it('finds the grass variant’s recorded parent when the main form has none', async () => {
    const { result } = renderHook(() => useGSourceParents(records.grass, 'Components', true, 0, ['艸', '艹']));
    await waitFor(() => expect(result.current?.map(row => row.id)).toEqual(['Characters:花']));
  });
  it('keeps a main-form detail empty rather than borrowing its variant’s examples', async () => {
    const { result } = renderHook(() => useGSourceParents(records.grass, 'Components', true, 0));
    await waitFor(() => expect(result.current).toEqual([]));
  });
  it('includes characters whose Hanzi decomposition contains the component (卓 in 桌)', async () => {
    const { result } = renderHook(() => useGSourceParents(records.zhuo, 'Components', true, 0));
    await waitFor(() => expect(result.current?.map(row => row.id)).toEqual(['Characters:桌']));
  });
  it('gives a Characters record its BabelStone parent (杲 in 桌)', async () => {
    const { result } = renderHook(() => useGSourceParents(records.gao, 'Characters', true, 0));
    await waitFor(() => expect(result.current?.map(row => row.id)).toEqual(['Characters:桌']));
  });
  it('does not duplicate a component’s Hanzi parents onto its Characters record', async () => {
    const { result } = renderHook(() => useGSourceParents(records.zhuoCharacter, 'Characters', true, 0));
    await waitFor(() => expect(result.current).toEqual([]));
  });
  it('excludes 木’s BabelStone parents already covered by its exact Component record', async () => {
    const { result } = renderHook(() => useGSourceParents(records.woodCharacter, 'Characters', true, 0));
    await waitFor(() => expect(result.current).toEqual([]));
  });
  it('retains 木’s parents on the Component record, deduplicated across both sources', async () => {
    const { result } = renderHook(() => useGSourceParents(records.wood, 'Components', true, 0));
    await waitFor(() => expect(result.current?.map(row => row.id)).toEqual(['Characters:桌']));
  });
});