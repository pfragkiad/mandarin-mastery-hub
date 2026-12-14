import { describe, expect, it } from 'vitest';
import { hasMultipleTranslationSenses, translationQualifier, translationSenses } from './translation-senses';

describe('detailed translation presentation', () => {
  it('omits dropdowns for single entries while retaining them for multiple senses', () => {
    expect(hasMultipleTranslationSenses([{ meaning: 'to complete a set in mahjong or playing cards' }])).toBe(false);
    expect(hasMultipleTranslationSenses([{ meaning: 'and; together with' }])).toBe(true);
    expect(hasMultipleTranslationSenses([{ meaning: 'blend' }, { meaning: 'mix' }])).toBe(true);
  });
  it('numbers semicolon-separated senses without splitting parenthetical notes', () => {
    expect(translationSenses('surname He; (joining two nouns) and; with (Taiwan pr. [han4]); (literary) harmonious'))
      .toEqual(['surname He', '(joining two nouns) and', 'with (Taiwan pr. [han4])', '(literary) harmonious']);
    expect(translationSenses('sum (math.; old usage); to make peace')).toEqual(['sum (math.; old usage)', 'to make peace']);
  });
  it('keeps malformed source notation intact', () => {
    expect(translationSenses('sum (math.; to make peace')).toEqual(['sum (math.; to make peace']);
  });
  it('presents explicit usage labels but retains character references as prose', () => {
    expect(translationQualifier('(literary)')).toBe('literary');
    expect(translationQualifier('(joining two nouns)')).toBe('joining two nouns');
    expect(translationQualifier('(Taiwan pr. [han4])')).toBe('Taiwan pr. [han4]');
    expect(translationQualifier('(variant of 和[he2])')).toBeNull();
  });
  it('uses pills only at the start of an entry, never for a note within it', () => {
    expect(translationQualifier('(literary)', ' ')).toBe('literary');
    expect(translationQualifier('(literary)', 'harmonious ')).toBeNull();
    expect(translationQualifier('(Taiwan pr. [han4])', 'with ')).toBeNull();
    expect(translationQualifier('(hé)', 'old variant of 和 ')).toBeNull();
  });
});