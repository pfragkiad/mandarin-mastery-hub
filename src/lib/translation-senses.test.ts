import { describe, expect, it } from 'vitest';
import { groupedTranslationSenses, hasMultipleTranslationSenses, pronunciationNote, translationQualifier, translationSenses } from './translation-senses';

describe('detailed translation presentation', () => {
  it('omits dropdowns for single entries while retaining them for multiple senses', () => {
    expect(hasMultipleTranslationSenses([{ meaning: 'to complete a set in mahjong or playing cards' }])).toBe(false);
    expect(hasMultipleTranslationSenses([{ meaning: 'and; together with; with' }])).toBe(false);
    expect(hasMultipleTranslationSenses([{ meaning: 'to combine a powdery substance (flour, plaster etc) with water; Taiwan pr. [huo4]' }])).toBe(false);
    expect(hasMultipleTranslationSenses([{ meaning: 'to mix; classifier for rinses of clothes' }])).toBe(true);
  });
  it('splits recorded glosses without splitting parenthetical notes', () => {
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
    expect(translationQualifier('(joining two nouns)', '(Taiwan reading) ')).toBe('joining two nouns');
    expect(translationQualifier('(literary)', '(variant of 和) ')).toBeNull();
    expect(translationQualifier('(literary)', 'harmonious ')).toBeNull();
    expect(translationQualifier('(Taiwan pr. [han4])', 'with ')).toBeNull();
    expect(translationQualifier('(hé)', 'old variant of 和 ')).toBeNull();
  });
  const texts = (meaning: string) => groupedTranslationSenses([meaning]).map(sense => sense.glosses.map(gloss => gloss.text).join('; '));
  it('starts a sense only at a usage label or classifier, joining other glosses', () => {
    expect(texts('to mix (ingredients) together; to blend; classifier for rinses of clothes; classifier for boilings of medicinal herbs'))
      .toEqual(['to mix (ingredients) together; to blend', 'classifier for rinses of clothes', 'classifier for boilings of medicinal herbs']);
    expect(texts('(Taiwan reading) (joining two nouns) and; together with; with')).toEqual(['(Taiwan reading) (joining two nouns) and; together with; with']);
  });
  it('lists surnames and variant pointers after the meanings, variant pointers last', () => {
    expect(texts('old variant of 和 (hé); surname He; (joining two nouns) and; together with; with (Taiwan pr. [han4]); (math.) sum; to make peace; (sports) to draw; to tie; (bound form) harmonious; (bound form) Japan; Japanese; (literary) harmonious (variant of 和 (hé))'))
      .toEqual(['(joining two nouns) and; together with; with (Taiwan pr. [han4])', '(math.) sum; to make peace', '(sports) to draw; to tie', '(bound form) harmonious', '(bound form) Japan; Japanese', '(literary) harmonious (variant of 和 (hé))', 'surname He', 'old variant of 和 (hé)']);
    expect(texts('surname Huan; to pay back; to return')).toEqual(['to pay back; to return', 'surname Huan']);
  });
  it('attaches a whole-gloss pronunciation note to the preceding sense instead of numbering it', () => {
    expect(groupedTranslationSenses(['to combine a powdery substance (flour, plaster etc) with water; Taiwan pr. [huo4]']))
      .toEqual([{ glosses: [{ text: 'to combine a powdery substance (flour, plaster etc) with water', source: 0 }], notes: ['Taiwan pr. [huo4]'] }]);
    expect(pronunciationNote('(Taiwan pr. [han4])')).toBe('Taiwan pr. [han4]');
    expect(pronunciationNote('(to sb\'s poem)')).toBeNull();
  });
});
