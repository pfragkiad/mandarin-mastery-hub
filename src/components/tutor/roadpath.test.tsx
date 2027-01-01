import { readFileSync } from 'node:fs';
import type { ReactNode } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { hydrateUsageOrder } from '@/lib/usage-frequency';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, search, ...props }: { children: ReactNode; to: string; search?: object }) =>
    <a href={to} data-search={JSON.stringify(search)} {...props}>{children}</a>,
}));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: { includeTraditional: false }, catalogVersion: 0 }) }));
vi.mock('./roadpath-bridges', () => ({ SoundBridge: () => null, WordBridge: () => null }));
vi.mock('./overview-games', () => ({ OverviewGames: () => null }));
vi.mock('./roadpath-chip', () => ({ GlyphChip: () => null }));

import { RoadpathPage } from './roadpath';

beforeAll(() => hydrateUsageOrder(JSON.parse(readFileSync('public/data/usage-order.json', 'utf8'))));
afterEach(cleanup);

it('shows five ordered milestones with cumulative links and additional-rank practice for 2B and 3B', () => {
  render(<RoadpathPage search={{}} onSearch={() => {}}/>);
  const intro = screen.getByText('10,000 characters').closest('p');
  expect(intro).toHaveTextContent('over 10,000 characters, roughly 2,000 components');
  expect(intro).toHaveTextContent('214 Kangxi radicals');
  expect(intro).toHaveTextContent('including graphical forms');
  const path = screen.getByText(/Build a foundation with/);
  expect(path).toHaveTextContent('1,000 characters. Those characters account for about 89.1% of character occurrences in the Jun Da written corpus.');
  expect(path).toHaveTextContent('2,000 characters in total; the top 2,000 characters account for about 97.1% of the same corpus.');
  const ladder = screen.getByRole('region', { name: 'THE MILESTONE LADDER' });
  const cards = within(ladder).getAllByRole('link');
  expect(cards.map(card => card.getAttribute('aria-label')?.match(/^Stage (\w+)/)?.[1]))
    .toEqual(['1', '2A', '3A', '2B', '3B']);
  expect(cards[1]).toHaveTextContent('93.4%');
  expect(cards[3]).toHaveTextContent('97.9%');
  expect(cards[3]).toHaveTextContent(/\+200\s*Components/);
  expect(cards[3]).toHaveTextContent('reach 500 in total');
  expect(cards[3]).toHaveAccessibleName(/200 additional Components, 500 total/);
  expect(cards[4]).toHaveTextContent(/\+1,000\s*Characters/);
  expect(cards[4]).toHaveTextContent('reach 2,000 in total');
  expect(cards[4]).toHaveAccessibleName(/1,000 additional Characters, 2,000 total/);
  expect(JSON.parse(cards[1]!.getAttribute('data-search')!)).toEqual({ tab: 'Components', usage: 'range:1-300' });
  expect(JSON.parse(cards[3]!.getAttribute('data-search')!)).toEqual({ tab: 'Components', usage: 'range:1-500' });
  expect(JSON.parse(cards[4]!.getAttribute('data-search')!)).toEqual({ rank: 'written', usage: 'range:1-2000' });
  const stage2b = screen.getByRole('group', { name: 'Study stage 2B' });
  const stage3b = screen.getByRole('group', { name: 'Study stage 3B' });
  for (const link of within(stage2b).getAllByRole('link')) {
    expect(JSON.parse(link.getAttribute('data-search')!).usage).toBe('range:301-500');
  }
  for (const link of within(stage3b).getAllByRole('link')) {
    const search = JSON.parse(link.getAttribute('data-search')!);
    expect(search.usage).toBe('range:1001-2000');
    expect(search.rank).toBe('written');
  }
});
