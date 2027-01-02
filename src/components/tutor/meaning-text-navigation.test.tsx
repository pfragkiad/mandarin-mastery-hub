import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { Word } from '@/lib/mandarin';
import { MeaningText } from './meaning-text';

const workspace = vi.hoisted(() => ({ current: null as null | {
  vocabularyReady: boolean;
  items: Word[];
  vocabularySearchWords: Word[];
  ensureVocabularySearch: () => void;
} }));

vi.mock('./workspace', () => ({
  useOptionalWorkspace: () => workspace.current,
  useWorkspace: () => { throw new Error('WorkspaceProvider is required'); },
}));
vi.mock('./meaning-reading', () => ({
  MeaningReading: ({ reading, glyph, bare = false, stacked = false }: { reading: string; glyph: string; bare?: boolean; stacked?: boolean }) =>
    <span aria-label={`Listen to ${glyph} ${reading}`} className={stacked ? 'example-pinyin-row' : undefined}>{bare ? reading : `(${reading})`}</span>,
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, search, children, resetScroll: _resetScroll, ...rest }: { to: string; search: Record<string, unknown>; children: ReactNode; resetScroll?: boolean }) =>
    <a {...rest} href={`${to}?${new URLSearchParams(Object.entries(search).map(([key, value]) => [key, String(value)]))}`}>{children}</a>,
  useNavigate: () => vi.fn(),
}));

const chair: Word = {
  id: 'word-chair',
  hanzi: '椅子',
  pinyin: 'yǐ zi',
  meaning: 'chair',
  type: '',
  collection: '',
  level: '',
  sentence: '',
  translation: '',
  entryKind: 'word',
};

afterEach(() => { workspace.current = null; });

describe('structured dictionary example navigation', () => {
  it('uses the shared right-side chevron instead of linking the Hanzi', () => {
    workspace.current = { vocabularyReady: true, items: [chair], vocabularySearchWords: [chair], ensureVocabularySearch: vi.fn() };
    const html = renderToStaticMarkup(<MeaningText text='noun suffix, as in 椅子 (yǐ zi) "chair"' stackExamples/>);

    expect(html).toContain('class="dictionary-example-hanzi"');
    expect(html).not.toContain('meaning-word-link');
    expect(html).toContain('card-open-action small-card-target');
    expect(html).toContain('Click to open 椅子');
    expect(html).toContain('href="/vocabulary?');
    expect(html).toContain('tab=word');
    expect(html).toContain('word=word-chair');
    expect(html.match(/<a /g)).toHaveLength(1);
  });

  it('keeps an unmatched example inert rather than guessing a destination', () => {
    workspace.current = { vocabularyReady: true, items: [], vocabularySearchWords: [], ensureVocabularySearch: vi.fn() };
    const html = renderToStaticMarkup(<MeaningText text='noun suffix, as in 椅子 (yǐ zi) "chair"' stackExamples/>);

    expect(html).toContain('class="dictionary-example-hanzi"');
    expect(html).not.toContain('card-open-action');
    expect(html).not.toContain('<a ');
  });
});
