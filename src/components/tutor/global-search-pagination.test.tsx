import { readFileSync } from 'node:fs';
import { hydrateUsageOrder } from '@/lib/usage-frequency';
hydrateUsageOrder(JSON.parse(readFileSync('public/data/usage-order.json', 'utf8')));
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SearchHit } from '@/lib/site-search';
import type { Preferences } from '@/lib/learning-preferences';

const hits: SearchHit[] = Array.from({ length: 23 }, (_, index) => ({
  kind: 'Character', hanzi: String.fromCodePoint(0x4e00 + index), pinyin: 'test', meaning: `meaning ${index + 1}`, note: '',
}));
const preferences = { includeTraditional: false } as Preferences;
const setPreferences = vi.fn((next: Preferences) => { Object.assign(preferences, next); });

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useRouter: () => ({ subscribe: () => () => {} }),
}));
vi.mock('./workspace', () => ({ useWorkspace: () => ({
  items: [], saved: [], preferences, setPreferences, catalogVersion: 1, ensureVocabularySearch: vi.fn(),
}) }));
vi.mock('@/lib/site-search', async importOriginal => ({ ...(await importOriginal<object>()), searchAll: (_items: unknown, query: string) => query ? hits : [] }));
vi.mock('./search-hit-content', () => ({ SearchHitContent: ({ hit }: { hit: SearchHit }) => <>{hit.kind === 'Character' ? hit.meaning : ''}</> }));
vi.mock('./incremental-list', () => ({ IncrementalList: ({ items, renderItem }: { items: SearchHit[]; renderItem: (item: SearchHit) => React.ReactNode }) => <>{items.map(renderItem)}</> }));

import { GlobalSearch } from './global-search';

afterEach(() => { cleanup(); vi.clearAllMocks(); delete preferences.libraryPerPage; });

describe('Search everything pagination', () => {
  it('splits results into kind tabs, opening the first with results and paging each on its own', () => {
    const word = (id: string, entryKind: 'word' | 'phrase' | 'idiom') => ({ kind: 'Word', word: { id, hanzi: id, entryKind } }) as unknown as SearchHit;
    hits.push(word('w1', 'word'), word('p1', 'phrase'), word('i1', 'idiom'), { kind: 'Radical', hanzi: '水', pinyin: 'shuǐ', meaning: 'water', note: '' });
    try {
      render(<GlobalSearch open onOpenChange={vi.fn()}/>);
      fireEvent.change(screen.getByRole('textbox', { name: 'Search everything' }), { target: { value: 'test' } });
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
      expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['In a word (1)', 'In a character (23)', 'In a radical (1)', 'In a phrase (1)', 'In an idiom (1)']);
      expect(screen.getByRole('tab', { name: 'In a word (1)' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.queryByRole('tab', { name: /In a component/ })).not.toBeInTheDocument();
      expect(screen.getAllByRole('option')).toHaveLength(1);
      fireEvent.click(screen.getByRole('tab', { name: 'In a character (23)' }));
      expect(screen.getAllByRole('option')).toHaveLength(10);
      expect(screen.getByText('1–10 of 23')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
      fireEvent.click(screen.getByRole('tab', { name: 'In a radical (1)' }));
      expect(screen.getByText('1–1 of 1')).toBeInTheDocument();
    } finally { hits.length = 23; }
  });

  it('pages ten results at a time, shares the page-size preference, and resets after a size change', () => {
    render(<GlobalSearch open onOpenChange={vi.fn()}/>);
    expect(screen.queryByRole('button', { name: 'Draw a character to find it' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search everything' }), { target: { value: 'test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(screen.getAllByRole('option')).toHaveLength(10);
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['In a character (23)']);
    expect(screen.queryByRole('button', { name: 'Expand window' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Compact window' })).not.toBeInTheDocument();
    expect(screen.getByText('1–10 of 23')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getAllByRole('option')).toHaveLength(10);
    expect(screen.getAllByRole('option')[0]).toHaveTextContent('meaning 11');
    fireEvent.click(screen.getByRole('button', { name: 'Go to page 3' }));
    expect(screen.getAllByRole('option')).toHaveLength(3);
    expect(screen.getByText('21–23 of 23')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '20 per page' }));
    expect(setPreferences).toHaveBeenCalledWith(expect.objectContaining({ libraryPerPage: 20 }));
    expect(screen.getAllByRole('option')).toHaveLength(20);
    expect(screen.getAllByRole('option')[0]).toHaveTextContent('meaning 1');
    expect(screen.getByText('1–20 of 23')).toBeInTheDocument();
  });
});
