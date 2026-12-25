import type { ReactNode } from 'react';
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { libraryEntries } from '@/lib/character-library';
import { CharacterDetails } from './characters-page';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {}, useSearch: () => ({}),
  useLocation: ({ select }: { select?: (location: { pathname: string }) => unknown } = {}) => select ? select({ pathname: '/characters' }) : { pathname: '/characters' },
}));
vi.mock('./workspace', () => ({ useWorkspace: () => ({
  items: [], saved: [], bookmarkCollections: [], toggleSaved: () => {},
  preferences: { includeTraditional: true, pinyin: true, soundChartLinks: false },
  catalogVersion: 0, theme: 'light',
}) }));
// These tests exercise the real detail heading; handwriting and asynchronous usage lists
// have their own integration tests and are not needed to select the record's primary sense.
vi.mock('./writing-practice', () => ({ StrokesPage: () => null }));
vi.mock('./glyph-usage', async importOriginal => ({
  ...await importOriginal<typeof import('./glyph-usage')>(),
  GlyphUsageExamples: () => null, CharacterWordsSection: () => null, CharacterIdiomsSection: () => null,
}));
afterEach(cleanup);

it.each([
  ['Characters', '車', 'car; vehicle', 3],
  ['Components', '車', 'car; vehicle', 3],
  ['Radicals', '車', 'cart, vehicle', 1],
  ['Characters', '车', 'car; vehicle', 3],
  ['Components', '车', 'car; vehicle', 3],
] as const)('shows %s %s’s primary sense with its own expansion count in the detail form', (kind, glyph, primary, more) => {
  const entry = libraryEntries(kind).find(record => record.hanzi === glyph)!;
  const { container } = render(<CharacterDetails entry={entry} kind={kind}/>);
  const title = container.querySelector('.catalog-detail-title')!;
  expect(title.querySelector('h2')?.textContent).toBe(`${primary}+${more} ${more === 1 ? 'meaning' : 'meanings'}`);
  expect(within(title as HTMLElement).getByRole('button', { name: `All meanings of ${glyph}: +${more} ${more === 1 ? 'meaning' : 'meanings'}` })).toBeVisible();
  expect(title.querySelector('h2')?.textContent).not.toMatch(/machine|lathe|carry in a cart|surname/);
});
