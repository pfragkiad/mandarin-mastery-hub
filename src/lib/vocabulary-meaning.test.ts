import { describe, expect, it } from 'vitest';
import { words } from './mandarin';
import { characterMeaning, dictionaryMeanings, wordEntryLead, wordLead, uniqueFormSenses, vocabularyLedMeaning } from './vocabulary-meaning';

describe('vocabulary-led character translations', () => {
  it('puts the same-glyph vocabulary translation before the character translation (和)', () => {
    expect(characterMeaning('和', 'hé', 'harmony, peace; peaceful, calm')).toBe('and; with; harmony, peace; peaceful, calm');
  });
  it('removes character meanings the vocabulary already gives (爱, 八)', () => {
    expect(vocabularyLedMeaning('爱', 'ài', 'love, be fond of, like', [{ pinyin: 'ài', meaning: 'love; like' }])).toBe('love; like; be fond of');
    expect(vocabularyLedMeaning('八', 'bā', 'eight; all around, all sides', [{ pinyin: 'bā', meaning: 'eight' }])).toBe('eight; all around, all sides');
  });
  it('leaves an identical translation unchanged', () => {
    expect(vocabularyLedMeaning('x', 'a', 'same', [{ pinyin: 'a', meaning: 'same' }])).toBe('same');
  });
  // Owner rule: a non-HSK dictionary word leads a character with its first ordinary meaning
  // only — never its surname entry or its whole sense list; HSK words keep leading in full.
  it('leads 谢 with "to thank" only, without the surname or the other dictionary senses', () => {
    const shown = characterMeaning('谢', 'xiè', 'thank; decline');
    expect(shown).toBe('to thank; decline');
    expect(shown).not.toContain('surname');
    expect(shown).not.toContain('wither');
  });
  // Owner rule: the dictionary meanings a character card leaves out sit behind "+N meanings".
  it('counts the three further dictionary senses of 谢 and none for an HSK-led character (和)', () => {
    const further = dictionaryMeanings('谢', 'xiè');
    expect(further.more).toBe(3);
    expect(further.items).toHaveLength(1);
    expect(further.items[0]?.reading).toBe('xiè');
    expect(further.items[0]?.meaning).toContain('to wither');
    expect(further.items[0]?.meaning).not.toContain('surname');
    expect(dictionaryMeanings('和', 'hé').more).toBe(0);
  });
  it('keeps every HSK word translation of the same glyph and reading', () => {
    expect(vocabularyLedMeaning('会', 'huì', 'assemble', [{ pinyin: 'huì', meaning: 'can; know how' }, { pinyin: 'huì', meaning: 'meeting' }])).toBe('can; know how; meeting; assemble');
  });
  it('never fronts a word read differently from the card', () => {
    expect(vocabularyLedMeaning('长', 'zhǎng', 'grow; chief', [{ pinyin: 'cháng', meaning: 'long' }])).toBe('grow; chief');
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
