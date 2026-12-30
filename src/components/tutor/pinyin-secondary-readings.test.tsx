// Sound chart "In a character": a character listed under a sound that is not its primary
// reading (觉 under jiào) keeps that exact reading, audio and meaning, is marked as a
// secondary reading with the shared readings form, and can be hidden by the remembered
// "Secondary entries" switch (off by default). Uses the real hydrated catalogue (test setup), so the
// classification comes from catalog-store isPrimaryReading, never from this file. The
// search assertions confirm a secondary match keeps the character's default record.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { SyllableCharacters } from './pinyin-characters';
import { TooltipProvider } from '@/components/ui/tooltip';
import { searchAll } from '@/lib/site-search';
import type { Tone } from '@/lib/pinyin-guide';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {},
  useSearch: () => ({}),
}));
vi.mock('./workspace', () => ({
  useOptionalWorkspace: () => null,
  useWorkspace: () => ({
    items: [], saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: false, pinyin: true, slow: false },
    catalogVersion: 1, theme: 'light',
  }),
}));

// Most cases inspect secondary cards, so they start with the switch turned on.
beforeEach(() => { localStorage.setItem('tutor.sound.primaryReadingsOnly', '0'); });
afterEach(() => { cleanup(); localStorage.clear(); });

const cardOf = (container: HTMLElement, glyph: string) =>
  [...container.querySelectorAll<HTMLElement>('.glyph-parent-card')].find(card => card.querySelector('.pinyin-character-glyphs')?.textContent?.includes(glyph));
const renderSound = (base: string, tone: Tone) => {
  const view = render(<TooltipProvider><SyllableCharacters base={base} tone={tone} backLabel="Sound chart" onLeave={() => {}}/></TooltipProvider>);
  // The list starts collapsed to its first rows.
  const showAll = screen.queryByRole('button', { name: /show all/i });
  if (showAll) fireEvent.click(showAll);
  return view;
};

// glyph, sound, tone, displayed reading, word of that reading's meaning, default reading, search queries
const cases = [
  ['觉', 'jiao', 4, 'jiào', 'nap', 'jué / jiào', 'jiao4'],
  ['泡', 'pao', 1, 'pāo', 'puffed', 'pào / pāo', 'pao1'],
  ['乐', 'yue', 4, 'yuè', 'music', 'lè / yuè / lào', 'yue4'],
  ['地', 'di', 4, 'dì', 'ground', 'de / dì', 'di4'],
] as const;

describe('Sound chart secondary readings', () => {
  it.each(cases)('%s stays listed under %s%i with its own reading, meaning and marker', (glyph, base, tone, reading, word) => {
    const { container } = renderSound(base, tone);
    const card = cardOf(container, glyph);
    expect(card).toBeDefined();
    expect(card?.querySelector('.example-pinyin-row .pinyin')?.textContent).toBe(reading);
    expect(card?.querySelector(`button[aria-label="Listen to character ${glyph}"]`)).not.toBeNull();
    expect(card?.querySelector('.glyph-usage-facts')?.textContent).toContain(word);
    expect(card?.querySelector('.sound-secondary-pill')?.textContent).toBe('Secondary reading');
    expect(card?.querySelector(`button[aria-label^="All readings of ${glyph}"]`)).not.toBeNull();
  });

  it('leads a secondary reading with its own first sense and offers its other meanings', () => {
    const { container } = renderSound('yue', 4);
    const card = cardOf(container, '乐');
    const meaning = card?.querySelector('.glyph-usage-meaning')?.textContent;
    expect(meaning).toContain('music');
    expect(meaning).not.toContain('happy');
    expect(meaning).not.toContain('surname Yue');
    expect(card?.querySelector('.glyph-usage-meaning .more-readings-badge')).toHaveAttribute('aria-label', 'All meanings of 乐: +1 meaning');
  });

  it('starts with Secondary readings off when nothing is remembered', () => {
    localStorage.clear();
    const { container } = renderSound('pao', 1);
    expect(screen.getByRole('switch', { name: 'Secondary readings' })).not.toBeChecked();
    expect(cardOf(container, '泡')).toBeUndefined();
  });

  it('does not mark a character under its primary reading', () => {
    const { container } = renderSound('jue', 2);
    const card = cardOf(container, '觉');
    expect(card?.querySelector('.example-pinyin-row .pinyin')?.textContent).toBe('jué');
    expect(card?.querySelector('.sound-secondary-pill')).toBeNull();
  });

  it('hides secondary readings with the remembered switch and restores them', () => {
    const { container } = renderSound('pao', 1);
    expect(cardOf(container, '泡')).toBeDefined();
    const toggle = screen.getByRole('switch', { name: 'Secondary readings' });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    const showAll = screen.queryByRole('button', { name: /show all/i });
    if (showAll) fireEvent.click(showAll);
    expect(cardOf(container, '泡')).toBeUndefined();
    expect(container.querySelector('.sound-secondary-pill')).toBeNull();
    expect(localStorage.getItem('tutor.sound.primaryReadingsOnly')).toBe('1');
    fireEvent.click(screen.getByRole('switch', { name: 'Secondary readings' }));
    const again = screen.queryByRole('button', { name: /show all/i });
    if (again) fireEvent.click(again);
    expect(cardOf(container, '泡')).toBeDefined();
  });

  it.each(cases)('search for the secondary reading or meaning of %s keeps its default record', (glyph, _base, _tone, _reading, word, defaultReading, query) => {
    for (const [text, mode] of [[query, 'pinyin'], [word, 'english']] as const) {
      const hit = searchAll([], text, false, Infinity, mode).find(item => item.kind === 'Character' && item.hanzi === glyph);
      expect(hit, `${glyph} ${text}`).toBeDefined();
      expect(hit && hit.kind === 'Character' ? hit.pinyin : undefined).toBe(defaultReading);
    }
  });
});
