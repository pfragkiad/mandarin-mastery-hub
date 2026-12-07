import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { BabelStoneComponent } from './babelstone-component';
import { LessonHintsProvider } from './lesson-hints';

vi.mock('@tanstack/react-router', () => ({ Link: ({ children, search, resetScroll: _resetScroll, to: _to, ...props }: { children?: ReactNode; search: Record<string, string>; resetScroll?: boolean; to?: string }) => <a {...props} href={`/characters?${new URLSearchParams(search)}`}>{children}</a> }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ items: [], preferences: {}, catalogVersion: 0 }) }));
vi.mock('./use-sentence-words', () => ({ useSentenceWords: () => ({ wordFor: () => null, wordsFor: () => [], wordsMatching: () => [] }) }));
vi.mock('./detail-example-reference', () => ({ DetailExampleReference: ({ children, className }: { children: ReactNode; className: string }) => <div className={className}>{children}</div> }));
vi.mock('@/lib/babelstone-components', async original => ({ ...await original<object>(), resolveBabelStoneComponent: async () => ({ id: 43, description: 'top-right of 巨 [G source glyph]', codePoint: null, suggestedSubstitution: null }) }));

describe('Graphical decomposition quick cards', () => {
  it('opens a dismissible hint without navigating, offering only its exact graphical detail destination', async () => {
    render(<LessonHintsProvider enabled><BabelStoneComponent token="{43}"/></LessonHintsProvider>);
    await waitFor(() => expect(screen.getByText('Graphical component (top-right of 巨)')).toBeInTheDocument());
    expect(screen.queryByText(/BabelStone component #43/)).not.toBeInTheDocument();
    const tile = screen.getByRole('button', { name: '{43}: quick card' });
    fireEvent.click(tile);
    const destination = screen.getByRole('link', { name: 'Open BabelStone component #43' });
    expect(destination.getAttribute('href')).toBe('/characters?tab=Components&view=graphical&id=BabelStone%3A43');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /^Close$/ }));
    expect(screen.queryByRole('link', { name: 'Open BabelStone component #43' })).not.toBeInTheDocument();
    expect(tile).toBeInTheDocument();
  });

  it('preserves the exact direct link when universal quick cards are disabled', async () => {
    render(<LessonHintsProvider enabled={false}><BabelStoneComponent token="{43}"/></LessonHintsProvider>);
    await waitFor(() => expect(screen.getByText('Graphical component (top-right of 巨)')).toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'BabelStone component #43' }).getAttribute('href')).toBe('/characters?tab=Components&view=graphical&id=BabelStone%3A43');
    expect(screen.queryByRole('button', { name: '{43}: quick card' })).not.toBeInTheDocument();
  });
});