import { readCatalog } from '@/test/catalog-fixture';
import { beforeAll, describe, expect, it } from 'vitest';
import fs from 'fs';
import { catalog, groupReadingMeanings, hydrateCatalog, primaryReadings, readingMeaning, readingMeanings, type CatalogData } from './catalog-store';
import { cardReadingSplit } from './glyph-presentation';
import { characterMeaning } from './vocabulary-meaning';
import { libraryEntries } from './character-library';

const read = (f: string) => JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8'));
let data: CatalogData;
beforeAll(() => {
  data = readCatalog();
  hydrateCatalog(data, read('radical-identities.json'), read('radical-strokes.json'));
});

describe('meaning for each reading', () => {
  it('pairs 艮 senses with the right tone in actual character, radical and component library entries', () => {
    for (const kind of ['Characters', 'Radicals', 'Components'] as const) {
      const entry = libraryEntries(kind).find(item => item.hanzi === '艮')!;
      expect(entry.pinyin).toBe('gěn / gèn');
      const split = cardReadingSplit(entry.hanzi, entry.pinyin, entry.meaning);
      expect(split?.map(item => item.reading)).toEqual(['gěn', 'gèn']);
      expect(split?.[0]?.meaning).toContain('blunt; straightforward');
      expect(split?.[1]?.meaning).toContain('mountain trigram');
      expect(cardReadingSplit(entry.hanzi, entry.pinyin, `${entry.meaning}; changed sense`)).toBeNull();
      expect(cardReadingSplit(entry.hanzi, 'gěn', entry.meaning)).toBeNull();
    }
  });

  it('cards show only the original readings and count the added ones', () => {
    const shown = (glyph: string) => catalog.characters.find(item => item[0] === glyph)![1];
    expect(shown('和')).toBe('hé / hè / hú / huó / huò / hàn');
    expect(primaryReadings('和', shown('和'))).toEqual({ pinyin: 'hé', added: 5 });
    expect(primaryReadings('差', shown('差'))).toEqual({ pinyin: 'chà / chā', added: 2 });
    expect(primaryReadings('大', shown('大'))).toEqual({ pinyin: 'dà', added: 1 });
    // Nothing added (地), a replaced reading (剖) or an unknown row keeps the full recorded line.
    expect(primaryReadings('地', shown('地'))).toEqual({ pinyin: shown('地'), added: 0 });
    expect(primaryReadings('剖', shown('剖'))).toEqual({ pinyin: shown('剖'), added: 0 });
    expect(primaryReadings('和', 'hé / hè')).toEqual({ pinyin: 'hé / hè', added: 0 });
  });

  it('地 pairs the adverbial particle with de and land senses with dì in the Advanced drawer; cards keep the original', () => {
    const row = catalog.characters.find(item => item[0] === '地')!;
    const split = [
      { reading: 'de', meaning: 'structural particle marking an adverbial' },
      { reading: 'dì', meaning: 'ground; land; earth; soil; region' },
    ];
    expect(readingMeanings('地')).toEqual(split);
    expect(cardReadingSplit(row[0], row[1], row[2])).toEqual(split);
    expect(characterMeaning(row[0], row[1], row[2])).toBe('earth; soil, ground; region');
    expect(row[2]).toBe('earth; soil, ground; region');
  });

  it('了 liǎo means to finish / to understand, not the particle', () => {
    expect(readingMeaning('了', 'liǎo')).toBe('to finish; to understand (as in 了解)');
  });

  it('了 le is the particle of completed action', () => {
    expect(readingMeaning('了', 'le')).toBe('particle of completed action');
  });

  it('keeps the original order before the separately attested additional reading', () => {
    expect(readingMeanings('了')?.map(item => item.reading)).toEqual(['le', 'liǎo', 'liào']);
    expect(readingMeaning('了', 'liào')).toBe('unofficial variant of 瞭 (liào)');
  });

  it('a character without a reviewed reading mapping keeps its combined meaning (no split)', () => {
    expect(readingMeanings('字')).toBeNull();
    expect(readingMeaning('字', 'zì')).toBeUndefined();
  });

  it('separates common polyphones and preserves historical names and units under their attested reading', () => {
    expect(readingMeaning('都', 'dōu')).toBe('all; both; entirely; even; already');
    expect(readingMeaning('都', 'dū')).toContain('capital city');
    expect(readingMeaning('炔', 'quē')).toContain('alkyne');
    expect(readingMeaning('炔', 'guì')).toBe('surname Gui');
    expect(readingMeaning('麃', 'páo')).toBe('a kind of deer (archaic)');
    expect(readingMeaning('麃', 'biāo')).toBe('to weed; to till');
    expect(readingMeaning('斗', 'dǒu')).toContain('8th lunar mansion');
    expect(readingMeaning('斗', 'dòu')).not.toContain('lunar');
  });

  it('shares regional meanings instead of manufacturing a semantic distinction', () => {
    expect(groupReadingMeanings(readingMeanings('誰')!)).toMatchObject([
      { readings: ['shuí', 'shéi'], meaning: 'who? whom? whose? anyone?' },
    ]);
    expect(readingMeaning('識', 'shí')).toBe(readingMeaning('識', 'shì'));
    expect(readingMeaning('眄', 'miàn')).toBe(readingMeaning('眄', 'miǎn'));
    expect(groupReadingMeanings(readingMeanings('剖')!)).toMatchObject([
      { readings: ['pōu', 'pǒu'], meaning: 'to split; to cut open; to dissect; to analyze' },
    ]);
    expect(readingMeaning('剖', 'pǒ')).toBeUndefined();
  });

  it('does not borrow dialectal or unrecorded-reading senses from a combined definition', () => {
    expect(readingMeaning('砉', 'huā')).not.toContain('flaying');
    expect(readingMeaning('砉', 'huò')).not.toContain('flaying');
    expect(readingMeaning('砉', 'xū')).toContain('flaying');
    expect(readingMeanings('差')?.every(item => !item.meaning.includes('officer'))).toBe(true);
    expect(readingMeaning('著', 'zhe')).toContain('aspect particle');
    expect(readingMeaning('著', 'zhe')).not.toContain('wear');
    expect(readingMeaning('伲', 'ní')).toBeUndefined();
    expect(readingMeaning('伲', 'nǐ')).toBe('you (archaic variant of 你)');
    expect(readingMeaning('伲', 'nì')).toBe('I; we; my; our (dialectal)');
    expect(readingMeaning('崾', 'yào')).toBe('mountain saddle; pass (in 崾崄; used in place names)');
    expect(readingMeaning('崾', 'yǎo')).toBe('name of a mountain; mountain pass (regional)');
    expect(catalog.characters.find(row => row[0] === '崾')?.[1]).toBe('yào / yǎo');
  });

  it('瞭 liǎo means to understand (as in 瞭解), its first listed sense', () => {
    expect(readingMeaning('瞭', 'liǎo')).toBe('to understand (as in 瞭解); bright, clear');
  });

  it('瞭 liào means to look from afar (as in 瞭望)', () => {
    expect(readingMeaning('瞭', 'liào')).toBe('to look from afar (as in 瞭望); clear-sighted');
  });

  it('瞭 details list liào then liǎo, as recorded', () => {
    expect(readingMeanings('瞭')?.map(item => item.reading)).toEqual(['liào', 'liǎo']);
  });

  it('a later change to the recorded meaning drops the stale split', () => {
    const row = catalog.characters.find(item => item[0] === '了')!;
    const original = row[2];
    row[2] = 'something corrected';
    try { expect(readingMeanings('了')).toBeNull(); } finally { row[2] = original; }
  });
});
