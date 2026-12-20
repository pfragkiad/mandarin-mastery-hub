// ============= Test file =============
// Owner rule (2026-12-18): in a small grid card the frequency rank leads the header row and the
// identity pills (HSK level/ID, …) follow it — the same order the full Words/Phrases grid card
// uses (word-card.tsx renders UsageLabel before WordIdentityPills). The pill must never come
// first, because the rank is what the learner scans across a list.
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { WordSmallCard } from './word-small-card';
import { WorkspaceProvider } from './workspace';
import { TooltipProvider } from '@/components/ui/tooltip';
import { hydrateWordFrequency, type WordFrequencyFile } from '@/lib/word-frequency';
import type { Word } from '@/lib/mandarin';
import type { Entry } from '@/lib/data-contract';

// jsdom has no ResizeObserver; the shared card body only uses it to re-measure after layout.
class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, search, ...props }: { children?: ReactNode; to?: string; search?: Record<string, unknown> } & Record<string, unknown>) =>
    <a href={`${to ?? ''}${search ? `?${new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)]))}` : ''}`} {...props}>{children}</a>,
  useNavigate: () => () => {},
  useSearch: () => ({}),
}));

// A recorded HSK word with an official ID, so the card has both a rank and an HSK pill to order.
const entry = { entryKind: 'word', hskLevel: 5, hsk_index: 3030, simplified: '似的', traditional: null } as unknown as Entry;
const word: Word = {
  id: 'word-shide', hanzi: '似的', pinyin: 'shìde', meaning: 'as though; like',
  type: 'word', collection: 'HSK', level: '5', sentence: '', translation: '',
  hskId: 3030, entryKind: 'word', entry,
};

const measurement = { rank: 1504, count: 10, percent: 0.01, perMillion: 1, cumulativePercent: 1, contextCount: 10, contextPercent: 1, sourceRow: 1 };
const sourceFile = (label: string) => ({
  label, unit: 'word' as const,
  source: { name: label, version: '1', register: '', url: '', publication: '', attribution: '', reuseStatus: '' },
  contextUnit: 'words',
  statistics: { types: 1, tokenDenominator: 1000, maxRank: 2000, topPercent: 1, exportedTypes: 1, exportedMaxRank: 1504, topRankCoverage: {} },
  words: { '似的': measurement },
});
const frequency = {
  schemaVersion: 1, unit: 'word', snapshotDate: '2026-01-01', sourceManifestSha256: 'x',
  entries: { 'word-shide': { simplified: '似的', traditional: null } },
  wordFrequencySources: { subtlex: sourceFile('Subtitles'), chipola: sourceFile('Podcasts') },
} as unknown as WordFrequencyFile;

afterEach(() => { cleanup(); localStorage.clear(); });

describe('Small word card header order', () => {
  it('puts the frequency rank before the HSK pill', () => {
    hydrateWordFrequency(frequency);
    const { container } = render(<TooltipProvider><WorkspaceProvider><WordSmallCard word={word}/></WorkspaceProvider></TooltipProvider>);
    const rank = container.querySelector('.example-card-meta .component-reuse-label');
    const pill = container.querySelector('.example-card-meta .hsk-level-pill');
    expect(rank?.textContent).toBe('Subtitles #1,504');
    expect(pill?.textContent).toBe('HSK L5/#3030');
    // The rank must precede the pill in the header row's own reading order.
    expect(rank!.compareDocumentPosition(pill!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
