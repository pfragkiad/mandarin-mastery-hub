// A quick card opened on a detail card offers a row for the very record already on screen
// (要's own "As a character" row while 要's card is open). That row must be disabled: no
// navigation, no destination arrow, and a green "Current" marker saying why. Clicking
// its text leaves the hint open; Close and footer actions stay explicit controls. Every other row keeps its exact link and arrow, and no Back step is recorded for
// a row that cannot navigate.
//
// The destination comparison is by exact URL identity only — the Characters record ID, the
// Vocabulary record ID, or the character Practice is writing — so a different record is
// never mistaken for the current one by shape, reading or translation.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HintGlyphs, LessonHintsProvider, hintViewportCorrection } from './lesson-hints';
import { hydrateCatalog } from '@/lib/catalog-store';
import { readCatalog } from '@/test/catalog-fixture';
import { detailTrail } from '@/lib/detail-trail';
import usage from '../../../public/data/usage-order.json';
import { hydrateUsageOrder, type UsageOrderFile } from '@/lib/usage-frequency';

// The route the popup sits on is what decides whether a row is "already open", so the
// location is a mutable fixture: each test moves the popup onto a different detail window.
const route = vi.hoisted(() => ({ pathname: '/lessons', search: {} as Record<string, unknown> }));
const loading = vi.hoisted(() => ({ vocabularyReady: true, catalogVersion: 1, ensureVocabulary: vi.fn() }));

vi.mock('@tanstack/react-router', () => ({
  // Links keep their destination as data attributes so a test can see which exact record the
  // card would open, independently of the row that is disabled as the current one.
  Link: ({ children, className, to, search, ...rest }: { children?: React.ReactNode; className?: string; to?: string; search?: unknown; [key: string]: unknown }) =>
    <a className={className} data-to={to} data-search={typeof search === 'object' ? JSON.stringify(search) : undefined} {...rest}>{children}</a>,
  useLocation: () => ({ pathname: route.pathname, search: route.search }),
  useNavigate: () => () => {},
}));
vi.mock('./workspace', () => ({
  useOptionalWorkspace: () => null,
  useWorkspace: () => ({
    items: [
      { id: 'jintian', hanzi: '今天', pinyin: 'jīntiān', meaning: 'today', collection: 'Time', level: 'Level 1', audio: { url: 'https://example.com/jintian.mp3', source: 'Test', license: 'Test' } },
      { id: 'ban', hanzi: '半', pinyin: 'bàn', meaning: 'half', collection: 'Numbers', level: 'Level 1', hskLevel: 1, hsk_index: 7, audio: null },
      { id: 'mei', hanzi: '没', pinyin: 'méi', meaning: 'have not; not', collection: 'Basic', level: 'Level 1', hskLevel: 1, hsk_index: 8, audio: null },
    ],
    saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: false, pinyin: true, slow: false, cardExamplesLinks: true },
    catalogVersion: loading.catalogVersion, vocabularyReady: loading.vocabularyReady, ensureVocabulary: loading.ensureVocabulary, theme: 'light',
  }),
}));
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: (recording: boolean, reading: string | null) => recording || Boolean(reading) }));

hydrateCatalog(readCatalog());
hydrateUsageOrder(usage as UsageOrderFile);

describe('quick hint viewport placement', () => {
  it('ignores the initial offscreen placeholder and adds no offset beside a wide-screen anchor', () => {
    expect(hintViewportCorrection(-870, 435, 1503, 'translate(0, -200%)')).toBe(0);
    expect(hintViewportCorrection(300, 435, 1503, 'translate(1059px, 300px)')).toBe(0);
  });
  it('recomputes only the required edge correction when height or placement changes', () => {
    expect(hintViewportCorrection(-100, 435, 1503, 'translate(1059px, -100px)')).toBe(124);
    expect(hintViewportCorrection(1200, 435, 1503, 'translate(1059px, 1200px)')).toBe(-156);
    expect(hintViewportCorrection(300, 435, 1503, 'translate(1059px, 300px)')).toBe(0);
    expect(hintViewportCorrection(24, 1455, 1503, 'translate(1059px, 24px)')).toBe(0);
  });
});

function openPopupFor(hanzi: string, text = '今天') {
  render(<LessonHintsProvider enabled backLabel="Lesson"><HintGlyphs text={text}/></LessonHintsProvider>);
  fireEvent.click(screen.getByRole('button', { name: `${hanzi}: quick card` }));
  return screen.getByRole('dialog', { name: `Quick card for ${hanzi}` });
}

function rowByLabel(card: HTMLElement, label: string) {
  return Array.from(card.querySelectorAll<HTMLElement>('.lesson-hint-word'))
    .find(row => row.querySelector('.lesson-hint-word-label > span:first-child')?.textContent === label);
}

/** The row for the record already open is inert and marked "Current". */
function expectDisabledCurrentRow(row: HTMLElement | undefined, name: string) {
  if (!row) throw new Error(`Missing the "${name}" row`);
  expect(row.classList.contains('is-current')).toBe(true);
  expect(row.querySelector('a.lesson-hint-word-target')).toBeNull();
  expect(row.querySelector('.lesson-hint-word-arrow')).toBeNull();
  const marker = row.querySelector('.lesson-hint-pill.is-current');
  expect(marker?.textContent).toBe('Current');
}

/** Current rows are inert too; only the explicit Close button dismisses the hint. */
function expectClickKeepsForm(row: HTMLElement, hanzi: string) {
  expect(row.querySelector('button.lesson-hint-word-target')).toBeNull();
  const before = window.location.href;
  fireEvent.click(row);
  expect(document.querySelector('.lesson-hint-card')).toBeInTheDocument();
  expect(window.location.href).toBe(before);
  expect(detailTrail.get()).toEqual([]);
}

afterEach(() => { cleanup(); detailTrail.clear(); route.pathname = '/lessons'; route.search = {}; loading.vocabularyReady = true; loading.catalogVersion = 1; loading.ensureVocabulary.mockClear(); });

it('keeps 車’s compact lexical and radical meanings separate in the actual hint form', () => {
  const card = openPopupFor('車', '車');
  expect(Array.from(card.querySelectorAll('.lesson-hint-primary-meaning')).map(node => node.textContent))
    .toEqual(['car; vehicle', 'cart, vehicle']);
  expect(Array.from(card.querySelectorAll('.lesson-hint-meaning-counts button')).map(node => node.getAttribute('aria-label')))
    .toEqual(['All meanings of 車: +3 meanings', 'All meanings of 車: +1 meaning']);
  expect(rowByLabel(card, 'As a character')).toBeDefined();
  expect(rowByLabel(card, 'As a component')).toBeDefined();
  expect(rowByLabel(card, 'As a radical')).toBeDefined();
});

describe('quick-card loading', () => {
  it('waits for full vocabulary before exposing any record destinations', () => {
    loading.vocabularyReady = false;
    const tree = <LessonHintsProvider enabled><HintGlyphs text="今天"/></LessonHintsProvider>;
    const view = render(tree);
    fireEvent.click(screen.getByRole('button', { name: '今: quick card' }));
    const card = screen.getByRole('dialog', { name: 'Quick card for 今' });
    expect(loading.ensureVocabulary).toHaveBeenCalled();
    expect(card.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(card.querySelector('a[data-search]')).toBeNull();
    loading.vocabularyReady = true;
    view.rerender(<LessonHintsProvider enabled><HintGlyphs text="今天"/></LessonHintsProvider>);
    expect(card.querySelector('[aria-busy="true"]')).toBeNull();
    expect(card.querySelector('a[data-search*="jintian"]')).not.toBeNull();
    expect(card.querySelector('a[data-search*="Characters:今"]')).not.toBeNull();
  });
});

describe('quick-card footer glyph destinations', () => {
  it.each(['Trace', 'Recall', 'Decomposition', 'Etymology'])('targets the hinted character rather than its containing word for %s', label => {
    const card = openPopupFor('天');
    const link = card.querySelector(`[aria-label="${label} 天"]`);
    expect(link?.getAttribute('data-to')).toBe('/characters');
    expect(JSON.parse(link?.getAttribute('data-search') ?? '{}')).toEqual({ tab: 'Characters', id: 'Characters:天', card: label === 'Trace' || label === 'Recall' ? 'practice' : label.toLowerCase(), ...(label === 'Recall' ? { mode: 'recall' } : {}) });
    expect(link?.textContent).toBe(label);
  });

  it('targets the exact component when no character record exists', () => {
    const card = openPopupFor('亻', '亻');
    expect(rowByLabel(card, 'As a character')).toBeUndefined();
    expect(JSON.parse(card.querySelector('[aria-label="Recall 亻"]')?.getAttribute('data-search') ?? '{}')).toEqual({ tab: 'Components', id: 'Components:亻', card: 'practice', mode: 'recall' });
  });
});

describe('quick-card rows for the record already open', () => {
  it.each(['details', 'practice'])('disables the exact character row on the same card with face %s', cardFace => {
    route.pathname = '/characters';
    route.search = { tab: 'Characters', id: 'Characters:今', card: cardFace };
    const card = openPopupFor('今');
    const row = rowByLabel(card, 'As a character');
    expectDisabledCurrentRow(row, 'As a character');
    expect(card.querySelector('[aria-label^="Trace "]')).not.toBeNull();
    expect(card.querySelector('[aria-label^="Recall "]')).not.toBeNull();
    expect(card.querySelector('.detail-internet-action')).toBeNull();
    if (!row) throw new Error('Missing character row');
    expectClickKeepsForm(row, '今');
  });

  it('keeps every other row linked, arrowed and unmarked from the same detail card', () => {
    route.pathname = '/characters';
    route.search = { tab: 'Characters', id: 'Characters:今' };
    const card = openPopupFor('今');
    const row = rowByLabel(card, 'In the word');
    if (!row) throw new Error('Missing the "In the word" row');
    expect(row.classList.contains('is-current')).toBe(false);
    expect(row.querySelector('.lesson-hint-pill.is-current')).toBeNull();
    expect(row.querySelector('.lesson-hint-word-arrow')).not.toBeNull();
    const link = row.querySelector<HTMLAnchorElement>('a.lesson-hint-word-target');
    expect(link?.classList.contains('lesson-hint-word-arrow')).toBe(true);
    expect(link?.querySelector('svg')).not.toBeNull();
    fireEvent.click(row.querySelector('.lesson-hint-word-label')!);
    expect(detailTrail.get()).toEqual([]);
    fireEvent.click(link!);
    expect(detailTrail.get().length).toBeGreaterThan(0);
    expect(link?.getAttribute('data-to')).toBe('/vocabulary');
    expect(link?.getAttribute('data-search')).toContain('jintian');
  });

  it.each(['details', 'practice'])('disables the exact word row on the same card with face %s', cardFace => {
    route.pathname = '/vocabulary';
    route.search = { tab: 'word', word: 'jintian', card: cardFace };
    const card = openPopupFor('今');
    const row = rowByLabel(card, 'In the word');
    expectDisabledCurrentRow(row, 'In the word');
    expect(card.querySelector('[aria-label^="Trace "]')).not.toBeNull();
    expect(card.querySelector('[aria-label^="Recall "]')).not.toBeNull();
    expect(card.querySelector('.detail-internet-action')).toBeNull();
    // The row names the record it stands for: the word 今天, not the clicked character.
    if (!row) throw new Error('Missing word row');
    expectClickKeepsForm(row, '今天');
  });

  it('marks the selected Character, not the original word host, and replaces its Written rank with Current', () => {
    route.pathname = '/vocabulary';
    route.search = { tab: 'word', word: 'mei', as: 'word:mei~Characters:Characters:没' };
    const card = openPopupFor('没', '没');
    const character = rowByLabel(card, 'As a character');
    const word = rowByLabel(card, 'As a word');
    expectDisabledCurrentRow(character, 'As a character');
    expect(character?.textContent).not.toContain('Written');
    expect(word?.classList.contains('is-current')).toBe(false);
    expect(word?.querySelector('.lesson-hint-pill.is-current')).toBeNull();
    expect(word?.querySelector('a.lesson-hint-word-target')).not.toBeNull();
    expect(word?.querySelector('.lesson-hint-word-arrow')).not.toBeNull();
  });

  it('marks the selected Word when a Character host switches in the other direction', () => {
    route.pathname = '/characters';
    route.search = { tab: 'Characters', id: 'Characters:没', as: 'Characters:Characters:没~word:mei' };
    const card = openPopupFor('没', '没');
    const character = rowByLabel(card, 'As a character');
    const word = rowByLabel(card, 'As a word');
    expectDisabledCurrentRow(word, 'As a word');
    expect(character?.classList.contains('is-current')).toBe(false);
    expect(character?.textContent).toContain('Written');
    expect(character?.querySelector('a.lesson-hint-word-target')).not.toBeNull();
  });

  it('keeps the link when a different record is open', () => {
    route.pathname = '/characters';
    route.search = { tab: 'Characters', id: 'Characters:天' };
    const card = openPopupFor('今');
    const row = rowByLabel(card, 'As a character');
    if (!row) throw new Error('Missing the "As a character" row');
    expect(row.classList.contains('is-current')).toBe(false);
    expect(row.querySelector('.lesson-hint-pill.is-current')).toBeNull();
    expect(row.querySelector<HTMLAnchorElement>('a.lesson-hint-word-target')?.getAttribute('data-search')).toContain('Characters:今');
  });

  it.each([
    { character: '射', mode: 'trace' },
    { character: '射', record: 'Components:射', mode: 'trace' },
    { character: '射', mode: 'recall' },
  ])('keeps every Practice hint record navigable without Current: %j', search => {
    route.pathname = '/strokes';
    route.search = search;
    const card = openPopupFor('射', '射');
    for (const label of ['As a character', 'As a component']) {
      const row = rowByLabel(card, label);
      if (!row) throw new Error(`Missing ${label}`);
      expect(row.classList.contains('is-current')).toBe(false);
      expect(row.querySelector('a.lesson-hint-word-target')).not.toBeNull();
      expect(row.querySelector('.lesson-hint-word-arrow')).not.toBeNull();
    }
  });

  it('keeps the link while a family-qualified variant form is open', () => {
    route.pathname = '/characters';
    route.search = { tab: 'Radicals', id: 'Radicals:八', variant: '八' };
    const card = openPopupFor('八', '八');
    const row = rowByLabel(card, 'As a radical');
    if (!row) throw new Error('Missing the "As a radical" row');
    expect(row.classList.contains('is-current')).toBe(false);
    expect(row.querySelector<HTMLAnchorElement>('a.lesson-hint-word-target')?.getAttribute('data-search')).toContain('Radicals:八');
    expect(row.querySelector('.lesson-hint-pill.is-current')).toBeNull();
  });
});
