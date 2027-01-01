// ============= Test file =============
// In a small grid card the recorded sentence style (Conversational / Written) belongs to the
// card's shared header row above the Hanzi box — the same row and pill form the HSK level/ID
// and frequency-rank labels use in every other small grid card. It must never ride the
// reading line, where it used to compete with the speaker and the note's (i).
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { words } from '@/lib/mandarin';
import { WordCard, WordDetailContent } from './word-card';
import { groupVocabularyWords } from '@/lib/vocabulary-groups';
import { playPronunciation } from '@/lib/audio';
import { hydrateCharacterVariants, type CharacterVariantFile } from '@/lib/character-variants';
import { readFileSync } from 'node:fs';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {},
  // The card's kind switch reads the current page to decide whether it may switch.
  useLocation: () => '/vocabulary',
  useSearch: () => ({}),
}));
const browsingPreferences = vi.hoisted(() => ({ includeTraditional: true }));
vi.mock('./workspace', () => ({
  useOptionalWorkspace: () => null,
  useWorkspace: () => ({
    items: [], saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: browsingPreferences.includeTraditional, pinyin: true, meaning: true, slow: false, cardExamplesLinks: false },
    catalogVersion: 0, theme: 'light', wordFrequencyVersion: 0, ensureWordFrequency: vi.fn(),
  }),
}));
// The detail body's own chrome is not under test here: only the example cards' header row is.
vi.mock('./detail-sheet', async importOriginal => ({ ...(await importOriginal<typeof import('./detail-sheet')>()), DetailSheet: () => null }));
vi.mock('./writing-practice', () => ({ StrokesPage: () => null }));
vi.mock('./record-detail-title', () => ({ RecordDetailTitle: ({ meaning, meaningExtra, formSwitch, pinyinContent, source }: { meaning?: string; meaningExtra?: ReactNode; formSwitch?: ReactNode; pinyinContent?: ReactNode; source?: ReactNode }) =>
  <header>{pinyinContent}<h2>{meaning}{meaningExtra}</h2><span>{source}</span>{formSwitch}</header> }));
const idiomSection = vi.hoisted(() => vi.fn((_props: { entry: { id: string; hanzi: string } }) => null));
vi.mock('./glyph-usage', () => ({ WrittenFormIdiomsSection: idiomSection }));
vi.mock('./lesson-links', () => ({
  WordLessonIndicator: () => null, WordLessonsSection: () => null, wordLessonCount: () => 0,
}));
vi.mock('./word-etymology', () => ({ wordEtymologyRequests: () => [] }));
vi.mock('./use-pronunciation-availability', () => ({
  usePronunciationAvailability: vi.fn(() => true),
}));
vi.mock('./source-info', async importOriginal => ({ ...(await importOriginal<typeof import('./source-info')>()), SourceInfo: () => null }));
// Only playback is stubbed: the real module still answers which recordings exist.
vi.mock('@/lib/audio', async () => {
  const actual = await vi.importActual<typeof import('@/lib/audio')>('@/lib/audio');
  return { ...actual, playPronunciation: vi.fn(async () => ({ ok: false, canUseTts: false })) };
});

afterEach(() => { cleanup(); browsingPreferences.includeTraditional = true; });

// Level 1 record whose entry records one conversational and one written example sentence.
const RECORD = '41d48b35-b3b9-4d8c-878f-174bd46a0b65';

function exampleCards() {
  const word = words.find(w => w.id === RECORD);
  if (!word) throw new Error(`vocabulary record ${RECORD} is missing`);
  return render(<WordDetailContent word={word}/>).container.querySelectorAll('.detail-sentence-card');
}

describe('Recorded sentence style sits in the small card header row', () => {
  it('keeps the unified word form selector when Traditional browsing is excluded', () => {
    browsingPreferences.includeTraditional = false;
    const word = groupVocabularyWords(words).find(item => item.id === '344de6da-967d-4b73-be0e-4c50afb60628');
    if (!word) throw new Error('Missing 没有');
    render(<WordDetailContent word={word}/>);
    expect(screen.getByRole('group', { name: 'Script forms of 没有' })).toHaveTextContent('沒有');
    expect(screen.getByRole('heading', { name: /do not have/ })).toHaveTextContent('to not be');
  });
  it('integrates the reviewed form and meanings into the normal card heading', () => {
    hydrateCharacterVariants(JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8')) as CharacterVariantFile);
    const word = groupVocabularyWords(words).find(item => item.id === '344de6da-967d-4b73-be0e-4c50afb60628');
    if (!word) throw new Error('Missing 没有');
    render(<WordDetailContent word={word}/>);
    expect(screen.queryByRole('region', { name: 'Related recorded forms' })).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Script forms of 没有' })).toHaveTextContent('沒有');
    expect(screen.getByRole('group', { name: 'Script forms of 没有' })).toHaveTextContent('Simplified');
    expect(screen.getByRole('group', { name: 'Script forms of 没有' })).toHaveTextContent('Traditional');
    expect(screen.getByRole('button', { name: 'One-to-one pair: 没有 and 沒有' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /do not have/ })).toHaveTextContent('to not be');
    expect(screen.getByText(/Additional recorded forms and meanings: CC-CEDICT/)).toBeInTheDocument();
    expect(screen.queryByText('CC BY-SA 4.0')).not.toBeInTheDocument();
  });

  it('uses the secondary reading without borrowing the 恶心 HSK recording', async () => {
    const word = groupVocabularyWords(words).find(item => item.entry?.hsk_index === 3944);
    if (!word) throw new Error('Missing 恶心');
    vi.mocked(playPronunciation).mockClear();
    render(<WordDetailContent word={word}/>);
    expect(screen.getByRole('group', { name: 'Script forms of 恶心' })).toHaveTextContent('惡心');
    expect(screen.getByRole('group', { name: 'Script forms of 恶心' })).toHaveTextContent('噁心');
    expect(screen.queryByRole('button', { name: /One-to-one pair/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /All readings of 恶心/ }));
    const secondarySpeaker = screen.getByRole('button', { name: 'Listen to 恶心 ě xīn' });
    expect(secondarySpeaker).toHaveClass('tile-speaker', 'audio-tts-only');
    fireEvent.click(secondarySpeaker);
    await waitFor(() => expect(playPronunciation).toHaveBeenCalledWith(
      expect.objectContaining({ text: '恶心', reading: 'ě xīn', audio: null }), false));
  });
  it('uses the same readings disclosure on Grid and List cards', () => {
    const word = groupVocabularyWords(words).find(item => item.entry?.hsk_index === 3944);
    if (!word) throw new Error('Missing 恶心');
    const { rerender, container } = render(<WordCard word={word}/>);
    expect(screen.getByRole('button', { name: /All readings of 恶心/ })).toBeInTheDocument();
    expect(screen.getByText('Traditional forms')).toBeInTheDocument();
    expect(container.querySelector('.word-open button')).toBeNull();
    rerender(<WordCard word={word} list/>);
    expect(screen.getByRole('button', { name: /All readings of 恶心/ })).toBeInTheDocument();
  });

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
