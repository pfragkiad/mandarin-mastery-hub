import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { filterWords, words } from '@/lib/mandarin';
import { sortWordsByFrequency } from '@/lib/word-frequency';
import type { CardReveal } from '@/lib/learning-preferences';
import { VocabularyPage } from './vocabulary';
import { DetailSheet } from './detail-sheet';

const state = vi.hoisted(() => ({ mode: 'all' as CardReveal, minimal: false }));
vi.mock('@/lib/mandarin', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/mandarin')>();
  return { ...actual, filterWords: vi.fn(actual.filterWords) };
});
vi.mock('@/lib/word-frequency', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/word-frequency')>();
  return { ...actual, sortWordsByFrequency: vi.fn(actual.sortWordsByFrequency) };
});
const pagingItems = [...words, ...Array.from({ length: 40 }, (_, index) => ({ ...words.find(word => word.entry?.entryKind === 'phrase')!, id: `paging-phrase-${index}` }))];
const emptyIds: string[] = [];

// Isolate the page's real keyboard wiring from data loading and card rendering;
// URL callbacks and selected record identity remain the inputs under test.
vi.mock('./workspace', () => ({ useSessionCardReveals: () => null, useWorkspace: () => ({
  // Keyboard pagination needs several pages independently of the imported phrase count.
  items: pagingItems,
  saved: emptyIds, bookmarkCollections: emptyIds, preferences: { cardReveal: state.mode, gridMinimal: state.minimal }, addWord: vi.fn(),
}) }));
vi.mock('./use-library-density', () => ({ useLibraryDensity: () => ({ size: 12, onPerPageChange: vi.fn() }) }));
vi.mock('@/lib/selection-scroll', () => ({ useRecordScroll: vi.fn() }));
vi.mock('./detail-loading', () => ({ useDetailLoading: () => ({ run: vi.fn() }), DetailLoading: () => null }));
vi.mock('./detail-sheet', () => ({ DetailSheet: vi.fn(() => null) }));
vi.mock('./record-kind-switch', () => ({ useGuestView: () => null }));
vi.mock('./word-card', () => ({ WordCard: () => null, WordDetailContent: () => null }));
vi.mock('./catalog-pagination', () => ({ CatalogPagination: () => null, StickyPagination: () => null }));
vi.mock('./filter-form', () => ({ DraftFilterForm: ({ active, onClear }: { active: boolean; onClear: () => unknown }) => active ? <button onClick={onClear}>Clear popover filters</button> : null }));
vi.mock('./library-play-menu', () => ({ LibraryPlayMenu: () => null }));
// Library action links need a router; this test isolates paging, not navigation.
vi.mock('./library-tools', () => ({ LibraryTools: () => null }));
vi.mock('./card-reveal-toggle', () => ({ CardRevealToggle: () => null, cardRevealClass: () => '' }));
vi.mock('./source-info', async () => { const actual = await vi.importActual<typeof import('./source-info')>('./source-info'); return { ...actual, SourceInfo: () => null }; });

afterEach(() => { cleanup(); state.mode = 'all'; state.minimal = false; });

describe('Vocabulary keyboard paging', () => {
  it('resolves an old reviewed source ID to its HSK detail card', () => {
    vi.mocked(DetailSheet).mockClear();
    render(<VocabularyPage initialWordId="cee686f7-916e-5da4-b551-04c4b231d405" onWordOpen={vi.fn()}/>);
    expect(vi.mocked(DetailSheet).mock.calls.some(([props]) => props.title === 'Details for 没有')).toBe(true);
  });
  it.each(['word', 'phrase', 'idiom'] as const)('%s popover clear preserves search text and mode', tab => {
    const change = vi.fn();
    const { getByRole } = render(<VocabularyPage tab={tab} initialQuery="shi4" py="exact" level="HSK 1" onFiltersChange={change}/>);
    fireEvent.click(getByRole('button', { name: 'Clear popover filters' }));
    expect(change).toHaveBeenCalledWith(expect.objectContaining({ q: 'shi4', py: 'exact', level: 'All levels', col: undefined }));
  });
  it('search alone does not offer popover clear', () => {
    const { queryByRole } = render(<VocabularyPage initialQuery="shi4" py="exact"/>);
    expect(queryByRole('button', { name: 'Clear popover filters' })).not.toBeInTheDocument();
    expect(queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });
  it.each(['word', 'phrase', 'idiom'] as const)('%s library container cannot take focus', tab => {
    const { getByRole } = render(<VocabularyPage tab={tab} onWordOpen={vi.fn()}/>);
    const panel = getByRole('tabpanel');
    expect(panel.hasAttribute('tabindex')).toBe(false);
    panel.focus();
    expect(document.activeElement).not.toBe(panel);
  });
  it.each(['word', 'phrase'] as const)('hiding %s faces does not refilter or resort the list', tab => {
    const props = { tab, page: 1, onWordOpen: vi.fn() };
    const { rerender } = render(<VocabularyPage {...props}/>);
    vi.mocked(filterWords).mockClear();
    vi.mocked(sortWordsByFrequency).mockClear();
    for (const mode of ['hanzi', 'hanzi-pinyin', 'pinyin-meaning', 'all'] as const) {
      state.mode = mode;
      rerender(<VocabularyPage {...props}/>);
      expect(filterWords).not.toHaveBeenCalled();
      expect(sortWordsByFrequency).not.toHaveBeenCalled();
    }
    // A real applied filter change must still rebuild the list.
    rerender(<VocabularyPage {...props} initialQuery="学习"/>);
    expect(filterWords).toHaveBeenCalled();
  });
  it.each(['word', 'phrase'] as const)('Minimal reuses the applied %s filter and sorted results', tab => {
    const props = { tab, page: 1, band: '1-500', level: 'Level 1', onWordOpen: vi.fn() };
    const { rerender } = render(<VocabularyPage {...props}/>);
    vi.mocked(filterWords).mockClear();
    vi.mocked(sortWordsByFrequency).mockClear();
    for (const minimal of [true, false, true]) {
      state.minimal = minimal;
      rerender(<VocabularyPage {...props}/>);
      expect(filterWords).not.toHaveBeenCalled();
      expect(sortWordsByFrequency).not.toHaveBeenCalled();
    }
    rerender(<VocabularyPage {...props} initialQuery="学习"/>);
    expect(filterWords).toHaveBeenCalled();
  });

  it.each(['word', 'phrase'] as const)('pages %s records with no selection', tab => {
    const onPageChange = vi.fn();
    render(<VocabularyPage tab={tab} page={2} onPageChange={onPageChange} onWordOpen={vi.fn()}/>);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onPageChange).toHaveBeenLastCalledWith(3);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(onPageChange).toHaveBeenLastCalledWith(1);
  });

  it('leaves PageUp/PageDown to the browser for scrolling', () => {
    const onPageChange = vi.fn();
    render(<VocabularyPage tab="word" page={2} onPageChange={onPageChange} onWordOpen={vi.fn()}/>);
    fireEvent.keyDown(window, { key: 'PageDown' });
    fireEvent.keyDown(window, { key: 'PageUp' });
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('blocks paging while a matching reference is open', () => {    const onPageChange = vi.fn();
    const record = words.find(word => word.hanzi === '意思');
    if (!record) throw new Error('Missing 意思');
    render(<VocabularyPage initialWordId={record.id} onPageChange={onPageChange} onWordOpen={vi.fn()}/>);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(onPageChange).not.toHaveBeenCalled();
  });
});

