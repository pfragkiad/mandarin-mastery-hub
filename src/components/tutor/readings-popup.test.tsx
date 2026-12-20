import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReadingsPopup, readingsDragDelta } from './readings-popup';

const pending: { resolve?: (value: null) => void } = {};
it('moves freely within the viewport and keeps every dragged edge reachable', () => {
  expect(readingsDragDelta(50, 100, 560, 1280)).toBe(50);
  expect(readingsDragDelta(-200, 100, 560, 1280)).toBe(-92);
  expect(readingsDragDelta(1000, 100, 560, 1280)).toBe(612);
});
vi.mock('@/lib/reviewed-translation-senses', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/reviewed-translation-senses')>();
  return { ...actual, loadReviewedTranslationSenses: () => new Promise<null>(resolve => { pending.resolve = resolve; }) };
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
    expect(screen.getAllByText('Secondary')).toHaveLength(2);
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
