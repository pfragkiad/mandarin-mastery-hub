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
  return { grass, variant, flower };
});
vi.mock('@/lib/character-library', async original => ({
  ...await original<typeof import('@/lib/character-library')>(),
  libraryEntries: (kind: string) => kind === 'Components' ? [records.grass, records.variant] : [records.flower],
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
});