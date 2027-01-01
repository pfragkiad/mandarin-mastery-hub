import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { getVocabularySearchWords, getVocabularySummary, isSentencePhrasesLoaded, isVocabularyLoaded, loadSentencePhrases, loadVocabularySearchIndex, words, type Word } from '@/lib/mandarin';
import { loadCatalog, loadCatalogMetadata, catalog } from '@/lib/catalog-store';
import { usageOrder } from '@/lib/usage-frequency';
import { defaultPreferences } from '@/lib/learning-preferences';
import { useLibraryMinimal } from './library-minimal';
import { WorkspaceProvider, useWorkspace } from './workspace';
import { COLLECTIONS_STORAGE_KEY, DEFAULT_COLLECTION_ID, restoreCollections, storedCollections, toggleCollectionItem } from '@/lib/collections';

vi.mock('@/lib/catalog-store', () => ({ loadCatalog: vi.fn(async () => {}), loadCatalogMetadata: vi.fn(async () => {}), catalog: { version: 1 } }));
vi.mock('@/lib/mandarin', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/mandarin')>();
  return {
    ...actual,
    isVocabularyLoaded: vi.fn(() => true),
    isSentencePhrasesLoaded: vi.fn(() => true),
    getVocabularySummary: vi.fn(() => null),
    getVocabularySearchWords: vi.fn(() => null),
    loadVocabularySearchIndex: vi.fn(async () => []),
    loadSentencePhrases: vi.fn(async () => []),
  };
});
afterEach(() => {
  cleanup();
  vi.mocked(isVocabularyLoaded).mockReturnValue(true);
  vi.mocked(isSentencePhrasesLoaded).mockReturnValue(true);
  vi.mocked(getVocabularySummary).mockReturnValue(null);
  vi.mocked(getVocabularySearchWords).mockReturnValue(null);
  vi.mocked(loadVocabularySearchIndex).mockReset().mockResolvedValue([]);
  vi.mocked(loadSentencePhrases).mockReset().mockResolvedValue([]);
});

it('keeps an old grouped bookmark resolvable and removes its exact stored ID when unsaved', async () => {
  const oldId = 'cee686f7-916e-5da4-b551-04c4b231d405';
  const primaryId = '344de6da-967d-4b73-be0e-4c50afb60628';
  const previous = localStorage.getItem(COLLECTIONS_STORAGE_KEY);
  const stored = toggleCollectionItem(restoreCollections(null), DEFAULT_COLLECTION_ID, oldId);
  localStorage.setItem(COLLECTIONS_STORAGE_KEY, JSON.stringify(storedCollections(stored)));
  let workspace: ReturnType<typeof useWorkspace> | undefined;
  function Probe() { workspace = useWorkspace(); return null; }
  try {
    await act(async () => { render(<WorkspaceProvider><Probe/></WorkspaceProvider>); });
    expect(workspace?.saved).toContain(primaryId);
    expect(workspace?.bookmarkCollections[0]?.itemIds).toContain(oldId);
    await act(async () => { workspace?.toggleSaved(primaryId); });
    expect(workspace?.saved).not.toContain(primaryId);
    expect(workspace?.bookmarkCollections[0]?.itemIds).not.toContain(oldId);
  } finally {
    if (previous === null) localStorage.removeItem(COLLECTIONS_STORAGE_KEY);
    else localStorage.setItem(COLLECTIONS_STORAGE_KEY, previous);
  }
});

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

it('keeps compact sentence results until the separately loaded live phrases are ready', async () => {
  const original = [...words];
  const phrases = original.filter(word => word.id.startsWith('sentence-'));
  const compact = phrases[0];
  const live = phrases[1];
  if (!compact || !live) throw new Error('Missing recorded sentence phrases');
  vi.mocked(isVocabularyLoaded).mockReturnValue(false);
  vi.mocked(isSentencePhrasesLoaded).mockReturnValue(false);
  vi.mocked(loadVocabularySearchIndex).mockResolvedValue([compact]);
  words.splice(0, words.length, live);
  let workspace: ReturnType<typeof useWorkspace> | undefined;
  function Probe() { workspace = useWorkspace(); return null; }
  try {
    const view = render(<WorkspaceProvider><Probe /></WorkspaceProvider>);
    await act(async () => { workspace?.ensureVocabularySearch(); });
    expect(workspace?.vocabularySearchWords?.map(word => word.id)).toEqual([compact.id]);

    // Full Words arriving must not replace the compact index with a Words-only list.
    vi.mocked(isVocabularyLoaded).mockReturnValue(true);
    view.rerender(<WorkspaceProvider><Probe /></WorkspaceProvider>);
    expect(workspace?.vocabularySearchWords?.map(word => word.id)).toEqual([compact.id]);

    vi.mocked(isSentencePhrasesLoaded).mockReturnValue(true);
    view.rerender(<WorkspaceProvider><Probe /></WorkspaceProvider>);
    expect(workspace?.vocabularySearchWords?.map(word => word.id)).toEqual([live.id]);
  } finally { words.splice(0, words.length, ...original); }
});

it('loads live phrases when Search opens after the full Words list', async () => {
  vi.mocked(isVocabularyLoaded).mockReturnValue(true);
  vi.mocked(isSentencePhrasesLoaded).mockReturnValue(false);
  let workspace: ReturnType<typeof useWorkspace> | undefined;
  function Probe() { workspace = useWorkspace(); return null; }
  render(<WorkspaceProvider><Probe /></WorkspaceProvider>);
  await act(async () => { workspace?.ensureVocabularySearch(); });
  expect(loadSentencePhrases).toHaveBeenCalledOnce();
  expect(loadVocabularySearchIndex).not.toHaveBeenCalled();
});

it('loads live phrases when the compact search index is unavailable', async () => {
  vi.mocked(isVocabularyLoaded).mockReturnValue(false);
  vi.mocked(isSentencePhrasesLoaded).mockReturnValue(false);
  vi.mocked(loadVocabularySearchIndex).mockRejectedValue(new Error('index unavailable'));
  let workspace: ReturnType<typeof useWorkspace> | undefined;
  function Probe() { workspace = useWorkspace(); return null; }
  render(<WorkspaceProvider><Probe /></WorkspaceProvider>);
  await act(async () => { workspace?.ensureVocabularySearch(); });
  expect(loadVocabularySearchIndex).toHaveBeenCalledOnce();
  expect(loadSentencePhrases).toHaveBeenCalledOnce();
});

it('disables every shared Web search preference for a non-admin with an old enabled save', async () => {
  localStorage.setItem('tutor-preferences', JSON.stringify({ cardExamplesLinks: true }));
  let workspace: ReturnType<typeof useWorkspace> | undefined;
  function Probe() { workspace = useWorkspace(); return null; }
  try {
    await act(async () => { render(<WorkspaceProvider><Probe/></WorkspaceProvider>); });
    expect(workspace?.preferences.cardExamplesLinks).toBe(false);
    await act(async () => { if (workspace) workspace.setPreferences({ ...workspace.preferences, cardExamplesLinks: true }); });
    expect(workspace?.preferences.cardExamplesLinks).toBe(false);
  } finally { localStorage.removeItem('tutor-preferences'); }
});


it('Minimal updates only display subscribers and preserves unrelated preference changes', async () => {
  let workspace: ReturnType<typeof useWorkspace> | undefined;
  let dataRenders = 0;
  let minimal = false;
  function DataProbe() { workspace = useWorkspace(); dataRenders++; return null; }
  function ViewProbe() { minimal = useLibraryMinimal(); return null; }
  await act(async () => { render(<WorkspaceProvider><DataProbe/><ViewProbe/></WorkspaceProvider>); });
  const renders = dataRenders;
  const items = workspace!.items;
  await act(async () => { workspace!.setPreferences({ ...workspace!.preferences, gridMinimal: true }); });
  expect(minimal).toBe(true);
  expect(dataRenders).toBe(renders);
  expect(workspace!.items).toBe(items);
  await act(async () => { workspace!.setPreferences({ ...workspace!.preferences, font: 'Serif' }); });
  expect(minimal).toBe(true);
  expect(workspace!.preferences.font).toBe('Serif');
  await act(async () => { workspace!.setPreferences({ ...workspace!.preferences, gridMinimal: false }); });
  expect(minimal).toBe(false);
  await act(async () => { workspace!.setPreferences({ ...workspace!.preferences, gridMinimal: true }); });
  await act(async () => { workspace!.setPreferences(defaultPreferences); });
  expect(minimal).toBe(false);
});

// Initial entries keep their metadata; rank-demanding navigation must not expose
// an apparently ready pool while its independent frequency tables are pending.
it('loads only the requested catalogue tier and keeps ranked navigation pending', async () => {
  const originalLoaded = usageOrder.loaded;
  usageOrder.loaded = false;
  vi.mocked(loadCatalog).mockClear();
  vi.mocked(loadCatalogMetadata).mockClear();
  let workspace: ReturnType<typeof useWorkspace> | undefined;
  function Probe() { workspace = useWorkspace(); return null; }
  let finish: (() => void) | undefined;
  try {
    const view = render(<WorkspaceProvider><Probe/></WorkspaceProvider>);
    expect(loadCatalog).not.toHaveBeenCalled();
    expect(loadCatalogMetadata).not.toHaveBeenCalled();
    await act(async () => { view.rerender(<WorkspaceProvider catalogDemand="metadata" catalogPath="/vocabulary"><Probe/></WorkspaceProvider>); });
    expect(loadCatalogMetadata).toHaveBeenCalledTimes(1);
    expect(loadCatalog).not.toHaveBeenCalled();
    expect(workspace?.catalogVersion).toBe(catalog.version);
    vi.mocked(loadCatalog).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    await act(async () => { view.rerender(<WorkspaceProvider catalogDemand="ranked" catalogPath="/characters"><Probe/></WorkspaceProvider>); });
    expect(workspace?.catalogVersion).toBe(0);
    await act(async () => { usageOrder.loaded = true; finish?.(); });
    expect(workspace?.catalogVersion).toBe(catalog.version + 1);
    expect(workspace?.ensureCatalog).toBeTypeOf('function');
  } finally { usageOrder.loaded = originalLoaded; }
});
