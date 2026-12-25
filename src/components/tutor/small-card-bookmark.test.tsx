import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { CharacterSmallCard } from './character-small-card';
import { WordSmallCard } from './word-small-card';
import { WorkspaceProvider, useWorkspace } from './workspace';
import { TooltipProvider } from '@/components/ui/tooltip';
import { libraryEntries } from '@/lib/character-library';
import { radicalSubstituteEntries } from '@/lib/radical-substitute';
import type { Word } from '@/lib/mandarin';
import { readFileSync } from 'node:fs';
import { hydrateCharacterVariants, type CharacterVariantFile } from '@/lib/character-variants';

// jsdom has no ResizeObserver; the shared card body only uses it to re-measure after layout.
class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, search, ...props }: { children?: ReactNode; to?: string; search?: Record<string, unknown> } & Record<string, unknown>) =>
    <a href={`${to ?? ''}${search ? `?${new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)]))}` : ''}`} {...props}>{children}</a>,
  useNavigate: () => () => {},
  useSearch: () => ({}),
}));

/** Reads the workspace's saved list so a test can see what a card's toggle actually wrote. */
function SavedProbe() {
  const { saved } = useWorkspace();
  return <span data-testid="saved">{saved.join('|')}</span>;
}

const word: Word = {
  id: 'word-ruo', hanzi: '若', pinyin: 'ruò', meaning: 'to seem; like; as; if',
  type: 'word', collection: 'HSK', level: '7', sentence: '', translation: '',
};

afterEach(() => { cleanup(); localStorage.clear(); });

describe('Small grid card bookmark', () => {
  it('keeps a family-qualified substitute hint on its own stamp, but not on ordinary 西', async () => {
    const entry = radicalSubstituteEntries().find(item => item.hanzi === '西');
    if (!entry) throw new Error('Missing substitute 西');
    render(<TooltipProvider><WorkspaceProvider><CharacterSmallCard entry={entry} kind="Radicals"/></WorkspaceProvider></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Substitute · 代 (dài)' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('own reading and meaning');
    cleanup();
    const character = libraryEntries('Characters').find(item => item.hanzi === '西');
    if (!character) throw new Error('Missing character 西');
    render(<TooltipProvider><WorkspaceProvider><CharacterSmallCard entry={character} kind="Characters"/></WorkspaceProvider></TooltipProvider>);
    expect(screen.queryByRole('button', { name: 'Substitute · 代 (dài)' })).toBeNull();
  });

  it('shows the shared pair marker only while both verified forms are visible', () => {
    hydrateCharacterVariants(JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8')) as CharacterVariantFile);
    const entry = libraryEntries('Characters').find(item => item.hanzi === '东')!;
    const partner = libraryEntries('Characters').find(item => item.hanzi === '東')!;
    const tree = (masked: boolean) => <TooltipProvider><WorkspaceProvider><CharacterSmallCard entry={entry} kind="Characters" partners={[partner]} masked={masked}/></WorkspaceProvider></TooltipProvider>;
    const { rerender } = render(tree(false));
    expect(screen.getByRole('button', { name: 'One-to-one pair: 东 and 東' })).toBeTruthy();
    rerender(tree(true));
    expect(screen.queryByRole('button', { name: 'One-to-one pair: 东 and 東' })).toBeNull();
  });
  // Owner rule (2026-12-17): every small grid card carries the shared bookmark toggle in its
  // header band, and it must write the exact record the card shows — never a derived form.
  it('toggles the exact vocabulary record in the workspace saved list', () => {
    render(<TooltipProvider><WorkspaceProvider><WordSmallCard word={word}/><SavedProbe/></WorkspaceProvider></TooltipProvider>);
    expect(screen.getByTestId('saved').textContent).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark 若' }));
    expect(screen.getByTestId('saved').textContent).toBe('word-ruo');
    fireEvent.click(screen.getByRole('button', { name: 'Remove bookmark 若' }));
    expect(screen.getByTestId('saved').textContent).toBe('');
  });

  it('toggles the exact glyph record for a character small card', () => {
    const entry = libraryEntries('Characters').find(item => item.hanzi === '木') ?? libraryEntries('Characters')[0]!;
    render(<TooltipProvider><WorkspaceProvider><CharacterSmallCard entry={entry} kind="Characters"/><SavedProbe/></WorkspaceProvider></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: `Bookmark ${entry.hanzi}` }));
    expect(screen.getByTestId('saved').textContent).toBe(entry.id);
  });

  // Recall hides the glyph, so its selector card keeps no bookmark to reveal it.
  it('renders no bookmark on a masked card', () => {
    const entry = libraryEntries('Characters').find(item => item.hanzi === '木') ?? libraryEntries('Characters')[0]!;
    render(<TooltipProvider><WorkspaceProvider><CharacterSmallCard entry={entry} kind="Characters" masked/><SavedProbe/></WorkspaceProvider></TooltipProvider>);
    expect(screen.queryByRole('button', { name: `Bookmark ${entry.hanzi}` })).toBeNull();
    expect(screen.getByTestId('saved').textContent).toBe('');
  });
});
