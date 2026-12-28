import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { drillPool, TypeDrill } from './pinyin-drills';
import type { PinyinData } from '@/lib/pinyin-guide';

// Exact neutral word recordings must never become isolated-syllable questions,
// even when the same syllables have valid confusable alternatives.
const recording = { url: '/recording.mp3', ms: 800 };
const data: PinyinData = {
  syllables: [
    { base: 'ba', initial: 'b', final: 'a', tones: [1, 2, 3, 4, 5], note: null },
    { base: 'pa', initial: 'p', final: 'a', tones: [1, 2, 3, 4, 5], note: null },
    { base: 'ma', initial: 'm', final: 'a', tones: [5], note: null },
  ],
  recordings: Object.fromEntries(['ba', 'pa'].flatMap(base => [1, 2, 3, 4, 5].map(tone => [`${base}${tone}`, recording]))),
  neutral: Object.fromEntries(['ba', 'pa', 'ma'].map(base => [`${base}5`, {
    ...recording, word: base === 'ba' ? '吧' : base === 'pa' ? '琶' : '吗', reading: base,
    entryId: null, hskIndex: null, source: 'Test fixture', license: 'Test fixture', recordingKind: 'word',
  }])),
  inventorySource: { name: 'Test fixture', url: '', license: '' },
  audioSource: { name: 'Test fixture', url: '', license: '' },
};

describe('Pinyin game tone eligibility', () => {
  afterEach(cleanup);
  for (const mode of ['tones', 'alikes', 'type'] as const) {
    it(`${mode} asks only tones 1–4, including with active filters`, () => {
      for (const filters of [{ initial: '', final: '' }, { initial: 'b', final: 'a' }]) {
        const pool = drillPool(data, mode, filters);
        expect(pool.length).toBeGreaterThan(0);
        expect([...new Set(pool.map(sound => sound.tone))].sort()).toEqual([1, 2, 3, 4]);
        expect(pool.some(sound => sound.base === 'ma')).toBe(false);
      }
    });
  }
  it('does not offer neutral-tone comparison playback for a typed answer', () => {
    const play = vi.fn().mockResolvedValue(undefined);
    render(<TypeDrill data={data} player={{ play, stop: vi.fn(), playing: null, error: '', sequencing: false, sequence: vi.fn().mockResolvedValue(undefined), clearError: vi.fn() }}
      filters={{ initial: 'b', final: 'a' }} onFilters={vi.fn()} slow={false} onSlow={vi.fn()}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Start · 4 sounds' }));
    expect(play).toHaveBeenCalledWith(expect.objectContaining({ base: 'ba', tone: expect.any(Number) }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Your answer in pinyin' }), { target: { value: 'ba5' } });
    fireEvent.click(screen.getByRole('button', { name: /^Check$/ }));
    expect(screen.getByText('Not quite')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^What you typed$/ })).toBeNull();
    expect(play).not.toHaveBeenCalledWith(expect.objectContaining({ tone: 5 }));
  });
});