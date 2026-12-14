import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReadingMeanings } from './reading-meanings';

vi.mock('./meaning-text', () => ({ MeaningText: ({ text }: { text: string }) => <>{text}</> }));
vi.mock('./pointed-meaning', () => ({ PointedParts: () => null }));
vi.mock('@/lib/catalog-store', () => ({ groupReadingMeanings: () => [] }));

describe('Reading accordion', () => {
  it('keeps the first indexed meaning visible and expands only the remaining meanings', () => {
    const { container } = render(<ReadingMeanings translationPopup items={[
      { reading: 'hé', meaning: 'and; together with; (math.) sum; (sports) to draw; to tie' },
    ]}/>);
    const trigger = screen.getByRole('button', { name: 'Translations for hé' });
    expect(trigger.querySelector('.translation-sense-number')?.textContent).toBe('1');
    expect(trigger.querySelector('.translation-sense-text')?.textContent).toBe('and; together with');
    expect(trigger.querySelector('.reading-more-senses')?.textContent).toBe('+2 more');
    fireEvent.click(trigger);
    expect(Array.from(container.querySelectorAll('.translation-senses .translation-sense-number')).map(el => el.textContent)).toEqual(['2', '3']);
    expect(Array.from(container.querySelectorAll('.translation-senses .translation-sense-text')).map(el => el.textContent)).toEqual(['(math.) sum', '(sports) to draw; to tie']);
  });
  it('allows only one translation entry open at a time, including closing the active entry', () => {
    render(<ReadingMeanings translationPopup items={[
      { reading: 'hé', meaning: 'and; (math.) sum' },
      { reading: 'huò', meaning: 'mix; classifier for rinses' },
    ]}/>);
    const first = screen.getByRole('button', { name: 'Translations for hé' });
    const second = screen.getByRole('button', { name: 'Translations for huò' });
    fireEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(second);
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(second.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(second);
    expect(second.getAttribute('aria-expanded')).toBe('false');
  });
  it('keeps speakers independent and single-sense entries non-expandable', () => {
    const play = vi.fn();
    render(<ReadingMeanings translationPopup speaker={reading => <button onClick={play}>Play {reading}</button>} items={[
      { reading: 'hé', meaning: 'and; (math.) sum' },
      { reading: 'hú', meaning: 'to complete a set in mahjong or playing cards' },
    ]}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Play hé' }));
    expect(play).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Translations for hé' }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button', { name: 'Translations for hú' })).toBeNull();
  });
});