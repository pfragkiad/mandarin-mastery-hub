import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { libraryEntries } from '@/lib/character-library';
import { glyphLead } from '@/lib/vocabulary-meaning';
import { loadReviewedTranslationSenses, type ReviewedTranslationFile } from '@/lib/reviewed-translation-senses';
import { CharacterMeaningsBadge } from './reading-speakers';
import { DecompositionTree } from './decomposition-tree';

vi.mock('./workspace', () => ({ useWorkspace: () => ({
  preferences: { includeTraditional: true, pinyin: true, soundChartLinks: false },
  items: [], saved: [], toggleSaved: () => {}, catalogVersion: 0, theme: 'light',
}) }));
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: () => false }));
vi.mock('./sentence-section', () => ({ SentenceHints: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('./lesson-hints', () => ({
  useLessonHints: () => ({ enabled: false }),
  HintChar: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children, className }: { children: React.ReactNode; className?: string }) => <a className={className}>{children}</a> }));
vi.mock('@/lib/reviewed-translation-senses', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/reviewed-translation-senses')>(),
  loadReviewedTranslationSenses: vi.fn(async () => JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile),
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

it.each([390, 1280])('keeps lexical preview, count and four expanded senses consistent at %spx', async width => {
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(width);
  try {
    for (const kind of ['Characters', 'Components'] as const) {
      const record = libraryEntries(kind).find(item => item.hanzi === '車')!;
      expect(glyphLead(kind, record.hanzi, record.pinyin, record.meaning).lead).toBe('car; vehicle');
      render(<CharacterMeaningsBadge kind={kind} glyph={record.hanzi} reading={record.pinyin} meaning={record.meaning}/>);
      expect(loadReviewedTranslationSenses).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: 'All meanings of 車: +3 meanings' }));
      await waitFor(() => expect(screen.getByText('machine')).toBeVisible());
      expect(screen.getByText('car; vehicle')).toBeVisible();
      expect(screen.getByText('to shape with a lathe')).toBeVisible();
      expect(screen.getByText('surname Che')).toBeVisible();
      expect(document.querySelectorAll('.translation-sense-number')).toHaveLength(4);
      cleanup();
      vi.clearAllMocks();
    }
  } finally { vi.restoreAllMocks(); }
});

it('opens the radical’s own two senses without fetching or borrowing the lexical partition', async () => {
  const record = libraryEntries('Radicals').find(item => item.hanzi === '車')!;
  render(<CharacterMeaningsBadge kind="Radicals" glyph={record.hanzi} reading={record.pinyin} meaning={record.meaning}/>);
  fireEvent.click(screen.getByRole('button', { name: 'All meanings of 車: +1 meaning' }));
  await waitFor(() => expect(screen.getByText('carry in a cart')).toBeVisible());
  expect(screen.getByText('cart, vehicle')).toBeVisible();
  expect(document.querySelectorAll('.translation-sense-number')).toHaveLength(2);
  expect(screen.queryByText('machine')).toBeNull();
  expect(screen.queryByText('surname Che')).toBeNull();
  expect(loadReviewedTranslationSenses).not.toHaveBeenCalled();
});

it('uses the compact component lead in the decomposition tile and preserves expansion access', () => {
  const { container } = render(<DecompositionTree node={{ glyph: '車', position: 'root' }}/>);
  const meaning = container.querySelector('.decomposition-meaning');
  expect(meaning?.textContent).toBe('car; vehicle+3 meanings');
  expect(meaning?.textContent).not.toMatch(/machine|lathe|surname/);
  expect(screen.getByRole('button', { name: 'All meanings of 車: +3 meanings' })).toBeVisible();
});
