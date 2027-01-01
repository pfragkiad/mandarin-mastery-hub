import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { words, type Word } from '@/lib/mandarin';
import { SavedStrip } from './overview-hero';

const state = vi.hoisted(() => ({ items: [] as Word[], saved: [] as string[] }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ ...state, preferences: { pinyin: true }, catalogVersion: 1 }) }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, search, ...props }: { children: ReactNode; to: string; search: Record<string, string> }) =>
    <a {...props} href={`${to}?${new URLSearchParams(search)}`}>{children}</a>,
}));
afterEach(() => { cleanup(); state.items = []; state.saved = []; });

it('shows a saved related ID and its compatibility alias as one reviewed card', () => {
  const primary = words.find(word => word.id === '344de6da-967d-4b73-be0e-4c50afb60628')!;
  const related = words.find(word => word.id === 'cee686f7-916e-5da4-b551-04c4b231d405')!;
  state.items = [primary, related];
  state.saved = [related.id, primary.id, 'Characters:好'];
  render(<SavedStrip/>);
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(2);
  expect(links[0]).toHaveTextContent('好');
  expect(links[1]).toHaveAttribute('href', `/vocabulary?word=${primary.id}&tab=word`);
  expect(state.saved).toEqual([related.id, primary.id, 'Characters:好']);
});

it('keeps unreviewed same-spelling identities separate', () => {
  const separate = words.filter(word => word.hanzi === '大学' &&
    (word.entry?.hsk_index != null || word.id === '8c172264-ac06-555b-a114-a89e7683d8cc'));
  expect(separate).toHaveLength(2);
  state.items = separate;
  state.saved = separate.map(word => word.id);
  render(<SavedStrip/>);
  expect(screen.getAllByRole('link')).toHaveLength(separate.length);
  expect(new Set(screen.getAllByRole('link').map(link => link.getAttribute('href'))).size).toBe(separate.length);
});
