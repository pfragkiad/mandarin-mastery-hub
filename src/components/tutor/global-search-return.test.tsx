import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { detailTrail, historyEntry } from '@/lib/detail-trail';

const routing = vi.hoisted(() => ({ navigate: vi.fn(), resolved: null as (() => void) | null }));
const router = { subscribe: (_event: string, callback: () => void) => { routing.resolved = callback; return () => { routing.resolved = null; }; } };
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => routing.navigate, useRouter: () => router }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: { includeTraditional: false }, items: [], ensureVocabularySearch: () => {} }) }));
vi.mock('@/lib/site-search', () => ({ searchAll: (_items: unknown, query: string) => query ? [{ kind: 'Character', hanzi: '水' }] : [] }));
vi.mock('./search-hit-content', () => ({ SearchHitContent: () => <>水</> }));
vi.mock('./incremental-list', () => ({ IncrementalList: ({ items, renderItem }: { items: unknown[]; renderItem: (item: unknown) => React.ReactNode }) => <>{items.map(renderItem)}</> }));

import { GlobalSearch } from './global-search';

afterEach(() => { cleanup(); detailTrail.clear(); vi.clearAllMocks(); });

/** Exercises the real controlled dialog and its history return subscription. */
function SearchWindow() {
  const [open, setOpen] = useState(true);
  return <GlobalSearch open={open} onOpenChange={setOpen}/>;
}

it('restores applied results and expansion only when history returns to the exact Search entry', () => {
  window.history.replaceState({ __TSR_index: 800, __TSR_key: 'search' }, '', '/characters');
  render(<SearchWindow/>);
  fireEvent.change(screen.getByRole('textbox', { name: 'Search everything' }), { target: { value: 'water' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  fireEvent.click(screen.getByRole('button', { name: 'Show all results' }));
  const origin = historyEntry();
  fireEvent.click(screen.getByRole('option'));
  expect(detailTrail.get()[0]?.href).toBe(origin);
  expect(routing.navigate).toHaveBeenCalledWith({ to: '/characters', search: { tab: 'Characters', id: 'Characters:水' } });
  expect(screen.queryByRole('textbox', { name: 'Search everything' })).not.toBeInTheDocument();
  window.history.replaceState({ __TSR_index: 801, __TSR_key: 'detail' }, '', '/characters?character=水');
  act(() => { routing.resolved?.(); });
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  window.history.replaceState({ __TSR_index: 800, __TSR_key: 'search' }, '', '/characters');
  act(() => { routing.resolved?.(); });
  expect(screen.getByRole('textbox', { name: 'Search everything' })).toHaveValue('water');
  expect(screen.getAllByRole('option')).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Compact window' })).toBeInTheDocument();
});