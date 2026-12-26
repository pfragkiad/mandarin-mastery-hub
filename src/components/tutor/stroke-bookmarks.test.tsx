import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { libraryEntries } from '@/lib/character-library';
import { CatalogTile, CharacterDetails } from './characters-page';
import { WorkspaceProvider } from './workspace';

// jsdom has no ResizeObserver; the shared cards only use it for text/layout measurement.
class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, search, ...props }: { children?: ReactNode; to?: string; search?: Record<string, unknown> } & Record<string, unknown>) =>
    <a href={`${to ?? ''}${search ? `?${new URLSearchParams(Object.entries(search).map(([key, value]) => [key, String(value)]))}` : ''}`} {...props}>{children}</a>,
  useNavigate: () => () => {},
  useSearch: () => ({}),
  useLocation: () => ({ pathname: '/characters', search: {} }),
}));
vi.mock('@/lib/character-enrichment', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/character-enrichment')>()),
  loadRecord: async () => null,
}));
// The bookmark rule lives in the shared record header/cards, not the handwriting engine.
vi.mock('./stroke-practice', () => ({ StrokePractice: () => null }));
vi.mock('./writing-practice', () => ({ StrokesPage: () => null }));
vi.mock('./glyph-usage', async importOriginal => ({
  ...await importOriginal<typeof import('./glyph-usage')>(),
  GlyphUsageExamples: () => null,
  CharacterWordsSection: () => null,
  CharacterIdiomsSection: () => null,
}));

afterEach(() => { cleanup(); localStorage.clear(); });

function strokeEntry() {
  const entry = libraryEntries('Strokes').find(item => item.hanzi === '㇐') ?? libraryEntries('Strokes')[0];
  if (!entry) throw new Error('Missing Stroke record');
  return entry;
}

const bookmarkName = (hanzi: string) => new RegExp(`^(?:Bookmark|Remove bookmark) ${hanzi}`);

describe('Stroke bookmarks', () => {
  it.each([{ rowList: false, layout: 'Grid' }, { rowList: true, layout: 'List' }])('offers no bookmark on $layout cards', async ({ rowList }) => {
    const entry = strokeEntry();
    render(<TooltipProvider><WorkspaceProvider><CatalogTile entry={entry} kind="Strokes" rowList={rowList} selected={false} onSelect={() => {}}/></WorkspaceProvider></TooltipProvider>);
    await waitFor(() => expect(screen.getByRole('button', { name: new RegExp(`^View ${entry.hanzi}`) })).toBeTruthy());
    expect(screen.queryByRole('button', { name: bookmarkName(entry.hanzi) })).toBeNull();
  });

  it('offers no bookmark action on a Stroke detail card', () => {
    const entry = strokeEntry();
    render(<TooltipProvider><WorkspaceProvider><CharacterDetails entry={entry} kind="Strokes"/></WorkspaceProvider></TooltipProvider>);
    expect(screen.queryByRole('button', { name: bookmarkName(entry.hanzi) })).toBeNull();
  });
});
