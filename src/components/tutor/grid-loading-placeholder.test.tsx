import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CharactersPage } from './characters-page';
import { VocabularyPage } from './vocabulary';
import { TooltipProvider } from '@/components/ui/tooltip';
import * as catalogStore from '@/lib/catalog-store';
import { SECONDARY_RESULTS_KEY } from '@/lib/secondary-reading-results';
import type { Word } from '@/lib/mandarin';

// jsdom ships neither observer; the page's card measurement hooks only need them to exist.
class NoopObserver {
  observe() {} unobserve() {} disconnect() {}
}
HTMLElement.prototype.scrollIntoView = vi.fn();
globalThis.ResizeObserver = NoopObserver as unknown as typeof ResizeObserver;
globalThis.IntersectionObserver = NoopObserver as unknown as typeof IntersectionObserver;

// The grid skeleton is the page's own loading signal, so the page is mounted for real with the
// catalogue deliberately NOT hydrated (catalogVersion 0 = still fetching).
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: React.ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {},
  useLocation: () => '/characters',
  useSearch: () => undefined,
  useRouter: () => ({ history: { back: () => {} } }),
}));
vi.mock('hanzi-writer', () => ({ default: { create: vi.fn() } }));

const workspace = vi.hoisted(() => ({ includeTraditional: false, setPreferences: vi.fn(), version: 0, items: [] as Word[], frequencyLoaded: true, loadFrequency: () => Promise.resolve(), loadVocabulary: () => Promise.resolve([]) }));
vi.mock('@/lib/mandarin', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/mandarin')>(),
  loadVocabulary: () => workspace.loadVocabulary(),
}));
vi.mock('@/lib/word-frequency', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/word-frequency')>(),
  wordFrequencyStore: { get loaded() { return workspace.frequencyLoaded; }, version: 0, data: null },
  loadWordFrequency: () => workspace.loadFrequency(),
}));
vi.mock('./workspace', () => ({
  useWorkspace: () => ({
    items: workspace.items, saved: [], bookmarkCollections: [], toggleSaved: () => {}, addWord: () => {},
    setPreferences: workspace.setPreferences,
    preferences: { includeTraditional: workspace.includeTraditional, pinyin: true, slow: false, cardReveal: 'none', font: 'Kai' },
    catalogVersion: workspace.version, theme: 'light',
  }),
  // The page's peek hook reads session reveals; with no provider in the test it gets none.
  useSessionCardReveals: () => null,
}));
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: () => true }));

afterEach(() => { cleanup(); workspace.includeTraditional = false; workspace.setPreferences.mockReset(); localStorage.clear(); workspace.version = 0; workspace.items = []; workspace.frequencyLoaded = true; workspace.loadFrequency = () => Promise.resolve(); workspace.loadVocabulary = () => Promise.resolve([]); });

// The root shell supplies the tooltip provider the page's hints rely on.
const page = () => <TooltipProvider><CharactersPage search={{}} onSearch={() => {}} /></TooltipProvider>;

// Exercise the real page's switch and storage, not just the generic draft form.
describe('Secondary readings filter draft', () => {
  it('keeps results and the remembered choice unchanged until Apply; Reset discards edits', async () => {
    workspace.version = 1;
    localStorage.setItem(SECONDARY_RESULTS_KEY, '0');
    const change = vi.fn();
    const { container } = render(<TooltipProvider><CharactersPage search={{ q: 'shi4', py: 'pinyin' }} onSearch={change}/></TooltipProvider>);
    const cards = () => Number(container.querySelector('.catalog-page-range')?.textContent?.match(/of ([\d,]+)/)?.[1]?.replaceAll(',', ''));
    const before = cards();
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Secondary readings' }));
    expect(cards()).toBe(before);
    expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBe('0');
    expect(change).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('switch', { name: 'Secondary readings' })).toBeChecked();
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBe('0');
    fireEvent.click(screen.getByRole('switch', { name: 'Secondary readings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBe('1'));
    await waitFor(() => expect(cards()).toBeLessThan(before));
    expect(change).toHaveBeenCalledWith(expect.not.objectContaining({ hideSecondary: true }), false);
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBe('0'));
    await waitFor(() => expect(cards()).toBe(before));
  });
});

describe('Traditional filter', () => {
  it('drafts without saving, Reset restores, and Apply updates the shared preference', async () => {
    const change = vi.fn();
    render(<TooltipProvider><CharactersPage search={{ q: 'shi4', py: 'pinyin' }} onSearch={change}/></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Show Traditional' }));
    expect(workspace.setPreferences).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('switch', { name: 'Show Traditional' })).not.toBeChecked();
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Show Traditional' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(workspace.setPreferences).toHaveBeenCalledWith(expect.objectContaining({ includeTraditional: true })));
    expect(change).toHaveBeenCalledWith(expect.objectContaining({ q: 'shi4', py: 'pinyin' }), false);
    expect(change.mock.calls.at(-1)?.[0]).not.toHaveProperty('includeTraditional');
  });

  it('Clear filters restores Traditional on without clearing the search', async () => {
    const change = vi.fn();
    render(<TooltipProvider><CharactersPage search={{ q: 'shi4', py: 'pinyin' }} onSearch={change}/></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(workspace.setPreferences).toHaveBeenCalledWith(expect.objectContaining({ includeTraditional: true })));
    expect(change).toHaveBeenCalledWith(expect.objectContaining({ q: 'shi4', py: 'pinyin' }), false);
  });
});

describe('Immediate glyph filter shortcuts', () => {
  it.each(['Filters', 'View'])('applies R/S/T with the real %s popup open', panel => {
    const change = vi.fn();
    render(<TooltipProvider><CharactersPage search={{ q: 'shi4', py: 'pinyin' }} onSearch={change}/></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: panel }));
    const shell = document.querySelector('[data-library-shortcuts]');
    expect(shell).not.toBeNull();
    fireEvent.keyDown(shell!, { key: 'r' });
    expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ hideRadicals: '1', q: 'shi4' }), false);
    fireEvent.keyDown(shell!, { key: 's' });
    expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBe('1');
    fireEvent.keyDown(shell!, { key: 't' });
    expect(workspace.setPreferences).toHaveBeenLastCalledWith(expect.objectContaining({ includeTraditional: true }));
    expect(shell).toBeInTheDocument();
    change.mockClear();
    workspace.setPreferences.mockClear();
    const hint = document.createElement('div');
    hint.setAttribute('role', 'tooltip');
    shell!.append(hint);
    try {
      for (const key of ['r', 's', 't']) fireEvent.keyDown(shell!, { key });
      expect(change).not.toHaveBeenCalled();
      expect(workspace.setPreferences).not.toHaveBeenCalled();
      expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBe('1');
    } finally { hint.remove(); }
  });

  it('T immediately toggles Traditional both ways and preserves unrelated filters', () => {
    const change = vi.fn();
    const search = { q: 'shi4', py: 'pinyin' as const, strokes: '5' };
    const { rerender } = render(<TooltipProvider><CharactersPage search={search} onSearch={change}/></TooltipProvider>);
    fireEvent.keyDown(window, { key: 't' });
    expect(workspace.setPreferences).toHaveBeenLastCalledWith(expect.objectContaining({ includeTraditional: true, font: 'Kai' }));
    expect(change).toHaveBeenLastCalledWith(expect.objectContaining(search), false);
    workspace.includeTraditional = true;
    rerender(<TooltipProvider><CharactersPage search={search} onSearch={change}/></TooltipProvider>);
    fireEvent.keyDown(window, { key: 't' });
    expect(workspace.setPreferences).toHaveBeenLastCalledWith(expect.objectContaining({ includeTraditional: false }));
  });

  it('opens contextual R/S/T help from the Filters keyboard icon', () => {
    render(<TooltipProvider><CharactersPage search={{}} onSearch={() => {}}/></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(screen.getByRole('button', { name: 'Filter keyboard shortcuts' }));
    expect(screen.getByText('Toggle Show radicals')).toBeInTheDocument();
    expect(screen.getByText('Toggle Show Traditional')).toBeInTheDocument();
    expect(screen.getByText('Toggle Secondary readings')).toBeInTheDocument();
    expect(screen.getByText(/Changes apply immediately/)).toBeInTheDocument();
  });

  it('R toggles the applied radical filter and preserves search and other filters', () => {
    const change = vi.fn();
    const search = { q: 'shi4', py: 'pinyin' as const, strokes: '5', page: 2 };
    const { rerender } = render(<TooltipProvider><CharactersPage search={search} onSearch={change}/></TooltipProvider>);
    fireEvent.keyDown(window, { key: 'r' });
    expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'shi4', py: 'pinyin', strokes: '5', hideRadicals: '1' }), false);
    const applied = change.mock.calls[0]?.[0];
    rerender(<TooltipProvider><CharactersPage search={applied} onSearch={change}/></TooltipProvider>);
    fireEvent.keyDown(window, { key: 'r' });
    expect(change).toHaveBeenLastCalledWith(expect.not.objectContaining({ hideRadicals: '1' }), false);
  });

  it('S immediately toggles the remembered secondary-entry choice both ways', () => {
    const change = vi.fn();
    render(<TooltipProvider><CharactersPage search={{ q: 'shi4', py: 'pinyin' }} onSearch={change}/></TooltipProvider>);
    fireEvent.keyDown(window, { key: 's' });
    expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBe('1');
    expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'shi4', py: 'pinyin' }), false);
    fireEvent.keyDown(window, { key: 's' });
    expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBe('0');
  });

  it.each(['input', 'textarea', 'editor'])('does not apply either shortcut while %s is focused', kind => {
    const change = vi.fn();
    render(<TooltipProvider><CharactersPage search={{}} onSearch={change}/></TooltipProvider>);
    const editor = document.createElement(kind === 'editor' ? 'div' : kind);
    if (kind === 'editor') { editor.contentEditable = 'true'; editor.setAttribute('contenteditable', 'true'); editor.tabIndex = 0; }
    document.body.append(editor);
    editor.focus();
    for (const key of ['r', 's', 't']) fireEvent.keyDown(window, { key });
    expect(change).not.toHaveBeenCalled();
    expect(workspace.setPreferences).not.toHaveBeenCalled();
    expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBeNull();
    editor.remove();
  });

  it('leaves modified, repeating and open-dialog keys alone', () => {
    const change = vi.fn();
    render(<TooltipProvider><CharactersPage search={{}} onSearch={change}/></TooltipProvider>);
    for (const key of ['r', 's', 't']) {
      for (const modifier of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey', 'repeat', 'isComposing']) fireEvent.keyDown(window, { key, [modifier]: true });
    }
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.append(dialog);
    for (const key of ['r', 's', 't']) fireEvent.keyDown(window, { key });
    dialog.remove();
    expect(change).not.toHaveBeenCalled();
    expect(workspace.setPreferences).not.toHaveBeenCalled();
    expect(localStorage.getItem(SECONDARY_RESULTS_KEY)).toBeNull();
  });
});

describe('library grid loading skeleton', () => {
  it('shows one card skeleton in the grid while the catalogue is still loading', () => {
    const { container } = render(page());
    expect(container.querySelectorAll('.grid-card-placeholder')).toHaveLength(1);
    // It must never be read as a record of its own.
    expect(container.querySelector('.grid-card-placeholder')?.getAttribute('aria-hidden')).toBe('true');
    // And the results area says it is busy rather than claiming there is nothing to show.
    expect(screen.queryByText('No matching records.')).toBeNull();
    expect(container.querySelector('.catalog-results')?.getAttribute('aria-busy')).toBe('true');
  });

  it('replaces the skeleton with records once the catalogue arrives', () => {
    // Hydrate a two-row catalogue and bump the version the mocked workspace reports.
    catalogStore.hydrateCatalog({
      version: 1, source: 'test', characters: [['一', 'yī', 'one', '1 stroke'], ['二', 'èr', 'two', '2 strokes']],
      radicals: [], components: [], trees: {}, readingAudio: {}, audio: {},
    });
    workspace.version = 1;
    const { container } = render(page());
    expect(container.querySelectorAll('.grid-card-placeholder')).toHaveLength(0);
    expect(container.querySelectorAll('.catalog-card:not(.grid-card-placeholder)').length).toBeGreaterThan(0);
    expect(container.querySelector('.catalog-results')?.getAttribute('aria-busy')).toBe('false');
  });
});

describe('vocabulary grid loading skeleton', () => {
  // Lazy records and frequency must both settle before the first real card is mounted.
  const word: Word = { id: 'w1', hanzi: '学习', pinyin: 'xué xí', meaning: 'to learn', type: 'verb', collection: 'Basics', level: 'HSK 1', sentence: '', translation: '' };

  it('shows one card skeleton on first paint, then the records', async () => {
    workspace.items = [word];
    const { container } = render(<TooltipProvider><VocabularyPage tab="word" page={1}/></TooltipProvider>);
    expect(container.querySelectorAll('.grid-card-placeholder')).toHaveLength(1);
    expect(container.querySelector('.grid-card-placeholder')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.catalog-results')?.getAttribute('aria-busy')).toBe('true');
    // The empty state must stay hidden while the skeleton stands in for the grid.
    expect(screen.queryByText('No words found.')).toBeNull();
    await waitFor(() => expect(container.querySelectorAll('.grid-card-placeholder')).toHaveLength(0));
    expect(container.querySelectorAll('.word-card:not(.grid-card-placeholder)').length).toBeGreaterThan(0);
    expect(container.querySelector('.catalog-results')?.getAttribute('aria-busy')).toBe('false');
  });

  it('keeps real cards hidden until the selected frequency source is available', async () => {
    workspace.items = [word];
    workspace.frequencyLoaded = false;
    let finish = () => {};
    workspace.loadFrequency = () => new Promise<void>(resolve => { finish = resolve; });
    const { container, rerender } = render(<TooltipProvider><VocabularyPage rank="subtlex"/></TooltipProvider>);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    expect(container.querySelectorAll('.word-card:not(.grid-card-placeholder)')).toHaveLength(0);
    expect(container.querySelectorAll('.grid-card-placeholder')).toHaveLength(1);
    workspace.frequencyLoaded = true;
    await act(async () => { finish(); });
    rerender(<TooltipProvider><VocabularyPage rank="subtlex"/></TooltipProvider>);
    await waitFor(() => expect(container.querySelectorAll('.word-card:not(.grid-card-placeholder)')).toHaveLength(1));
  });

  it('waits for the complete requested vocabulary pool instead of displaying seed records', async () => {
    workspace.items = [word];
    let finish = () => {};
    workspace.loadVocabulary = () => new Promise<[]>(resolve => { finish = () => resolve([]); });
    const { container } = render(<TooltipProvider><VocabularyPage/></TooltipProvider>);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    expect(container.querySelectorAll('.word-card:not(.grid-card-placeholder)')).toHaveLength(0);
    expect(container.querySelector('.catalog-results')?.getAttribute('aria-busy')).toBe('true');
    await act(async () => { finish(); });
    await waitFor(() => expect(container.querySelectorAll('.word-card:not(.grid-card-placeholder)')).toHaveLength(1));
  });

  it('does not leave an endless placeholder when frequency cannot be fetched', async () => {
    workspace.items = [word];
    workspace.frequencyLoaded = false;
    workspace.loadFrequency = () => Promise.reject(new Error('Unavailable'));
    const { container } = render(<TooltipProvider><VocabularyPage/></TooltipProvider>);
    await waitFor(() => expect(container.querySelectorAll('.word-card:not(.grid-card-placeholder)')).toHaveLength(1));
    expect(container.querySelector('.catalog-results')?.getAttribute('aria-busy')).toBe('false');
  });
});

