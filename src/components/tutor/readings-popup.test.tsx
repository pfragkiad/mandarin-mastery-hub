import { readFileSync } from 'node:fs';
import type { ReviewedTranslationFile } from '@/lib/reviewed-translation-senses';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReadingsPopup, readingsDragDelta } from './readings-popup';

const pending: { resolve?: (value: ReviewedTranslationFile | null) => void } = {};
it('moves freely within the viewport and keeps every dragged edge reachable', () => {
  expect(readingsDragDelta(50, 100, 560, 1280)).toBe(50);
  expect(readingsDragDelta(-200, 100, 560, 1280)).toBe(-92);
  expect(readingsDragDelta(1000, 100, 560, 1280)).toBe(612);
});
vi.mock('@/lib/reviewed-translation-senses', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/reviewed-translation-senses')>();
  return { ...actual, loadReviewedTranslationSenses: () => new Promise<ReviewedTranslationFile | null>(resolve => { pending.resolve = resolve; }) };
});

/** The lazy reviewed partition must be ready before any source translation is painted. */
describe('Readings popup loading', () => {
  beforeEach(() => { delete pending.resolve; });
  it('shows only a placeholder until reviewed processing finishes', async () => {
    render(<ReadingsPopup count={1} glyph="千" items={[{ reading: 'qiān', meaning: 'thousand; (Cant.) a cheater, swindler' }]} speaker={() => null}/>);
    fireEvent.click(screen.getByRole('button', { name: 'All readings of 千: +1 reading' }));
    expect(screen.getByLabelText('Readings').getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText(/thousand/)).toBeNull();
    expect(screen.queryByText(/cheater/)).toBeNull();
    pending.resolve?.(null);
    await waitFor(() => expect(screen.getByText(/thousand/)).toBeTruthy());
    expect(screen.queryByLabelText('Readings')).toBeNull();
    expect(screen.getByText('Cantonese')).toBeTruthy();
  });
});

 it('keeps Unihan character-wide without assigning it a pinyin or speaker', async () => {
    const { container } = render(<ReadingsPopup count={1} glyph="为" overview={{ readings: ['wèi'], meaning: 'do, handle, govern, act; be' }} items={[{ reading: 'wèi', meaning: 'because of; for; to' }]} speaker={reading => <span aria-label={`Audio ${reading}`}/>}/>);
    fireEvent.click(screen.getByRole('button', { name: 'All readings of 为: +1 reading' }));
    pending.resolve?.(null);
    await waitFor(() => expect(screen.getByText('do, handle, govern, act; be')).toBeTruthy());
    const overview = container.ownerDocument.querySelector('.readings-overview');
    expect(overview).not.toBeNull();
    expect(overview?.querySelector('.pinyin')).toBeNull();
    expect(overview?.querySelector('[aria-label="Audio wèi"]')).toBeNull();
 });

 it('cleans the Unihan overview while retaining exact catalogue metadata', async () => {
    const reviewed = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
    const row = reviewed.entries['鸟']!['niǎo']!;
    render(<ReadingsPopup count={1} glyph="鸟" overview={{ readings: ['niǎo'], meaning: 'bird; Kangxi radical 196' }} items={[{ reading: row.pinyin, meaning: row.originalText }]} speaker={() => null}/>);
    fireEvent.click(screen.getByRole('button', { name: 'All readings of 鸟: +1 reading' }));
    pending.resolve?.(reviewed);
    await waitFor(() => expect(document.querySelector('.readings-overview-text')).toHaveTextContent('bird'));
    expect(document.querySelector('.readings-overview-text')?.textContent).toBe('bird');
    // MeaningText presents the parenthesised index as an italic note without literal brackets.
    expect(document.querySelector('.reading-translation-metadata')?.textContent).toContain('"bird" radical in Chinese characters Kangxi radical 196');
 });

 it('marks the designated primary reading in the opened form', async () => {
    const { container } = render(<ReadingsPopup count={2} glyph="了" primary="le" items={[{ reading: 'le', meaning: 'particle of completed action' }, { reading: 'liǎo', meaning: 'to finish' }]} speaker={() => null}/>);
    fireEvent.click(screen.getByRole('button', { name: 'All readings of 了: +2 readings' }));
    pending.resolve?.(null);
    await waitFor(() => expect(screen.getByText('particle of completed action')).toBeTruthy());
    const pills = container.ownerDocument.querySelectorAll('.primary-reading-pill');
    expect(pills).toHaveLength(1);
    expect(pills[0]?.textContent).toBe('Primary');
    expect(pills[0]?.closest('.reading-meaning')?.textContent).toContain('particle of completed action');
 });

 it('marks only the exact secondary opener as Current, retaining Primary', async () => {
    const { container } = render(<ReadingsPopup count={2} glyph="令" primary="lìng" currentReading="lǐng" items={[{ reading: 'lìng', meaning: 'to order; to command' }, { reading: 'líng', meaning: 'used in 脊令' }, { reading: 'lǐng', meaning: 'classifier for a ream of paper' }]} speaker={() => null}/>);
    fireEvent.click(screen.getByRole('button', { name: 'All readings of 令: +2 readings' }));
    pending.resolve?.(null);
    await waitFor(() => expect(screen.getByText('Current')).toBeTruthy());
    const current = container.ownerDocument.querySelectorAll('.current-reading-pill');
    expect(current).toHaveLength(1);
    expect(screen.queryByText('Secondary')).toBeNull();
    expect(current[0]?.closest('.reading-meaning')?.textContent).toContain('classifier for a ream of paper');
    expect(container.ownerDocument.querySelector('.primary-reading-pill')?.closest('.reading-meaning')?.textContent).toContain('to order');
    fireEvent.click(screen.getByRole('button', { name: 'Close all readings' }));
    fireEvent.click(screen.getByRole('button', { name: 'All readings of 令: +2 readings' }));
    await waitFor(() => expect(screen.getByText('Current')).toBeTruthy());
    expect(screen.getByText('Current').closest('.reading-meaning')?.textContent).toContain('classifier for a ream of paper');
 });
 it('does not mark primary-card openings as Current', async () => {
    render(<ReadingsPopup count={1} glyph="令" primary="lìng" currentReading="lìng" items={[{ reading: 'lìng', meaning: 'to order' }, { reading: 'lǐng', meaning: 'classifier for a ream of paper' }]} speaker={() => null}/>);
    fireEvent.click(screen.getByRole('button', { name: 'All readings of 令: +1 reading' }));
    pending.resolve?.(null);
    await waitFor(() => expect(screen.getByText('Primary')).toBeTruthy());
    expect(screen.queryByText('Current')).toBeNull();
 });

it('expands the exact fifth meaning with a green Current marker on every reading-form opening', async () => {
  const reviewed = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
  const rows = Object.values(reviewed.entries['令']!).map(row => ({ reading: row.pinyin, meaning: row.originalText }));
  render(<ReadingsPopup count={2} glyph="令" primary="lìng" currentMeaning={{ reading: 'lìng', text: 'honorific title' }} items={rows} speaker={() => null}/>);
  for (let opening = 0; opening < 2; opening++) {
    fireEvent.click(screen.getByRole('button', { name: 'All readings of 令: +2 readings' }));
    if (opening === 0) pending.resolve?.(reviewed);
    await waitFor(() => expect(screen.getByText('Current')).toBeVisible());
    const marker = screen.getByText('Current');
    expect(marker).toHaveClass('current-meaning-pill');
    expect(marker.closest('li')?.textContent).toBe('5honorific title Current');
    expect(screen.getByRole('button', { name: 'Translations for lìng' })).toHaveAttribute('data-state', 'open');
    expect(document.querySelector('.current-reading-pill')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Close all readings' }));
  }
});

it('marks the selected meaning in All meanings without changing its recorded order', async () => {
  const reviewed = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
  const row = reviewed.entries['令']!['lìng']!;
  render(<ReadingsPopup meanings count={8} glyph="令" currentMeaning={{ reading: 'lìng', text: 'honorific title' }} items={[{ reading: row.pinyin, meaning: row.originalText }]} speaker={() => null}/>);
  fireEvent.click(screen.getByRole('button', { name: 'All meanings of 令: +8 meanings' }));
  pending.resolve?.(reviewed);
  await waitFor(() => expect(screen.getByText('Current')).toBeVisible());
  expect(screen.getByText('Current').closest('li')?.textContent).toBe('5honorific title Current');
});
it('keeps reading Current and meaning Current independent', async () => {
  const reviewed = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
  render(<ReadingsPopup count={4} glyph="行" primary="xíng" currentReading="háng" currentMeaning={{ reading: 'háng', text: 'commercial firm' }} items={Object.values(reviewed.entries['行']!).map(row => ({ reading: row.pinyin, meaning: row.originalText }))} speaker={() => null}/>);
  fireEvent.click(screen.getByRole('button', { name: 'All readings of 行: +4 readings' }));
  pending.resolve?.(reviewed);
  await waitFor(() => expect(document.querySelector('.current-meaning-pill')).toBeVisible());
  expect(document.querySelector('.current-meaning-pill')?.closest('li')?.textContent).toBe('3commercial firm Current');
  expect(document.querySelector('.current-reading-pill')?.closest('.reading-meaning-reading')?.textContent).toBe('hángCurrent');
});
it('does not mark or expand a meaning absent from the exact settled reading', async () => {
  render(<ReadingsPopup count={1} glyph="令" currentMeaning={{ reading: 'lìng', text: 'honorific title' }} items={[{ reading: 'lìng', meaning: 'to order; classifier for paper' }]} speaker={() => null}/>);
  fireEvent.click(screen.getByRole('button', { name: 'All readings of 令: +1 reading' }));
  pending.resolve?.(null);
  await waitFor(() => expect(screen.getByText('to order')).toBeVisible());
  expect(screen.queryByText('Current')).toBeNull();
  expect(screen.getByRole('button', { name: 'Translations for lìng' })).toHaveAttribute('data-state', 'closed');
});

it('shows parenthetical target meanings for variant-only readings without changing their source text', async () => {
  const { hydrateCatalog } = await import('@/lib/catalog-store');
  const { readCatalog } = await import('@/test/catalog-fixture');
  hydrateCatalog(readCatalog());
  render(<ReadingsPopup count={1} glyph="厶" items={[{ reading: 'sī', meaning: 'old variant of 私 (sī)' }, { reading: 'mǒu', meaning: 'old variant of 某 (mǒu)' }]} speaker={() => null}/>);
  fireEvent.click(screen.getByRole('button', { name: 'All readings of 厶: +1 reading' }));
  pending.resolve?.(null);
  await waitFor(() => expect(screen.getByText('(private, personal; secret)')).toBeTruthy());
  expect(screen.getByText('(certain thing or person)')).toBeTruthy();
});
