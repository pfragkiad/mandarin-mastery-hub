import { describe, expect, it } from 'vitest';
import { fishPinyinSyllables, fishPronunciationText } from './fish-pronunciation';

const tagged = (reading: string) => `<|phoneme_start|>${reading}<|phoneme_end|>`;

describe('Fish Chinese pronunciation control', () => {
  it('keeps both syllables for rare source-context words', () => {
    expect(fishPronunciationText('䗚蟭', 'bó jiāo')).toBe(`${tagged('bo2')}${tagged('jiao1')}`);
    expect(fishPronunciationText('𥐞碭', 'máng dàng')).toBe(`${tagged('mang2')}${tagged('dang4')}`);
  });
  it('pins 大学生 to its recorded dàxuéshēng reading', () => {
    expect(fishPronunciationText('大学生', 'dàxuéshēng')).toBe(
      `${tagged('da4')}${tagged('xue2')}${tagged('sheng1')}`,
    );
  });

  it('retains sentence punctuation and supports numbered pinyin', () => {
    expect(fishPronunciationText('重庆。', 'chong2qing4')).toBe(`${tagged('chong2')}${tagged('qing4')}。`);
    expect(fishPronunciationText('我是大学生。', 'Wǒ shì dàxuéshēng.')).toBe(
      `${tagged('wo3')}${tagged('shi4')}${tagged('da4')}${tagged('xue2')}${tagged('sheng1')}。`,
    );
  });

  it('keeps a recorded neutral final syllable', () => {
    expect(fishPinyinSyllables('tāmen')).toEqual(['ta1', 'men5']);
    expect(fishPronunciationText('他们', 'tāmen')).toBe(`${tagged('ta1')}${tagged('men5')}`);
  });

  it('fails closed when the recorded reading cannot align exactly', () => {
    expect(fishPronunciationText('大学生', null)).toBeNull();
    expect(fishPronunciationText('大学生', 'daxuesheng')).toBeNull();
    expect(fishPronunciationText('大学生', 'dàxué')).toBeNull();
    expect(fishPronunciationText('大学生', 'dà/xué/shēng')).toBeNull();
    expect(fishPronunciationText('好玩儿', 'hǎowánr')).toBeNull();
  });
});
