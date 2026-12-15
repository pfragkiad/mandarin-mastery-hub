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
  it('shows 的 grammar once under de and references it from its recorded alternatives', () => {
    const data = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
    const reviewed = data.entries['的'];
    if (!reviewed) throw new Error('Missing 的 readings');
    const { container } = render(<ReadingMeanings translationPopup primary="de" reviewed={reviewed}
      speaker={reading => <button>Play {reading}</button>}
      items={Object.values(reviewed).map(record => ({ reading: record.pinyin, meaning: record.originalText }))}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Translations for de' }));
    const rows = Array.from(container.querySelectorAll('.reading-accordion-item'));
    const row = (reading: string) => rows.find(element => element.querySelector('.pinyin')?.textContent === reading);
    expect(row('de')?.querySelectorAll('.translation-sense-number')).toHaveLength(3);
    expect(row('dì')?.querySelectorAll('.translation-sense-number')).toHaveLength(1);
    expect(row('dì')?.textContent).toContain("bull's-eye; target");
    expect(row('di')?.querySelectorAll('.translation-sense-number')).toHaveLength(0);
    for (const reading of ['dì', 'di']) {
      expect(row(reading)?.textContent).toContain('Alternative reading of de in poetry and songs');
      expect(row(reading)?.textContent).not.toContain('possessive particle');
      expect(screen.getByRole('button', { name: `Play ${reading}` })).toBeTruthy();
    }
    expect(row('dī')?.textContent).toContain('a taxi');
    expect(row('dí')?.textContent).toContain('really and truly');
  });
  it('retains alternative meanings when the source reading is absent', () => {
    const data = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
    const record = data.entries['的']?.['di'];
    if (!record) throw new Error('Missing di reading');
    render(<ReadingMeanings translationPopup reviewed={{ di: record }} items={[{ reading: 'di', meaning: record.originalText }]}/>);
    expect(screen.getByRole('button', { name: 'Translations for di' }).textContent).toContain('possessive particle');
  });
  it('keeps measure words in their reading as metadata outside numbered senses', () => {
    const data = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
    const record = data.entries['鳥']!['niǎo']!;
    const { container } = render(<ReadingMeanings translationPopup items={[{ reading: record.pinyin, meaning: record.originalText }]} reviewed={{ [record.pinyin]: record }}/>);
    const trigger = screen.getByRole('button', { name: 'Translations for niǎo' });
    expect(trigger.querySelector('.reading-more-senses')?.textContent).toBe('+2 more');
    expect(container.querySelector('.reading-translation-metadata')?.textContent).toContain('Kangxi radical 196');
    expect(container.querySelector('.reading-translation-metadata')?.textContent).not.toContain('CL:');
    expect(container.querySelector('.reading-classifier')?.textContent).toContain('Classifier');
    expect(container.querySelector('.reading-classifier')?.textContent).toContain('隻 / 只 (zhī)');
    expect(container.querySelector('.reading-classifier .translation-sense-number')).toBeNull();
    expect(container.querySelectorAll('.reading-accordion-item')).toHaveLength(1);
  });
  it('attaches 觉’s classifier to sleep while separating 吨’s Cantonese sense', () => {
    const data = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
    const jiao = data.entries['觉']!['jiào']!;
    const { container: sleep } = render(<ReadingMeanings translationPopup items={[{ reading: jiao.pinyin, meaning: jiao.originalText }]} reviewed={{ jiào: jiao }}/>);
    expect(sleep.querySelector('.reading-meaning:not(.reading-classifier)')?.textContent).toContain('a nap; a sleep');
    expect(sleep.querySelectorAll('.reading-accordion-item')).toHaveLength(1);
    expect(sleep.querySelector('.reading-meaning .reading-classifier')?.textContent).toContain('Classifier');
    expect(sleep.querySelector('.reading-classifier')?.textContent).toContain('場 / 场 (cháng)');

    const dun = data.entries['吨']!['dūn']!;
    const { container } = render(<ReadingMeanings translationPopup items={[{ reading: dun.pinyin, meaning: dun.originalText }]} reviewed={{ dūn: dun }}/>);
    expect(container.querySelector('.reading-meaning:not(.reading-cantonese)')?.textContent).toContain('metric ton');
    expect(container.querySelector('.reading-meaning:not(.reading-cantonese)')?.textContent).not.toContain('babble');
    expect(container.querySelector('.reading-cantonese .translation-cantonese')?.textContent).toBe('Cantonese');
    expect(container.querySelector('.reading-cantonese')?.textContent).toContain('to babble, gibberish');
    expect(container.querySelectorAll('.reading-meaning-reading .pinyin')).toHaveLength(2);
  });
  it('retains an original Cantonese sense when the later reviewed reading omits it', () => {
    const data = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;
    const record = data.entries['呢']!['ne']!;
    const { container } = render(<ReadingMeanings translationPopup items={[{ reading: 'ne', meaning: record.originalText }, { reading: 'ní', meaning: 'dense wool fabric (used for coats and jackets)' }]} sourceItems={[{ reading: 'ne', meaning: 'interrogative or emphatic final; (Cant.) this' }]} reviewed={{ ne: record }}/>);
    expect(container.querySelector('.reading-cantonese')?.textContent).toContain('this');
    expect(container.querySelector('.reading-meaning:not(.reading-cantonese)')?.textContent).not.toContain('(Cant.)');
  });
  it('does not create an empty main entry for a Cantonese-only record', () => {
    const { container } = render(<ReadingMeanings translationPopup items={[{ reading: 'dāi', meaning: '(Cant.) a necktie, a tire' }]}/>);
    expect(container.querySelectorAll('.reading-meaning')).toHaveLength(1);
    expect(container.querySelector('.translation-cantonese')?.textContent).toBe('Cantonese');
    expect(container.querySelector('.translation-sense-text')?.textContent).toContain('a necktie, a tire');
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
  it('keeps several translation entries open at once, each closing on its own', () => {
    render(<ReadingMeanings translationPopup items={[
      { reading: 'hé', meaning: 'and; (math.) sum' },
      { reading: 'huò', meaning: 'mix; classifier for rinses' },
    ]}/>);
    const first = screen.getByRole('button', { name: 'Translations for hé' });
    const second = screen.getByRole('button', { name: 'Translations for huò' });
    fireEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(second);
    expect(first.getAttribute('aria-expanded')).toBe('true');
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
  it('marks only the designated primary reading with a Primary pill', () => {
    const { container } = render(<ReadingMeanings translationPopup primary="le" items={[
      { reading: 'le', meaning: 'particle of completed action' },
      { reading: 'liǎo', meaning: 'to finish; to understand (as in 了解)' },
    ]}/>);
    const pills = container.querySelectorAll('.primary-reading-pill');
    expect(pills).toHaveLength(1);
    expect(pills[0]?.textContent).toBe('Primary');
    expect(pills[0]?.closest('.reading-meaning')?.textContent).toContain('particle of completed action');
  });
  it('marks the primary reading once, never its Cantonese usage row', () => {
    const { container } = render(<ReadingMeanings translationPopup primary="dūn" items={[
      { reading: 'dūn', meaning: 'metric ton; (Cant.) to babble, gibberish' },
    ]}/>);
    expect(container.querySelectorAll('.primary-reading-pill')).toHaveLength(1);
    expect(container.querySelector('.reading-cantonese .primary-reading-pill')).toBeNull();
  });
  it('leaves every row unmarked when no primary reading is designated', () => {
    const { container } = render(<ReadingMeanings translationPopup items={[
      { reading: 'hé', meaning: 'and; (math.) sum' },
      { reading: 'huò', meaning: 'mix; classifier for rinses' },
    ]}/>);
    expect(container.querySelectorAll('.primary-reading-pill')).toHaveLength(0);
  });
});
