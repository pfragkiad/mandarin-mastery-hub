import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { libraryEntries } from '@/lib/character-library';
import { CharacterDetails } from './characters-page';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {},
  useSearch: () => ({}),
  useLocation: () => '/characters',
}));
vi.mock('@/lib/character-enrichment', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/character-enrichment')>()),
  loadRecord: async () => null,
}));
vi.mock('./record-kind-switch', () => ({ RecordKindSwitch: () => null, useGuestView: () => null, GuestKindHeading: () => null }));
vi.mock('./workspace', () => ({
  useWorkspace: () => ({
    items: [], saved: [], bookmarkCollections: [], toggleSaved: () => {},
    preferences: { includeTraditional: false, pinyin: true, slow: false },
    catalogVersion: 1, theme: 'light',
  }),
}));
afterEach(cleanup);

it('shows the filled 韰 definition and its attributed dictionary link on the actual Character detail card', () => {
  const entry = libraryEntries('Characters').find(item => item.hanzi === '韰')!;
  const { container } = render(<CharacterDetails entry={entry} kind="Characters"/>);
  const title = container.querySelector('.catalog-detail-title') as HTMLElement;
  expect(title.textContent).toContain('narrow-minded');
  expect(title.textContent).toContain('xiè');
  expect(title.textContent).not.toContain('No English meaning recorded yet');
  fireEvent.click(within(title).getByRole('button', { name: 'Source details' }));
  expect(screen.getByText(/AI-assisted English adaptation/)).toBeVisible();
  expect(screen.getByRole('link', { name: 'Dictionary source' })).toHaveAttribute('href', 'https://www.zdic.net/hans/%E9%9F%B0');
});
