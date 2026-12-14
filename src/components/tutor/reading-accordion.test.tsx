import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { ReadingMeanings } from './reading-meanings';
import type { ReviewedTranslationReading } from '@/lib/reviewed-translation-senses';
import type { ReviewedTranslationFile } from '@/lib/reviewed-translation-senses';

vi.mock('./meaning-text', () => ({ MeaningText: ({ text }: { text: string }) => <>{text}</> }));
vi.mock('./pointed-meaning', () => ({ PointedParts: () => null }));
vi.mock('@/lib/catalog-store', () => ({ groupReadingMeanings: () => [] }));

describe('Reading accordion', () => {
  it('keeps measure words and catalogue identifiers outside the numbered sense count', () => {
    const data = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
    const record = data.entries['鳥']!['niǎo']!;
    const { container } = render(<ReadingMeanings translationPopup items={[{ reading: record.pinyin, meaning: record.originalText }]} reviewed={{ [record.pinyin]: record }}/>);
    const trigger = screen.getByRole('button', { name: 'Translations for niǎo' });
    expect(trigger.querySelector('.reading-more-senses')?.textContent).toBe('+2 more');
    expect(container.querySelector('.reading-translation-metadata')?.textContent).toContain('Kangxi radical 196');
    expect(container.querySelector('.reading-translation-metadata')?.textContent).toContain('CL:');
    expect(container.querySelector('.reading-translation-metadata .translation-sense-number')).toBeNull();
  });
  it('uses the exact reviewed partition for the first sense and remaining count', () => {
    const reviewed = {
      pinyin: 'liǎo', region: null, originalText: 'to finish; to understand (as in 了解)',
      sourceUnits: [{ text: 'to finish', start: 0, end: 9 }, { text: 'to understand (as in 了解)', start: 11, end: 35 }],
      senses: [
        { kind: 'meaning', labels: [], glosses: ['to finish'], sourceUnits: [0], notes: [] },
        { kind: 'meaning', labels: [], glosses: ['to understand (as in 了解)'], sourceUnits: [1], notes: [] },
      ], measure_words: [], pronunciationNotes: [], confidence: 'high', review: false,
    } satisfies ReviewedTranslationReading;
    render(<ReadingMeanings translationPopup items={[{ reading: 'liǎo', meaning: reviewed.originalText }]} reviewed={{ liǎo: reviewed }}/>);
    const trigger = screen.getByRole('button', { name: 'Translations for liǎo' });
    expect(trigger.querySelector('.translation-sense-text')?.textContent).toBe('to finish');
    expect(trigger.querySelector('.reading-more-senses')?.textContent).toBe('+1 more');
    fireEvent.click(trigger);
    expect(screen.getByText('to understand (as in 了解)')).toBeTruthy();
  });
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
