// A quick card opened on a detail card offers rows for the very record already on screen
// (要's own "As a character" row while 要's card is open). Clicking such a row must not
// navigate to a copy of the card that is already open: it only hides the hint form.
// Every other row keeps its exact link, and no Back step is recorded for a row that closes.
//
// The destination comparison is by exact URL identity only — the Characters record ID, the
// Vocabulary record ID, or the character Practice is writing — so a different record is
// never mistaken for the current one by shape, reading or translation.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HintGlyphs, LessonHintsProvider } from './lesson-hints';
import { hydrateCatalog } from '@/lib/catalog-store';
import { readCatalog } from '@/test/catalog-fixture';
import { detailTrail } from '@/lib/detail-trail';

// The route the popup sits on is what decides whether a row is "already open", so the
// location is a mutable fixture: each test moves the popup onto a different detail window.
const route = vi.hoisted(() => ({ pathname: '/lessons', search: {} as Record<string, unknown> }));

vi.mock('@tanstack/react-router', () => ({
  // Links keep their destination as data attributes so a test can see which exact record the
  // card would open, independently of the row that only closes the popup.
  Link: ({ children, className, to, search, ...rest }: { children?: React.ReactNode; className?: string; to?: string; search?: unknown; [key: string]: unknown }) =>
    <a className={className} data-to={to} data-search={typeof search === 'object' ? JSON.stringify(search) : undefined} {...rest}>{children}</a>,
  useLocation: () => ({ pathname: route.pathname, search: route.search }),
  useNavigate: () => () => {},
}));
vi.mock('./workspace', () => ({
  useWorkspace: () => ({
    items: [
      { id: 'jintian', hanzi: '今天', pinyin: 'jīntiān', meaning: 'today', collection: 'Time', level: 'Level 1', audio: { url: 'https://example.com/jintian.mp3', source: 'Test', license: 'Test' } },
      { id: 'ban', hanzi: '半', pinyin: 'bàn', meaning: 'half', collection: 'Numbers', level: 'Level 1', hskLevel: 1, hsk_index: 7, audio: null },
    ],
    saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: false, pinyin: true, slow: false },
    catalogVersion: 1, theme: 'light',
  }),
}));
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: (recording: boolean, reading: string | null) => recording || Boolean(reading) }));

hydrateCatalog(readCatalog());

function openPopupFor(hanzi: string, text = '今天') {
  render(<LessonHintsProvider enabled backLabel="Lesson"><HintGlyphs text={text}/></LessonHintsProvider>);
  fireEvent.click(screen.getByRole('button', { name: `${hanzi}: quick card` }));
  return screen.getByRole('dialog', { name: `Quick card for ${hanzi}` });
}

function rowByLabel(card: HTMLElement, label: string) {
  return Array.from(card.querySelectorAll<HTMLElement>('.lesson-hint-word'))
    .find(row => row.querySelector('.lesson-hint-word-label > span:first-child')?.textContent === label);
}

afterEach(() => { cleanup(); detailTrail.clear(); route.pathname = '/lessons'; route.search = {}; });

describe('quick-card rows for the record already open', () => {
  it('closes the popup instead of navigating when the character row is the open card', () => {
    route.pathname = '/characters';
    route.search = { tab: 'Characters', id: 'Characters:今' };
    const card = openPopupFor('今');
    const row = rowByLabel(card, 'As a character');
    if (!row) throw new Error('Missing the "As a character" row');
    expect(row.querySelector('a.lesson-hint-word-target')).toBeNull();
    const close = row.querySelector<HTMLButtonElement>('button.lesson-hint-word-target');
    expect(close?.getAttribute('aria-label')).toBe('Close the quick card — 今 is already open');
    fireEvent.click(close!);
    expect(screen.queryByRole('dialog', { name: 'Quick card for 今' })).not.toBeInTheDocument();
    // Closing a card that was already open records no Back step.
    expect(detailTrail.get()).toEqual([]);
  });

  it('keeps every other row linked to its own record from the same detail card', () => {
    route.pathname = '/characters';
    route.search = { tab: 'Characters', id: 'Characters:今' };
    const card = openPopupFor('今');
    const row = rowByLabel(card, 'In the word');
    const link = row?.querySelector<HTMLAnchorElement>('a.lesson-hint-word-target');
    expect(link?.getAttribute('data-to')).toBe('/vocabulary');
    expect(link?.getAttribute('data-search')).toContain('jintian');
  });

  it('closes the popup when the word row is the open Vocabulary card', () => {
    route.pathname = '/vocabulary';
    route.search = { tab: 'word', word: 'jintian' };
    const card = openPopupFor('今');
    const row = rowByLabel(card, 'In the word');
    expect(row?.querySelector('a.lesson-hint-word-target')).toBeNull();
    fireEvent.click(row!.querySelector('button.lesson-hint-word-target')!);
    expect(screen.queryByRole('dialog', { name: 'Quick card for 今' })).not.toBeInTheDocument();
  });

  it('closes the popup when the character row is the character Practice is writing', () => {
    route.pathname = '/strokes';
    route.search = { mode: 'trace', character: '今' };
    const card = openPopupFor('今');
    const row = rowByLabel(card, 'As a character');
    expect(row?.querySelector('a.lesson-hint-word-target')).toBeNull();
    fireEvent.click(row!.querySelector('button.lesson-hint-word-target')!);
    expect(screen.queryByRole('dialog', { name: 'Quick card for 今' })).not.toBeInTheDocument();
  });

  it('keeps the link when a different record is open', () => {
    route.pathname = '/characters';
    route.search = { tab: 'Characters', id: 'Characters:天' };
    const card = openPopupFor('今');
    const row = rowByLabel(card, 'As a character');
    const link = row?.querySelector<HTMLAnchorElement>('a.lesson-hint-word-target');
    expect(link?.getAttribute('data-search')).toContain('Characters:今');
    expect(row?.querySelector('button.lesson-hint-word-target')).toBeNull();
  });

  it('keeps the link while a family-qualified variant form is open', () => {
    route.pathname = '/characters';
    route.search = { tab: 'Radicals', id: 'Radicals:八', variant: '八' };
    const card = openPopupFor('八', '八');
    const row = rowByLabel(card, 'As a radical');
    expect(row?.querySelector('a.lesson-hint-word-target')?.getAttribute('data-search')).toContain('Radicals:八');
    expect(row?.querySelector('button.lesson-hint-word-target')).toBeNull();
  });
});
