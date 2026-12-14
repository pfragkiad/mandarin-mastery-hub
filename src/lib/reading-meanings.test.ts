import { readCatalog } from '@/test/catalog-fixture';
import { beforeAll, describe, expect, it } from 'vitest';
import fs from 'fs';
import { catalog, groupReadingMeanings, hydrateCatalog, primaryReadings, readingMeaning, readingMeanings, type CatalogData } from './catalog-store';
import { cardMeaning, cardReadingSplit, glyphPresentation, primaryReadingMeaning } from './glyph-presentation';
import { pairedReadingRows } from './meaning-pointers';
import { characterLead, characterMeaning } from './vocabulary-meaning';
import { libraryEntries } from './character-library';
import { hydrateCharacterVariants, type CharacterVariantFile } from './character-variants';

const read = (f: string) => JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8'));
let data: CatalogData;
beforeAll(() => {
  hydrateCharacterVariants(read('character-variants-v1.4.0.json') as CharacterVariantFile);
  data = readCatalog();
  hydrateCatalog(data, read('radical-identities.json'), read('radical-strokes.json'));
});

describe('meaning for each reading', () => {
  it('pairs 艮 senses with the right tone in actual character, radical and component library entries', () => {
    for (const kind of ['Characters', 'Radicals', 'Components'] as const) {
      const entry = libraryEntries(kind).find(item => item.hanzi === '艮')!;
      expect(entry.pinyin).toBe('gěn / gèn');
      const split = cardReadingSplit(entry.hanzi, entry.pinyin, catalog.readingMeanings[entry.hanzi]?.combined ?? entry.meaning);
      expect(split?.map(item => item.reading)).toEqual(['gěn', 'gèn']);
      expect(split?.[0]?.meaning).toContain('blunt; straightforward');
      expect(split?.[1]?.meaning).toContain('mountain trigram');
      expect(cardReadingSplit(entry.hanzi, entry.pinyin, `${entry.meaning}; changed sense`)).toBeNull();
      expect(cardReadingSplit(entry.hanzi, 'gěn', entry.meaning)).toBeNull();
    }
  });

  it('cards lead with one primary reading and count every other one', () => {
    const shown = (glyph: string) => catalog.characters.find(item => item[0] === glyph)![1];
    expect(shown('和')).toBe('hé / hè / hú / huó / huò / hàn');
    expect(primaryReadings('和', shown('和'))).toEqual({ pinyin: 'hé', added: 5 });
    expect(primaryReadings('大', shown('大'))).toEqual({ pinyin: 'dà', added: 1 });
    // An original row that joined several readings leads with the first listed one only.
    expect(primaryReadings('差', shown('差'))).toEqual({ pinyin: 'chà', added: 3, lead: 'chà' });
    expect(primaryReadings('地', shown('地'))).toEqual({ pinyin: 'de', added: 1, lead: 'de' });
    // A replaced reading (剖) or an unknown row keeps the full recorded line.
    expect(primaryReadings('剖', shown('剖'))).toEqual({ pinyin: shown('剖'), added: 0 });
    expect(primaryReadings('和', 'hé / hè')).toEqual({ pinyin: 'hé / hè', added: 0 });
  });

  it('counts Cantonese entries but not classifier metadata as additional readings', () => {
    const shown = (glyph: string) => catalog.characters.find(item => item[0] === glyph)![1];
    expect(primaryReadings('千', shown('千'))).toEqual({ pinyin: 'qiān', added: 1 });
    expect(primaryReadings('呢', shown('呢'))).toEqual({ pinyin: 'ne', added: 2 });
    expect(primaryReadings('呀', shown('呀'))).toEqual({ pinyin: 'ya', added: 2 });
    expect(primaryReadings('吨', shown('吨'))).toEqual({ pinyin: 'dūn', added: 2 });
    expect(primaryReadings('觉', shown('觉'))).toEqual({ pinyin: 'jué', added: 1 });
    expect(cardMeaning('千', shown('千'), catalog.characters.find(row => row[0] === '千')![2])).toBe('thousand; many, numerous; very');
    expect(cardMeaning('吨', shown('吨'), catalog.characters.find(row => row[0] === '吨')![2])).toBe('metric ton');
    expect(cardMeaning('呢', shown('呢'), catalog.characters.find(row => row[0] === '呢')![2])).toContain('used in questions');
  });

  it('差 shows chà with its own meaning, never the combined translation of several readings', () => {
    const row = catalog.characters.find(item => item[0] === '差')!;
    expect(row[2]).toBe('to differ; different, wrong; nearly, almost; an officer');
    expect(primaryReadingMeaning(row[0], row[1], row[2])).toBe('different; wrong; lacking; inferior; nearly');
    expect(cardMeaning(row[0], row[1], row[2])).toBe('different; wrong; lacking; inferior; nearly');
    // 和 also uses the reviewed meaning of its displayed reading, not Unihan.
    const he = catalog.characters.find(item => item[0] === '和')!;
    expect(primaryReadingMeaning(he[0], he[1], he[2])).toBe(readingMeanings('和')?.[0]?.meaning);
    expect(cardMeaning(he[0], he[1], he[2])).toContain('(joining two nouns) and');
    // A changed definition invalidates the split: both original readings and the text stay.
    expect(primaryReadingMeaning(row[0], row[1], `${row[2]}; changed`)).toBeUndefined();
  });

  it.each([
    ['呢', '(sentence-final particle) used in questions'],
    ['千', 'thousand; many, numerous; very'],
    ['吨', 'metric ton'],
  ])('keeps %s Cantonese meanings only in readings, not shared detail or small-card meanings', (glyph, expected) => {
    const row = catalog.characters.find(item => item[0] === glyph);
    if (!row) throw new Error(`Missing catalogue fixture ${glyph}`);
    expect(row[2]).toContain('(Cant.)');
    expect(glyphPresentation(row[0], 'Characters', row[1], row[2]).meaning).toContain(expected);
    expect(cardMeaning(row[0], row[1], row[2])).toContain(expected);
    expect(primaryReadings(row[0], row[1]).added).toBeGreaterThan(0);
  });

  it('发 and 干 keep every reading, each paired with its own sense and related character', () => {
    const fa = catalog.characters.find(item => item[0] === '发')!;
    expect(primaryReadings('发', fa[1])).toEqual({ pinyin: 'fā / fà / fǎ', added: 0 });
    expect(pairedReadingRows(fa[0], fa[1], fa[2])).toEqual([
      { readings: ['fā'], meaning: 'issue, dispatch, send out', parts: [{ text: 'issue, dispatch, send out', related: '發' }] },
      { readings: ['fà', 'fǎ'], meaning: 'hair', parts: [{ text: 'hair', related: '髮' }] },
    ]);
    const gan = catalog.characters.find(item => item[0] === '干')!;
    expect(primaryReadings('干', gan[1])).toEqual({ pinyin: 'gān / gàn', added: 0 });
    expect(pairedReadingRows(gan[0], gan[1], gan[2])?.map(row => [row.readings.join('/'), row.parts?.find(part => part.related)?.related])).toEqual([['gān', '乾'], ['gàn', '幹']]);
    // Radical cards pair the lines without related-character links; other records are not paired.
    expect(pairedReadingRows(gan[0], gan[1], gan[2], false)?.every(row => row.parts === null)).toBe(true);
    expect(pairedReadingRows(fa[0], fa[1], `${fa[2]}; changed`)).toBeNull();
    const cha = catalog.characters.find(item => item[0] === '差')!;
    expect(pairedReadingRows(cha[0], cha[1], cha[2])).toBeNull();
  });

  it('地 pairs the adverbial particle with de and land senses with dì; the card leads with de', () => {
    const row = catalog.characters.find(item => item[0] === '地')!;
    const split = [
      { reading: 'de', meaning: 'structural particle marking an adverbial' },
      { reading: 'dì', meaning: 'ground; land; earth; soil; region' },
    ];
    expect(readingMeanings('地')).toEqual(split);
    expect(cardReadingSplit(row[0], row[1], row[2])).toEqual(split);
    expect(characterMeaning(row[0], row[1], row[2])).toBe('structural particle marking an adverbial');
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

 describe('main reading owns its translation', () => {
  it('pairs 为 wèi with its exact CC-CEDICT meaning, not the Unihan definition', () => {
    const row = catalog.characters.find(item => item[0] === '为');
    if (!row) throw new Error('Missing 为 fixture');
    expect(primaryReadings('为', row[1]).pinyin).toBe('wèi');
    expect(cardMeaning(row[0], row[1], row[2])).toBe('because of; for; to');
    expect(characterMeaning(row[0], row[1], row[2])).not.toContain('govern');
    expect(row[2]).toBe('do, handle, govern, act; be');
  });
});

describe('one primary entry on every card', () => {
  it('gives 为 the same wèi meaning from the recorded row and from the library entry', () => {
    const row = catalog.characters.find(item => item[0] === '为')!;
    const entry = libraryEntries('Characters').find(item => item.hanzi === '为')!;
    expect(characterMeaning(row[0], row[1], row[2])).toBe('because of; for; to');
    expect(characterMeaning(entry.hanzi, entry.pinyin, entry.meaning)).toBe('because of; for; to');
  });
});

describe('primary entry order and first meaning', () => {
  it('never leads 和 or 王 with a surname', () => {
    for (const glyph of ['和', '王']) {
      const row = catalog.characters.find(item => item[0] === glyph)!;
      const full = characterMeaning(row[0], row[1], row[2]);
      expect(full).not.toMatch(/^surname\b/);
      expect(full).toMatch(/surname/);
      expect(characterLead(row[0], row[1], row[2]).lead).not.toMatch(/surname/);
    }
  });
  it('shows only the first meaning of 的 and counts the rest', () => {
    const row = catalog.characters.find(item => item[0] === '的')!;
    const lead = characterLead(row[0], row[1], row[2]);
    expect(lead.lead).toBe("of; ~'s (possessive particle); (used after an attribute when it modifies a noun)");
    expect(lead.more).toBeGreaterThan(0);
  });
  it('要 leads with yào’s authored primary meaning and counts all eight further senses', () => {
    const row = catalog.characters.find(item => item[0] === '要')!;
    const lead = characterLead(row[0], row[1], row[2]);
    expect(primaryReadings(row[0], row[1]).pinyin).toBe('yào');
    expect(lead).toEqual({ lead: 'to want', more: 8, full: 'to want; to need; to ask for; will; shall; about to; need to; should; if (same as 要是 (yào shi)); (bound form) important' });
  });
  it('a changed source meaning fails closed instead of using a stale reviewed lead', () => {
    const row = catalog.characters.find(item => item[0] === '要')!;
    const record = catalog.readingMeanings['要']!;
    const original = record.readings['yào']!;
    record.readings['yào'] = `${original}; corrected`;
    try { expect(characterLead(row[0], row[1], row[2]).lead).not.toBe('to want'); } finally { record.readings['yào'] = original; }
  });
});
