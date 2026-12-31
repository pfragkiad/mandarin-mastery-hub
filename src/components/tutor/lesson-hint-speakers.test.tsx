import { readFileSync } from 'node:fs';
import { hydrateUsageOrder } from '@/lib/usage-frequency';
hydrateUsageOrder(JSON.parse(readFileSync('public/data/usage-order.json', 'utf8')));
// ============= File header =============
// The quick-card popup is where a learner hears a hint before deciding to open the record,
// so every small card that shows a reading must carry its own speaker, and that speaker must
// sit beside the reading it speaks. This test opens the popup for 今 inside the recorded word
// 今天 and checks both halves: the word card speaks the word's recording, and every kind card
// that prints a pinyin can speak that exact reading.
//
// The popup's cards are navigation targets, so the speaker is a sibling control above an
// invisible card link rather than a control nested inside an anchor (see .lesson-hint-word-target).
//
// The hero — the big glyph and its reading line — is reading only: it carries no link at all,
// so a tap there can never open a card (owner rule 2026-12-07). The speaker beside the pinyin
// is the hero's one control; every record stays reachable from the small card below it.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { HintChar, HintGlyphs, LessonHintsProvider } from './lesson-hints';
import { ShuowenSection } from './etymology-section';
import type { EtymologyEntry } from '@/lib/etymology';
import * as audio from '@/lib/audio';
import * as catalogStore from '@/lib/catalog-store';
import { hydrateCatalog } from '@/lib/catalog-store';
import { readCatalog } from '@/test/catalog-fixture';
import { detailTrail, historyEntry } from '@/lib/detail-trail';

const routeLocation = vi.hoisted(() => ({ pathname: '/lessons', search: {} as Record<string, unknown> }));
const navigate = vi.hoisted(() => vi.fn());

vi.mock('@tanstack/react-router', () => ({
  // Links keep their destination as data attributes so a test can see which exact record the
  // card itself would open, independently of the speaker beside its reading.
  Link: ({ children, className, to, search, ...rest }: { children?: React.ReactNode; className?: string; to?: string; search?: unknown; [key: string]: unknown }) =>
    <a className={className} data-to={to} data-search={typeof search === 'object' ? JSON.stringify(search) : undefined} {...rest}>{children}</a>,
  useLocation: () => routeLocation,
  useNavigate: () => navigate,
}));
vi.mock('./workspace', () => ({
  // These popup fixtures do not mount a workspace for inline meaning links.
  useOptionalWorkspace: () => null,
  useWorkspace: () => ({
    items: [
      { id: 'jintian', hanzi: '今天', pinyin: 'jīntiān', meaning: 'today', collection: 'Time', level: 'Level 1', audio: { url: 'https://example.com/jintian.mp3', source: 'Test', license: 'Test' } },
      { id: 'ban', hanzi: '半', pinyin: 'bàn', meaning: 'half', collection: 'Numbers', level: 'Level 1', hskLevel: 1, hsk_index: 7, audio: null },
      { id: 'hao3', hanzi: '好', pinyin: 'hǎo', meaning: 'good', collection: 'Test', level: 'Level 1', audio: null },
      { id: 'hao4', hanzi: '好', pinyin: 'hào', meaning: 'to be fond of; to like', collection: 'Test', level: 'Level 5', audio: { url: 'https://example.com/hao4.mp3', source: 'Test', license: 'Test' } },
      { id: 'zhi1', hanzi: '只', pinyin: 'zhī', meaning: 'measure word for animals', collection: 'Test', level: 'Level 1', audio: { url: '/__l5e/assets-v1/9c7c4d8f-ec3d-46b7-899a-a44aa7bf65c6/cmn-97e234dd55bd.mp3', source: 'audio-cmn / Shtooka (cmn-caen-tan) / Yue Tan', license: 'CC BY-SA 3.0 US' } },
      { id: 'zhi3', hanzi: '只', pinyin: 'zhǐ', meaning: 'only; merely', collection: 'Test', level: 'Level 3', audio: null },
      { id: 'jiu1', hanzi: '就', pinyin: 'jiù', meaning: 'then', collection: 'Test', level: 'Level 1', audio: null },
      { id: 'jiu2', hanzi: '就', pinyin: 'jiù', meaning: 'only', collection: 'Test', level: 'Level 2', audio: null },
    ],
    saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: false, pinyin: true, slow: false },
    catalogVersion: 1, theme: 'light',
  }),
}));
// A recorded reading is always speakable here; the test is about where the control sits,
// not about whether this machine has a Mandarin voice installed.
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: (recording: boolean, reading: string | null) => recording || Boolean(reading) }));
vi.mock('@/lib/audio', async importOriginal => ({
  ...(await importOriginal<object>()),
  playPronunciation: vi.fn(async () => ({ ok: true })),
}));
vi.mock('@/lib/catalog-store', async importOriginal => ({
  ...(await importOriginal<object>()),
  playCharacter: vi.fn(async () => ({ ok: true })),
}));

hydrateCatalog(readCatalog());

function openPopupFor(hanzi: string, text = '今天') {
  render(<LessonHintsProvider enabled backLabel="Lesson"><HintGlyphs text={text}/></LessonHintsProvider>);
  // The hint target is a span carrying role="button" and its own "…: quick card" name.
  fireEvent.click(screen.getByRole('button', { name: `${hanzi}: quick card` }));
  return document.querySelector<HTMLElement>('.lesson-hint-card')!;
}

function wordRow(card: HTMLElement, label: string) {
  return Array.from(card.querySelectorAll<HTMLElement>('.lesson-hint-word'))
    // The label also contains rank/HSK metadata. Match its visible role text
    // independently so that metadata cannot hide an otherwise valid record row.
    .find(row => within(row).queryByText(label, { exact: true }));
}

afterEach(() => { cleanup(); detailTrail.clear(); routeLocation.pathname = '/lessons'; routeLocation.search = {}; navigate.mockClear(); });

const shuowenEntry: EtymologyEntry = {
  id: 'shuowen:hint-test', sourceId: 'shuowen', headword: '今',
  contentKind: 'historical-dictionary', language: 'lzh', text: '今，今天也。',
  reviewStatus: 'unreviewed-source-material', sourceUrl: 'https://example.test/shuowen',
  translation: {
    language: 'en', text: 'From 今.', method: 'ai-generated',
    reviewStatus: 'unreviewed-ai-draft', uncertain: false, sourceTextSha256: 'a'.repeat(64),
  },
};

describe('Shuowen exact-character quick cards', () => {
  beforeEach(() => localStorage.removeItem('tutor.etymology.classicalOpen'));
  it('opens modern exact records from English and original Chinese without changing the source text', () => {
    render(<LessonHintsProvider enabled backLabel="今"><ShuowenSection entries={[shuowenEntry]}/></LessonHintsProvider>);
    fireEvent.click(screen.getByRole('button', { name: '今: quick card' }));
    expect(document.querySelector('.lesson-hint-card')).not.toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: /Original Classical Chinese/ }));
    const original = document.querySelector('.etymology-classical');
    expect(original?.textContent).toBe('今，今天也。');
    if (!(original instanceof HTMLElement)) throw new Error('Missing original Chinese');
    fireEvent.click(within(original).getByRole('button', { name: '天: quick card' }));
    const card = document.querySelector<HTMLElement>('.lesson-hint-card');
    expect(Array.from(card?.querySelectorAll('a[data-search]') ?? []).some(link => link.getAttribute('data-search')?.includes('Characters:天'))).toBe(true);
    expect(original.textContent).toBe(shuowenEntry.text);
  });

  it('leaves Shuowen prose unchanged and noninteractive when quick cards are disabled', () => {
    render(<LessonHintsProvider enabled={false} backLabel="今"><ShuowenSection entries={[shuowenEntry]}/></LessonHintsProvider>);
    fireEvent.click(screen.getByRole('button', { name: /Original Classical Chinese/ }));
    expect(document.querySelector('.etymology-classical')?.textContent).toBe(shuowenEntry.text);
    expect(screen.queryByRole('button', { name: /quick card/ })).toBeNull();
  });
});

describe('quick-card speakers', () => {
  it.each(['trace', 'recall', 'decomposition', 'etymology'] as const)('closes a current-character hint and selects %s within the same exact card', mode => {
    routeLocation.pathname = '/characters';
    routeLocation.search = { tab: 'Characters', id: 'Characters:今', q: '今', page: 2, mode: 'recall' };
    detailTrail.push({ label: 'Glyphs', href: 'original-library' });
    const card = openPopupFor('今');
    // 今 is inside 今天, but Current must still practise 今, not navigate to the word.
    fireEvent.click(within(card).getByRole('button', { name: `${mode[0]!.toUpperCase()}${mode.slice(1)} 今` }));
    expect(document.querySelector('.lesson-hint-card')).toBeNull();
    const call = navigate.mock.calls.at(-1)?.[0] as { to: string; replace: boolean; resetScroll: boolean; search: (previous: Record<string, unknown>) => Record<string, unknown> } | undefined;
    if (!call) throw new Error('Missing same-card navigation');
    expect(call.to).toBe('.');
    expect(call.replace).toBe(true);
    expect(call.search(routeLocation.search)).toEqual({ tab: 'Characters', id: 'Characters:今', q: '今', page: 2, card: mode === 'trace' || mode === 'recall' ? 'practice' : mode, ...(mode === 'recall' ? { mode: 'recall' } : {}) });
    expect(detailTrail.get().map(step => step.label)).toEqual(['Glyphs']);
  });
  it.each(['/pinyin/tone-pairs', '/pinyin/tone-changes'])('keeps earlier detail history when a %s hint opens a glyph', pathname => {
    routeLocation.pathname = pathname;
    detailTrail.push({ label: 'Original word', href: 'earlier-word-entry' });
    // The shared window captures this return before the popup link handles its click.
    detailTrail.push({ label: '今天', href: historyEntry() });
    const card = openPopupFor('今');
    const link = card.querySelector<HTMLAnchorElement>('a[data-search*="Characters:"]');
    if (!link) throw new Error('Missing exact character link');
    fireEvent.click(link);
    expect(detailTrail.get().map(step => step.label)).toEqual(['Original word', '今天']);
  });

  // Owner rule (2026-11-30): the heading never repeats a translation, even when every
  // small card below records the exact same text — the cards are the only meaning line.
  it('groups identical glyph translations while keeping the word card separate', () => {
    const card = openPopupFor('半', '半');
    expect(card.querySelector('.lesson-hint-common-meaning')).toBeNull();
    expect(card.querySelector('.lesson-hint-head .lesson-hint-meaning')).toBeNull();
    const rows = Array.from(card.querySelectorAll<HTMLElement>('.lesson-hint-word'));
    expect(rows.map(row => row.querySelector('.lesson-hint-word-label > span:first-child')?.textContent)).toEqual(['As a word', 'As a character', 'As a component']);
    for (const row of rows) expect(row.querySelector('.pinyin')).toBeNull();
    expect(rows[0]?.closest('.lesson-hint-word-group')?.querySelector('.lesson-hint-primary-meaning')?.textContent).toBe('half');
    expect(rows[0]?.closest('.lesson-hint-word-group')?.querySelector('.lesson-hint-translation-reading')).toBeNull();
    expect(card.querySelector('.lesson-hint-head .pinyin')?.textContent).toBe('bàn');
    const groups = card.querySelectorAll('.lesson-hint-translation-group');
    expect(groups).toHaveLength(2);
    expect(groups[0]?.querySelector('.lesson-hint-primary-meaning')?.textContent).toBe('half');
    expect(groups[1]?.querySelectorAll('.lesson-hint-role')).toHaveLength(2);
    for (const row of Array.from(card.querySelectorAll('.lesson-hint-role'))) {
      expect(row.textContent).not.toContain('half');
    }
  });

  it('keeps the heading translation-free when the small-card translations differ', () => {
    const card = openPopupFor('今');
    expect(card.querySelector('.lesson-hint-common-meaning')).toBeNull();
    expect(card.querySelector('.lesson-hint-head .lesson-hint-meaning')).toBeNull();
  });

  it('puts a speaker beside every reading a small card prints', () => {
    const card = openPopupFor('今');
    const rows = Array.from(card.querySelectorAll<HTMLElement>('.lesson-hint-word'));
    // The word row plus the character/component/radical rows for 今.
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows) {
      // A pure component's row prints its recorded name instead of a reading, so it has
      // nothing to speak; every row that does print a pinyin must offer it.
      if (!row.querySelector('.pinyin')) continue;
      expect(row.querySelector('.example-listen'), row.querySelector('.lesson-hint-word-label')?.textContent).not.toBeNull();
    }
  });

  it('speaks the containing word from its own recording without leaving the popup', () => {
    const card = openPopupFor('今');
    const row = wordRow(card, 'In the word')!;
    const group = row.closest<HTMLElement>('.lesson-hint-containing-word')!;
    fireEvent.click(within(group).getByRole('button', { name: 'Listen to 今天' }));
    const spoken = vi.mocked(audio.playPronunciation).mock.calls[0];
    expect(spoken?.[0]).toMatchObject({
      text: '今天', reading: 'jīntiān', audio: { url: 'https://example.com/jintian.mp3', source: 'Test', license: 'Test' },
    });
    // The card still navigates on its own: the reading's speaker is a sibling, not the link.
    const link = row.querySelector('a.lesson-hint-word-target')!;
    expect(link.getAttribute('data-to')).toBe('/vocabulary');
    expect(link.getAttribute('data-search')).toContain('jintian');
  });

  it('plays an alternate word reading from its own recording rather than the hero reading', () => {
    const card = openPopupFor('好', '好');
    const group = Array.from(card.querySelectorAll<HTMLElement>('.lesson-hint-word-group'))
      .find(entry => entry.textContent?.includes('to be fond of; to like'));
    if (!group) throw new Error('Missing alternate word');
    fireEvent.click(within(group.closest<HTMLElement>('.lesson-hint-pronunciation-group')!).getByRole('button', { name: 'Listen to 好' }));
    expect(vi.mocked(audio.playPronunciation).mock.calls.at(-1)?.[0]).toMatchObject({
      text: '好', reading: 'hào', audio: { url: 'https://example.com/hao4.mp3', source: 'Test', license: 'Test' },
    });
    expect(card.isConnected).toBe(true);
    expect(group.querySelector('.lesson-hint-word-target')?.getAttribute('data-search')).toContain('hao4');
  });

  it('keeps the 只 zhī word hint independent of the character primary zhǐ reading', () => {
    const card = openPopupFor('只', '只');
    const group = within(card).getByRole('region', { name: 'Pronunciation zhī' });
    fireEvent.click(within(group).getByRole('button', { name: 'Listen to 只' }));
    const request = vi.mocked(audio.playPronunciation).mock.calls.at(-1)?.[0];
    expect(request).toMatchObject({ text: '只', reading: 'zhī' });
    // The Level 1 clip the source index labels zhǐ is set aside for an exact zhī recording.
    const first = request && audio.audioCandidates(request)[0];
    expect(first).toMatchObject({ kind: 'recording', tier: 'character-reading' });
    expect(first && first.kind === 'recording' && first.attachment.url).not.toContain('cmn-97e234dd55bd');
    expect(group.querySelector('a[data-search*="zhi1"]')).not.toBeNull();
    expect(within(card).getByRole('region', { name: 'Pronunciation zhǐ' })).toBeTruthy();
  });

  it('shows both distinct headword readings even when one matches the hero', () => {
    const card = openPopupFor('好', '好');
    const group = Array.from(card.querySelectorAll<HTMLElement>('.lesson-hint-word-group'))
      .find(entry => entry.querySelector('.lesson-hint-primary-meaning')?.textContent === 'good');
    if (!group) throw new Error('Missing primary word');
    const outer = group.closest<HTMLElement>('.lesson-hint-pronunciation-group')!;
    const reading = outer.querySelector('.lesson-hint-translation-reading');
    expect(reading?.querySelector('.pinyin')?.textContent).toBe('hǎo');
    expect(reading?.nextElementSibling).toBe(group);
    expect(group.querySelector('.lesson-hint-translation-reading')).toBeNull();
    fireEvent.click(within(group.closest<HTMLElement>('.lesson-hint-pronunciation-group')!).getByRole('button', { name: 'Listen to 好' }));
    expect(vi.mocked(audio.playPronunciation).mock.calls.at(-1)?.[0]).toMatchObject({
      text: '好', reading: 'hǎo', audio: null,
    });
    expect(group.querySelector('.lesson-hint-word-target')?.getAttribute('data-search')).toContain('hao3');
  });

  it('groups 好 character and component with the hǎo word, sharing identical glyph translations', () => {
    const card = openPopupFor('好', '好');
    const groups = Array.from(card.querySelectorAll<HTMLElement>('.lesson-hint-pronunciation-group'));
    expect(groups.map(group => group.querySelector('.pinyin')?.textContent)).toEqual(['hǎo', 'hào']);
    const primary = groups[0]!;
    // The character/component have the same recorded lead: one translation group
    // keeps both exact role links, while the word remains independently grouped.
    expect(primary.querySelectorAll('.lesson-hint-translation-group')).toHaveLength(2);
    const labels = ['As a word', 'As a character', 'As a component'];
    expect(Array.from(primary.querySelectorAll<HTMLElement>('.lesson-hint-word'))
      .map(row => labels.find(label => within(row).queryByText(label, { exact: true })))).toEqual(labels);
    // The selector fix must not remove the independently recorded rank to pass.
    const ranks = JSON.parse(readFileSync('public/data/usage-order.json', 'utf8')).scopes.simplified;
    expect(within(wordRow(card, 'As a character')!).getByText(`Written #${ranks.characters['好'].toLocaleString('en-US')}`)).toBeInTheDocument();
    expect(within(wordRow(card, 'As a component')!).getByText(`Written #${ranks.components['好'].toLocaleString('en-US')}`)).toBeInTheDocument();
    expect(primary.querySelector('a[data-search*=\"hao3\"]')).not.toBeNull();
    expect(primary.querySelector('a[data-search*=\"Characters\"]')).not.toBeNull();
    expect(primary.querySelector('a[data-search*=\"Components\"]')).not.toBeNull();
    const alternate = groups[1]!;
    expect(alternate.querySelectorAll('.lesson-hint-translation-group')).toHaveLength(1);
    expect(alternate.querySelector('.lesson-hint-primary-meaning')?.textContent).toBe('to be fond of; to like');
    expect(alternate.querySelector('a[data-search*=\"hao4\"]')).not.toBeNull();
    expect(primary.querySelectorAll(':scope > .lesson-hint-translation-reading')).toHaveLength(1);
    expect(alternate.querySelectorAll(':scope > .lesson-hint-translation-reading')).toHaveLength(1);
  });

  it('keeps the hero, Close and footer outside the scrollable records', () => {
    const card = openPopupFor('好', '好');
    const scroll = card.querySelector('.lesson-hint-scroll');
    expect(scroll).not.toBeNull();
    expect(card.querySelector('.lesson-hint-header')?.closest('.lesson-hint-scroll')).toBeNull();
    expect(within(card).getByRole('button', { name: 'Close' }).closest('.lesson-hint-scroll')).toBeNull();
    expect(scroll?.querySelector('.lesson-hint-records')).not.toBeNull();
    expect(scroll?.querySelector('.hint-record-actions')).toBeNull();
    expect(card.querySelector('.hint-record-actions')?.parentElement).toBe(card.querySelector('.lesson-hint-body'));
  });

  it('does not repeat a shared main reading just because HSK levels and translations differ', () => {
    const card = openPopupFor('就', '就');
    expect(card.querySelectorAll('.lesson-hint-word-group')).toHaveLength(2);
    expect(card.querySelectorAll('.lesson-hint-word-group .lesson-hint-translation-reading')).toHaveLength(0);
    expect(card.querySelector('.lesson-hint-head .pinyin')?.textContent).toBe('jiù');
  });

  it('speaks a reused kind reading from the hero without losing the exact record link', () => {
    const card = openPopupFor('今');
    const row = wordRow(card, 'As a character')!;
    const head = card.querySelector<HTMLElement>('.lesson-hint-head');
    if (!head) throw new Error('Missing hint hero');
    fireEvent.click(within(head).getByRole('button', { name: 'Listen to 今 jīn' }));
    // playCharacter takes (spoken, slow, reading) — the row's own recorded reading, not the word's.
    expect(vi.mocked(catalogStore.playCharacter).mock.calls[0]).toEqual(['今', false, 'jīn']);
    const link = row.querySelector('a.lesson-hint-word-target')!;
    expect(link.getAttribute('data-to')).toBe('/characters');
    expect(link.getAttribute('data-search')).toContain('今');
  });

  it('keeps each quick card linked to its own record independently of pronunciation', () => {
    const card = openPopupFor('今');
    const rows = Array.from(card.querySelectorAll<HTMLElement>('.lesson-hint-word'));
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows) {
      const label = row.querySelector('.lesson-hint-word-label')?.textContent;
      const target = row.querySelector('a.lesson-hint-word-target');
      expect(target?.getAttribute('data-to'), label).toMatch(/^\/(characters|vocabulary)$/);
      expect(target?.getAttribute('data-search'), label).toBeTruthy();
    }
  });
});

// Owner rule (2026-12-07): the hero never navigates. The one-character word 半 leads the popup
// with its own reading, so it is the case that used to carry a link in the hero; 今 inside the
// word 今天 is the ordinary case. Both must offer the speaker and nothing else up there.
describe('quick-card hero is reading only', () => {
  it('has no link in the hero of a one-character word, and its speaker still speaks', () => {
    const card = openPopupFor('半', '半');
    const head = card.querySelector<HTMLElement>('.lesson-hint-head')!;
    expect(head.querySelector('a')).toBeNull();
    // The close × sits outside the hero, so the speaker is the hero's only button.
    expect(head.querySelectorAll('button')).toHaveLength(1);
    fireEvent.click(within(head).getByRole('button', { name: 'Listen to 半' }));
    // The speaker's own request: the mock keeps earlier tests' calls, so read the newest one.
    expect(vi.mocked(audio.playPronunciation).mock.calls.at(-1)?.[0]).toMatchObject({
      text: '半', reading: 'bàn', audio: null,
    });
    // Still on the popup: hearing the reading changed nothing else.
    expect(card.isConnected).toBe(true);
  });

  it('has no link in the hero of a character inside a word, and the record stays one tap below', () => {
    const card = openPopupFor('今');
    const head = card.querySelector<HTMLElement>('.lesson-hint-head')!;
    expect(head.querySelector('a')).toBeNull();
    const row = wordRow(card, 'As a character')!;
    expect(row.querySelector('a.lesson-hint-word-target')?.getAttribute('data-search')).toContain('今');
  });
});

it('keeps a secondary-card hint on its exact primary meaning and reading', () => {
  render(<LessonHintsProvider enabled><HintChar glyph="令" currentReading="lǐng"/></LessonHintsProvider>);
  fireEvent.click(screen.getByRole('button', { name: '令: quick card' }));
  const card = document.querySelector<HTMLElement>('.lesson-hint-card');
  expect(card?.querySelector('.lesson-hint-head .pinyin')?.textContent).toBe('lǐng');
  const secondary = within(card!).getByText('Secondary reading');
  expect(secondary.closest('.lesson-hint-translation-group')?.textContent).toContain('classifier for a ream of paper');
  expect(secondary.closest('.lesson-hint-translation-group')?.textContent).not.toContain('to order; to command');
});

it('keeps a secondary meaning independent from secondary reading in a hint', () => {
  render(<LessonHintsProvider enabled><HintChar glyph="行" currentReading="háng" currentMeaning={{ reading: 'háng', text: 'commercial firm' }}/></LessonHintsProvider>);
  fireEvent.click(screen.getByRole('button', { name: '行: quick card' }));
  const card = document.querySelector<HTMLElement>('.lesson-hint-card')!;
  const pill = within(card).getByText('Secondary meaning');
  const group = pill.closest('.lesson-hint-translation-group')!;
  expect(group.querySelector('.lesson-hint-primary-meaning')?.textContent).toBe('commercial firm');
  expect(within(group as HTMLElement).getByText('Secondary reading')).toBeTruthy();
  expect(within(group as HTMLElement).getByRole('button', { name: 'All meanings of 行: +5 meanings' })).toBeTruthy();
});
