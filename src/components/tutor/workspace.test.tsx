import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { getVocabularySummary, isVocabularyLoaded, words, type Word } from '@/lib/mandarin';
import { WorkspaceProvider, useWorkspace } from './workspace';

vi.mock('@/lib/catalog-store', () => ({ loadCatalog: () => Promise.resolve(), catalog: { version: 1 } }));
vi.mock('@/lib/mandarin', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/mandarin')>();
  return { ...actual, isVocabularyLoaded: vi.fn(() => true), getVocabularySummary: vi.fn(() => null) };
});
afterEach(() => { cleanup(); vi.mocked(isVocabularyLoaded).mockReturnValue(true); vi.mocked(getVocabularySummary).mockReturnValue(null); });

it('shows all 300 loaded records rather than the 20 Start seeds before all levels are loaded', async () => {
  const original = [...words];
  const loaded = original.filter(word => word.entry?.entryKind === 'word').slice(0, 300);
  expect(loaded).toHaveLength(300);
  vi.mocked(isVocabularyLoaded).mockReturnValue(false);
  vi.mocked(getVocabularySummary).mockReturnValue({ wordCount: original.length, phraseCount: 0, seedWords: loaded.slice(0, 20) });
  words.splice(0, words.length, ...loaded);
  let workspace: ReturnType<typeof useWorkspace> | undefined;
  function Probe() { workspace = useWorkspace(); return null; }
  try {
    await act(async () => { render(<WorkspaceProvider><Probe /></WorkspaceProvider>); });
    expect(workspace?.items).toHaveLength(300);
    expect(workspace?.items.map(word => word.id)).toEqual(loaded.map(word => word.id));
  } finally { words.splice(0, words.length, ...original); }
});

it('replaces a stale disputed 了 recording with the current exact import without losing session words', async () => {
  const index = words.findIndex(word => word.id === '4acf54bb-a35e-41cf-8844-51c11d4af89f');
  const original = words[index];
  if (!original) throw new Error('Missing neutral-tone 了');
  const stale: Word = { ...original, audio: { url: '/disputed-le.mp3', source: 'Disputed recording', license: 'Test' } };
  let workspace: ReturnType<typeof useWorkspace> | undefined;
  function Probe() { workspace = useWorkspace(); return null; }
  words[index] = stale;
  try {
    const view = render(<WorkspaceProvider><Probe /></WorkspaceProvider>);
    expect(workspace?.items.find(word => word.id === original.id)?.audio?.url).toBe('/disputed-le.mp3');
    const sessionWord = { ...original, id: 'session-word', hanzi: '测试' };
    await act(async () => { workspace?.addWord(sessionWord); });
    words[index] = original;
    view.rerender(<WorkspaceProvider><Probe /></WorkspaceProvider>);
    expect(workspace?.items.find(word => word.id === original.id)?.pinyin).toBe('le');
    expect(workspace?.items.find(word => word.id === original.id)?.audio).toEqual(original.audio);
    expect(workspace?.items.find(word => word.id === original.id)?.audio?.url).not.toBe('/disputed-le.mp3');
    expect(workspace?.items.find(word => word.id === sessionWord.id)).toEqual(sessionWord);
  } finally { words[index] = original; }
});