import { describe, expect, it } from 'vitest';
import { learnerNote } from './learner-note';

describe('learnerNote', () => {
  it('hides developer, editorial and generic template notes', () => {
    const hidden = [
      'Revised to exemplify the headword naturally using vocabulary from HSK 3.0 Levels 1–2.',
      'Original sense-specific editorial draft; sentence pinyin is mechanically assisted and needs language review.',
      'Newly authored editorial example using the target headword in a contextual construction; independent linguistic review remains outstanding.',
      'Individually written sense-specific sentence, not a generic POS template; pinyin is mechanically assisted and requires review.',
      'Owner-accepted review revision.',
      'A short spoken example using 懂.',
      'Editorial mapping to the existing POS taxonomy; the exact syllabus label is retained in syllabus_pos_zh.',
      'The Chinese syllabus includes parenthesized POS uses that may be taught at later levels; the listed POS tags are broader than the main Level 4 sense.',
      'Tatoeba contributors (CC BY 2.0 FR).',
    ];
    for (const note of hidden) expect(learnerNote(note)).toBeNull();
  });

  it('keeps genuine learner grammar and usage notes', () => {
    const kept = [
      '爱 expresses strong affection here; 家 can refer both to the home and to one’s family.',
      'Sentence-final 吧 softens a proposal into a friendly suggestion to go together.',
      'Ordinal prefix before numerals.',
    ];
    for (const note of kept) expect(learnerNote(note)).toBe(note);
  });
});