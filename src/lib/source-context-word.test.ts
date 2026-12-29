import { describe, expect, it } from 'vitest';
import { fixtureEntries, fixtureCategories, entryToWord } from './data-contract';
import { impliedReadingNote, sourceContextWord } from './source-context-word';
import type { CatalogRow } from './catalog-store';

const makeWord = () => entryToWord({ ...fixtureEntries[0]!, sourceName: 'Meaning reference context', simplified: '驫驫水',
  pinyinDisplay: '', tokens: [], audio: null, meanings: ['(source context) river name (in 驫驫水)'],
  studyMetadata: { source: { sourceName: 'context', sourceVersion: '1', sourceId: '1' }, sourceSha256: '', taxonomyVersion: '1', primaryTopicId: '', topicIds: [], primaryPosId: '', posIds: [], posLabels: [], posNote: null, verificationStatus: 'draft', meaningSource: { reference_occurrences: [
    { forms: ['驫驫水', '骉骉水'], owner: 'supplement:驫', field: 'piāo' },
  ] } },
}, fixtureCategories);
const characters: CatalogRow[] = [['驫', 'biāo', '', ''], ['水', 'shuǐ', '', '']];
describe('Source-context word presentation', () => {
  it('omits only repeated own-word scope and retains the source qualification', () => {
    const word = makeWord();
    expect(sourceContextWord(word, characters).meaning).toBe('(source context) river name');
    expect(word.meaning).toBe('(source context) river name (in 驫驫水)');
    expect(sourceContextWord({ ...word, hanzi: '骉骉水' }, characters).meaning).toBe('(source context) river name');
    expect(sourceContextWord({ ...word, meaning: '(source context) name (in 倱伅)' }, characters).meaning).toContain('(in 倱伅)');
  });
  it('uses exact contextual piāo rather than the unrelated primary biāo, without changing source pinyin', () => {
    const word = makeWord();
    const shown = sourceContextWord(word, characters);
    expect(shown.pinyin).toBe('piāo piāo shuǐ');
    expect(impliedReadingNote(shown)).toContain('word pronunciation is not recorded');
    expect(shown.entry?.pinyinDisplay).toBe('');
    expect(shown.audio).toBeNull();
  });
  it('uses the secondary tí reading scoped to 媞媞, never the primary shì', () => {
    const word = makeWord();
    const entry = { ...word.entry!, simplified: '媞媞', studyMetadata: { ...word.entry!.studyMetadata!, meaningSource: { reference_occurrences: [{ forms: ['媞媞'], owner: 'supplement:媞', field: 'tí' }] } } };
    expect(sourceContextWord({ ...word, hanzi: '媞媞', entry }, [['媞', 'shì / tí', '', '']]).pinyin).toBe('tí tí');
  });
  it('leaves the whole reading unavailable when a character is missing or ambiguous', () => {
    expect(sourceContextWord(makeWord(), []).pinyin).toBe('');
    expect(sourceContextWord(makeWord(), [['水', 'shuǐ / shui', '', '']]).pinyin).toBe('');
  });
  it('does not read a metadata field named meaning as a syllable', () => {
    const word = makeWord();
    const entry = { ...word.entry!, studyMetadata: { ...word.entry!.studyMetadata!, meaningSource: {
      reference_occurrences: [{ forms: ['驫驫水'], owner: 'supplement:驫', field: 'meaning' }],
    } } };
    expect(sourceContextWord({ ...word, entry }, characters).pinyin).toBe('biāo biāo shuǐ');
    expect(sourceContextWord({ ...word, entry }, []).pinyin).toBe('');
  });
  it('never replaces a recorded word reading or infers for ordinary lexical entries', () => {
    expect(sourceContextWord({ ...makeWord(), pinyin: 'recorded' }, characters).pinyin).toBe('recorded');
    const word = entryToWord(fixtureEntries[0]!, fixtureCategories);
    expect(sourceContextWord(word, characters)).toBe(word);
  });
});