import { describe, expect, it } from 'vitest';
import { words } from './mandarin';
import { characterMeaning, wordEntryLead, wordLead, uniqueFormSenses } from './vocabulary-meaning';

// Owner rule: a character never inherits a same-glyph word's translation.
describe('character translations stay the character\'s own', () => {
  it('keeps 和 and 谢 free of their word entries\' translations', () => {
    expect(characterMeaning('和', 'hé', 'harmony, peace; peaceful, calm')).toBe('harmony, peace; peaceful, calm');
    expect(characterMeaning('谢', 'xiè', 'thank; decline')).toBe('thank; decline');
  });
});

describe('script-form translation merging', () => {
  it('keeps only the traditional senses the simplified form does not give (会 / 會)', () => {
    expect(uniqueFormSenses(['can; know how; assemble, meet together; meeting'], 'to assemble, meet together; a meeting; an organization')).toBe('an organization');
  });
  it('collapses a traditional translation that only adds articles or "to"', () => {
    expect(uniqueFormSenses(['dispute, fight'], 'to dispute, fight')).toBe('');
  });
  it('keeps genuinely different senses whole (制 / 製)', () => {
    expect(uniqueFormSenses(['system; overpower'], 'manufacture; produce')).toBe('manufacture; produce');
  });
});

// Owner rule: word entries lead with their first sense and keep the rest behind "+N meanings",
// each entry on its own; HSK-assigned translations stay whole.
describe('word entry leads', () => {
  it('splits the two 谢 entries separately: xiè "to thank" +3, Xiè "surname Xie" whole', () => {
    const entries = words.filter(word => word.hanzi === '谢');
    const thank = entries.find(word => word.pinyin === 'xiè');
    const surname = entries.find(word => word.pinyin === 'Xiè');
    expect(thank && wordLead(thank)).toEqual({ lead: 'to thank', more: 3 });
    expect(surname && wordLead(surname)).toEqual({ lead: 'surname Xie', more: 0 });
  });
  it('shortens an HSK word with labelled senses (于 +2) but keeps short classifier/surname glosses whole', () => {
    const yu = '(of time or place) in; at; on; (indicating any indirect relation) to; toward; vis-à-vis; with regard to; for; (indicating a source) from; out of';
    expect(wordEntryLead({ meaning: yu, kind: 'word', hsk: true })).toEqual({ lead: '(of time or place) in; at; on', more: 2 });
    const bag = 'bag; package; to wrap; classifier for packages';
    expect(wordEntryLead({ meaning: bag, kind: 'word', hsk: true })).toEqual({ lead: bag, more: 0 });
    expect(wordEntryLead({ meaning: 'surname; to be surnamed', kind: 'word', hsk: true }).more).toBe(0);
    expect(wordEntryLead({ meaning: yu, kind: 'phrase', hsk: false })).toEqual({ lead: yu, more: 0 });
  });
});
