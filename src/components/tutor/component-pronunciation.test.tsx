import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ComponentPronunciation } from './component-pronunciation';
import { playCharacter } from '@/lib/catalog-store';
import { usePronunciationAvailability } from './use-pronunciation-availability';
vi.mock('./workspace', () => ({ useOptionalWorkspace: () => null, useWorkspace: () => ({ preferences: { slow: false } }) }));
vi.mock('@/lib/catalog-store', async original => ({ ...await original<object>(), characterRecording: () => null, playCharacter: vi.fn(async () => null) }));
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: vi.fn((_recording: boolean, reading: string | null) => Boolean(reading)) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('uses the exact component reading for 木', () => {
  render(<ComponentPronunciation glyph="木"/>);
  fireEvent.click(screen.getByRole('button', { name: 'Listen to 木' }));
  expect(playCharacter).toHaveBeenCalledWith('木', false, 'mù');
});
it('uses the recorded family fallback for ⻗', () => {
  render(<ComponentPronunciation glyph="⻗"/>);
  fireEvent.click(screen.getByRole('button', { name: 'Listen to 雨' }));
  expect(playCharacter).toHaveBeenCalledWith('雨', false, 'yǔ');
});
it('does not invent a reading for unknown parts', () => {
  render(<ComponentPronunciation glyph="?"/>);
  fireEvent.click(screen.getByRole('button', { name: 'No audio available for ?' }));
  expect(playCharacter).not.toHaveBeenCalled();
});

it('speaks 青字头 as a component name for 龶', () => {
  render(<ComponentPronunciation glyph="龶"/>);
  fireEvent.click(screen.getByRole('button', { name: 'Listen to 青字头' }));
  expect(playCharacter).toHaveBeenCalledWith('青字头', false, 'qīngzìtóu');
  expect(usePronunciationAvailability).toHaveBeenCalledWith(false, 'qīngzìtóu', '青字头');
});

it('speaks the divination and table family readings', () => {
  const { rerender } = render(<ComponentPronunciation glyph="⺊"/>);
  fireEvent.click(screen.getByRole('button', { name: /^Listen to 卜(?: bǔ)?$/ }));
  expect(playCharacter).toHaveBeenCalledWith('卜', false, 'bǔ');
  rerender(<ComponentPronunciation glyph="𠘨"/>);
  fireEvent.click(screen.getByRole('button', { name: /^Listen to 几(?: jī)?$/ }));
  expect(playCharacter).toHaveBeenCalledWith('几', false, 'jī');
});

it('offers ice speech for ⺀ only under a recorded ice-family owner', () => {
  const { rerender } = render(<ComponentPronunciation glyph="⺀"/>);
  expect(screen.getByRole('button', { name: 'No audio available for ⺀' })).toBeDisabled();
  rerender(<ComponentPronunciation glyph="⺀" position="bottom" owner="冬"/>);
  fireEvent.click(screen.getByRole('button', { name: 'Listen to 冫' }));
  expect(playCharacter).toHaveBeenCalledWith('冫', false, 'bīng');
});

it('gives a stroke-group heading the same translation rule as its Decomposition row', async () => {
  // Owner rule: both surfaces share breakdownMeaning and the decomposition record lookup.
  const { breakdownMeaning } = await import('./decomposition-tree');
  const { decompositionGlyphIndex } = await import('@/lib/character-library');
  for (const glyph of ['丁', '女', '雨', '口']) {
    const card = decompositionGlyphIndex()[glyph];
    const expected = breakdownMeaning(glyph, null, null, card);
    expect(expected).not.toBe('');
    const { container, unmount } = render(<ComponentPronunciation glyph={glyph} showMeaning/>);
    expect(container.querySelector('.stroke-component-meaning')?.textContent).toBe(expected);
    unmount();
  }
});

it('keeps a stroke-group heading free of reading and meaning pills', () => {
  // Owner rule (2026-12-28): the stroke container stays minimal — gloss only, no "+N" pills.
  const { container } = render(<ComponentPronunciation glyph="丁" showMeaning/>);
  expect(container.querySelector('.stroke-component-meaning')?.textContent).toBe('male adult');
  expect(container.textContent).not.toMatch(/\+\d+ (?:reading|meaning)/);
});
