import { describe, expect, it } from 'vitest';
import { act, render } from '@testing-library/react';
import { words } from '@/lib/mandarin';
import { SearchHitContent } from './search-hit-content';
import { WorkspaceProvider } from './workspace';
import { catalog } from '@/lib/catalog-store';
import { characterMeaning } from '@/lib/vocabulary-meaning';

const dian = (level: number) => words.find(w => w.hanzi === '点' && w.entry?.hskLevel === level)!;

describe('SearchHitContent', () => {
  it('shows HSK level and part of speech so 点 HSK 1 and HSK 2 differ', () => {
    const one = render(<SearchHitContent hit={{ kind: 'Word', word: dian(1) }}/>).container;
    const two = render(<SearchHitContent hit={{ kind: 'Word', word: dian(2) }}/>).container;
    expect(one.querySelector('.hsk-level-pill')?.textContent).toBe('HSK 1');
    expect(two.querySelector('.hsk-level-pill')?.textContent).toBe('HSK 2');
    expect(two.querySelector('.hit-pos')?.textContent).toBe('(Verb) ');
    expect(one.querySelector('.hit-pos')?.textContent).not.toBe('(Verb) ');
  });
  // HSK 3.0 stores the advanced band as the single number 7 while naming it "7-9", so the badge
  // must never print a bare "7" (data-contract's formatHskLevel owns that mapping).
  it('names the advanced band 7-9', () => {
    const seven = words.find(w => w.entry?.hskLevel === 7)!;
    const c = render(<SearchHitContent hit={{ kind: 'Word', word: seven } as never}/>).container;
    expect(c.querySelector('.hsk-level-pill')?.textContent).toBe('HSK 7-9');
  });
  it('要 search cards show only yào’s primary meaning with its reviewed count', async () => {
    const row = catalog.characters.find(item => item[0] === '要')!;
    let c!: HTMLElement;
    await act(async () => {
      c = render(<WorkspaceProvider><SearchHitContent interactive hit={{ kind: 'Character', hanzi: '要', pinyin: row[1], meaning: characterMeaning(row[0], row[1], row[2]), note: '' }}/></WorkspaceProvider>).container;
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    const meaning = c.querySelector('.hit-meaning');
    expect(meaning?.textContent).toContain('to want');
    expect(meaning?.textContent).toContain('+8 meanings');
    expect(meaning?.textContent).not.toContain('to need');
  });
  it('glyph hits get no HSK pill', () => {
    const c = render(<SearchHitContent hit={{ kind: 'Characters', hanzi: '点', pinyin: 'diǎn', meaning: 'dot', note: '' } as never}/>).container;
    expect(c.querySelector('.hsk-level-pill')).toBeNull();
  });
  // Phrases and idioms never print a type before the meaning: their label is the placeholder
  // "Example Phrase" / "Unspecified", and the meaning line is one clamped row whose whole width
  // belongs to the translation.
  it('phrase and idiom hits print no type, so the translation keeps the whole line', () => {
    const phrase = { id: 'p1', hanzi: '爸爸爱看中文电影。', pinyin: 'bàba ài kàn Zhōngwén diànyǐng.', meaning: 'Dad loves watching Chinese-language movies', type: 'Example Phrase', collection: '', level: '', sentence: '', translation: '', entryKind: 'phrase' };
    const idiom = { id: 'i1', hanzi: '坚定不移', pinyin: 'jiān dìng bù yí', meaning: 'firm and unwavering', type: 'Unspecified', collection: '', level: '', sentence: '', translation: '', entryKind: 'idiom' };
    for (const word of [phrase, idiom]) {
      const c = render(<SearchHitContent hit={{ kind: 'Word', word } as never}/>).container;
      expect(c.querySelector('.hit-pos')).toBeNull();
      expect(c.querySelector('.hit-meaning')?.textContent).toBe(word.meaning);
    }
  });
});
