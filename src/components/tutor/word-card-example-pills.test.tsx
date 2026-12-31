// ============= Test file =============
// In a small grid card the recorded sentence style (Conversational / Written) belongs to the
// card's shared header row above the Hanzi box — the same row and pill form the HSK level/ID
// and frequency-rank labels use in every other small grid card. It must never ride the
// reading line, where it used to compete with the speaker and the note's (i).
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { words } from '@/lib/mandarin';
import { WordDetailContent } from './word-card';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {},
  // The card's kind switch reads the current page to decide whether it may switch.
  useLocation: () => '/vocabulary',
  useSearch: () => ({}),
}));
vi.mock('./workspace', () => ({
  useOptionalWorkspace: () => null,
  useWorkspace: () => ({
    items: [], saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: true, pinyin: true, meaning: true, slow: false, cardExamplesLinks: false },
    catalogVersion: 0, theme: 'light', wordFrequencyVersion: 0, ensureWordFrequency: vi.fn(),
  }),
}));
// The detail body's own chrome is not under test here: only the example cards' header row is.
vi.mock('./detail-sheet', () => ({ DetailSheet: () => null }));
vi.mock('./record-detail-title', () => ({ RecordDetailTitle: () => null }));
const idiomSection = vi.hoisted(() => vi.fn((_props: { entry: { id: string; hanzi: string } }) => null));
vi.mock('./glyph-usage', () => ({ WrittenFormIdiomsSection: idiomSection }));
vi.mock('./lesson-links', () => ({
  WordLessonIndicator: () => null, WordLessonsSection: () => null, wordLessonCount: () => 0,
}));
vi.mock('./word-etymology', () => ({ wordEtymologyRequests: () => [] }));
vi.mock('./use-pronunciation-availability', () => ({
  usePronunciationAvailability: () => ({ available: false, canTts: false }),
}));
vi.mock('./source-info', async importOriginal => ({ ...(await importOriginal<typeof import('./source-info')>()), SourceInfo: () => null }));
// Only playback is stubbed: the real module still answers which recordings exist.
vi.mock('@/lib/audio', async () => {
  const actual = await vi.importActual<typeof import('@/lib/audio')>('@/lib/audio');
  return { ...actual, playPronunciation: async () => ({ ok: false, canUseTts: false }) };
});

afterEach(cleanup);

// Level 1 record whose entry records one conversational and one written example sentence.
const RECORD = '41d48b35-b3b9-4d8c-878f-174bd46a0b65';

function exampleCards() {
  const word = words.find(w => w.id === RECORD);
  if (!word) throw new Error(`vocabulary record ${RECORD} is missing`);
  return render(<WordDetailContent word={word}/>).container.querySelectorAll('.detail-sentence-card');
}

describe('Recorded sentence style sits in the small card header row', () => {
  it.each([
    [RECORD, '爱'],
    ['2619f3bf-a6c2-490c-9f0b-dd529ee29746', '中国'],
  ])('requests whole-form idioms for exact Vocabulary record %s rather than a Character proxy', (id, hanzi) => {
    idiomSection.mockClear();
    const word = words.find(word => word.id === id);
    if (!word) throw new Error(`Missing recorded word ${id}`);
    render(<WordDetailContent word={word}/>);
    expect(idiomSection).toHaveBeenCalled();
    for (const [props] of idiomSection.mock.calls) {
      expect(props.entry.id).toBe(id);
      expect(props.entry.hanzi).toBe(hanzi);
    }
  });

  it('puts every recorded style pill in the header row above the Hanzi box', () => {
    const cards = exampleCards();
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      const pill = card.querySelector('.example-card-meta .phrase-style-pill');
      expect(pill).not.toBeNull();
      expect(['Conversational', 'Written']).toContain(pill!.textContent);
      // The header row is the card's first block, above the bordered Hanzi box.
      expect(card.firstElementChild).toBe(card.querySelector('.example-card-meta'));
      expect(card.querySelector('.sentence-example-glyphs')!.compareDocumentPosition(pill!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    }
  });

  it('keeps the style pill off the reading line', () => {
    for (const card of exampleCards()) {
      expect(card.querySelector('.sentence-pinyin .phrase-style-pill')).toBeNull();
      expect(card.querySelector('.sentence-card-tail .phrase-style-pill')).toBeNull();
    }
  });

  it('shows both recorded styles, conversational first', () => {
    const word = words.find(w => w.id === RECORD);
    if (!word) throw new Error(`vocabulary record ${RECORD} is missing`);
    const { container } = render(<WordDetailContent word={word}/>);
    // Two examples show by default; the shared show-all control exists only beyond that.
    const showAll = screen.queryByRole('button', { name: /^Show all/ });
    if (showAll) fireEvent.click(showAll);
    const labels = Array.from(container.querySelectorAll('.detail-sentence-card'))
      .map(card => card.querySelector('.example-card-meta .phrase-style-pill')?.textContent);
    expect(labels).toEqual(['Conversational', 'Written']);
  });
});
