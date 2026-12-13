import { beforeAll, describe, expect, it } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { catalog, characterRecording, hydrateCatalog, readingMeaning, readingMeanings } from './catalog-store';
import { cardReadingSplit } from './glyph-presentation';
import { libraryEntries } from './character-library';

beforeAll(() => hydrateCatalog(readCatalog()));

describe('source-reviewed additional pronunciations', () => {
  it.each([
    ['好', 'hào', 'fond of'], ['中', 'zhòng', 'hit a target'],
    ['行', 'háng', 'trade'], ['行', 'héng', '道行'], ['行', 'hàng', 'literary'], ['行', 'xìng', 'Taiwan'],
    ['長', 'cháng', 'length'], ['長', 'zhàng', 'Taiwan'], ['长', 'cháng', 'length'],
    ['几', 'jī', 'table'], ['角', 'jué', 'theatrical'], ['食', 'sì', 'feed'], ['食', 'yì', 'personal names'],
    ['骨', 'gū', '骨朵'], ['骨', 'gú', 'Taiwan MOE'],
  ])('pairs %s %s with its own sourced meaning and exact-tone recording', (glyph, reading, meaning) => {
    expect(readingMeaning(glyph, reading)).toContain(meaning);
    expect(characterRecording(glyph, reading)).toMatchObject({ glyph, reading, source: expect.any(String), license: expect.any(String) });
    const record = catalog.readingMeanings[glyph]!;
    expect(record.sourceLinks?.some(link => link.url.includes('zdic.net') || link.url.includes('moe.edu.tw'))).toBe(true);
    expect(record.combined).toBe(readCatalog().characters.find(row => row[0] === glyph)?.[2]);
  });

  it('keeps the original source-sensitive readings qualified rather than calling them universally wrong', () => {
    expect(readingMeaning('几', 'jǐ')).toContain('small table (Taiwan reading)');
    expect(readingMeaning('中', 'zhōng')).not.toContain('hit a target');
    expect(readingMeaning('長', 'zhǎng')).not.toContain('length');
    expect(readingMeaning('骨', 'gǔ')).not.toContain('骨碌');
  });

  it('separates mixed imported meanings on common characters and retains source-qualified compound uses', () => {
    expect(readingMeaning('为', 'wèi')).toContain('because of');
    expect(readingMeaning('为', 'wèi')).not.toContain('to do');
    expect(readingMeaning('为', 'wéi')).toContain('to do');
    expect(readingMeaning('种', 'zhǒng')).not.toContain('to plant');
    expect(readingMeaning('种', 'zhòng')).toContain('to plant');
    expect(readingMeaning('个', 'gě')).toContain('used in 自個兒');
    expect(readingMeaning('那', 'nuó')).toContain('(archaic)');
    expect(readingMeaning('重', 'chóng')).toContain('to repeat');
  });

  it('retains existing historical annotations under the source-attested readings', () => {
    expect(readingMeaning('否', 'fǒu')).not.toContain('hexagram');
    expect(readingMeaning('否', 'pǐ')).toContain('hexagram ䷋');
    expect(readingMeaning('屯', 'tún')).not.toContain('hexagram');
    expect(readingMeaning('屯', 'zhūn')).toContain('hexagram ䷂');
    expect(readingMeaning('参', 'cān')).not.toContain('ginseng');
    expect(readingMeaning('参', 'shēn')).toContain('ζ Orionis (Alnitak)');
    expect(readingMeaning('漸', 'jiān')).not.toContain('hexagram');
    expect(readingMeaning('漸', 'jiàn')).toContain('hexagram ䷴');
    expect(readingMeaning('賁', 'bēn')).not.toContain('hexagram');
    expect(readingMeaning('賁', 'bì')).toContain('hexagram ䷕');
    expect(readingMeaning('比', 'bì')).toContain('Guoyu reading');
    expect(readingMeaning('解', 'jiě')).toContain('modern MOE reading');
    expect(readingMeaning('解', 'xiè')).toContain('historical pronunciation tradition');
  });

  it('keeps surname, place, technical and regional senses on their sourced readings', () => {
    expect(readingMeaning('啜', 'chuài')).toBe('surname Chuai');
    expect(readingMeaning('啜', 'chuò')).toContain('sip');
    expect(readingMeaning('荨', 'xún')).toContain('hives');
    expect(readingMeaning('荨', 'qián')).toContain('nettle');
    expect(readingMeaning('溱', 'qín')).toContain('Jiangsu');
    expect(readingMeaning('溱', 'zhēn')).toContain('river');
    expect(readingMeaning('矽', 'xì')).toContain('Taiwan');
    expect(readingMeaning('幀', 'zhèng')).toContain('Taiwan');
    expect(readingMeaning('黽', 'miǎn')).toContain('place name');
    expect(readingMeaning('黽', 'měng')).toContain('frog');
    expect(readingMeaning('黽', 'méng')).toContain('historical pass');
    expect(readingMeaning('馴', 'xún')).toContain('Guoyu');
    expect(readingMeaning('馴', 'xùn')).toContain('teach');
  });

  it('limits added pronunciation notices to their own senses and conditions', () => {
    expect(readingMeaning('和', 'hàn')).toContain('and; together with; with');
    expect(readingMeaning('和', 'hàn')).not.toMatch(/harmonious|sum/);
    expect(readingMeaning('會', 'huǐ')).toContain('a moment');
    expect(readingMeaning('會', 'huǐ')).not.toMatch(/meeting|can;/);
    expect(readingMeaning('匹', 'pī')).toContain('horses');
    expect(readingMeaning('匹', 'pī')).not.toMatch(/cloth|horsepower/);
    expect(readingMeaning('多', 'duó')).toContain('how');
    expect(readingMeaning('多', 'duó')).not.toContain('many');
    expect(readingMeaning('一', 'yāo')).toContain('digit by digit');
    expect(readingMeaning('一', 'yāo')).not.toContain('throughout');
    expect(readingMeaning('的', 'di')).toContain('in poetry and songs');
    expect(readingMeaning('的', 'di')).not.toContain('bull');
    expect(readingMeaning('血', 'xiě')).toContain('blood');
    expect(readingMeaning('血', 'xuě')).toContain('blood');
    expect(readingMeaning('玩', 'wàn')).toContain('curio or antique');
  });

  it('distinguishes lexical ér from the non-syllabic ending and historical exact-form readings', () => {
    expect(readingMeaning('儿', 'ér')).toContain('child');
    expect(readingMeaning('儿', 'r')).toContain('no independent tone');
    expect(characterRecording('儿', 'r')).toBeNull();
    expect(readingMeaning('儿', 'rén')).toContain('person');
    expect(readingMeaning('兒', 'ní')).toContain('historical');
    expect(readingMeaning('儿', 'ní')).toBeUndefined();
  });

  it.each(['几', '行', '長', '角', '食', '骨'])('uses the same reviewed meaning split on the exact %s radical heading', glyph => {
    const entry = libraryEntries('Radicals').find(item => item.hanzi === glyph)!;
    expect(cardReadingSplit(glyph, entry.pinyin, entry.meaning)).toEqual(readingMeanings(glyph));
  });
});
