// ============= Test file =============
// Start's random tone-pair card is a listening card: its own Details action opens the exact
// tone pair, so the external "Web" example search has no place there. Every other full word
// card keeps that button whenever the "Web search links" preference is on, so the rule must be
// per-card, never a global preference change.
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { words } from '@/lib/mandarin';
import { WordCard } from './word-card';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {},
  useSearch: () => ({}),
}));
const state = vi.hoisted(() => ({ cardExamplesLinks: true }));
vi.mock('./workspace', () => ({
  useOptionalWorkspace: () => null,
  useWorkspace: () => ({
    items: [], saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: true, pinyin: true, meaning: true, slow: false, cardExamplesLinks: state.cardExamplesLinks },
    catalogVersion: 0, theme: 'light',
  }),
}));
vi.mock('./detail-sheet', () => ({ DetailSheet: () => null }));
vi.mock('./record-detail-title', () => ({ RecordDetailTitle: () => null }));
vi.mock('./glyph-usage', () => ({ WrittenFormIdiomsSection: () => null }));
vi.mock('./lesson-links', () => ({
  WordLessonIndicator: () => null, WordLessonsSection: () => null, wordLessonCount: () => 0,
}));
vi.mock('./word-etymology', () => ({ wordEtymologyRequests: () => [] }));
vi.mock('./use-pronunciation-availability', () => ({
  usePronunciationAvailability: () => ({ available: false, canTts: false }),
}));
vi.mock('./source-info', async importOriginal => ({ ...(await importOriginal<typeof import('./source-info')>()), SourceInfo: () => null }));
vi.mock('@/lib/audio', async () => {
  const actual = await vi.importActual<typeof import('@/lib/audio')>('@/lib/audio');
  return { ...actual, playPronunciation: async () => ({ ok: false, canUseTts: false }) };
});

afterEach(() => { cleanup(); state.cardExamplesLinks = true; });

// Level 1 word record: an ordinary word, so the footer offers the external search.
const RECORD = '41d48b35-b3b9-4d8c-878f-174bd46a0b65';
const word = () => {
  const found = words.find(w => w.id === RECORD);
  if (!found) throw new Error(`vocabulary record ${RECORD} is missing`);
  return found;
};

describe('Start tone-pair card has no external Web search button', () => {
  it('drops the Web button from a card that asks for it, while the preference stays on', () => {
    render(<WordCard word={word()} hidePractice hideInternetSearch open={false}/>);
    expect(screen.queryByText('Web')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Open details for / })).toBeInTheDocument();
  });

  it('keeps the Web button on an ordinary word card with the same preference', () => {
    render(<WordCard word={word()} open={false}/>);
    expect(screen.getByText('Web')).toBeInTheDocument();
  });
});
