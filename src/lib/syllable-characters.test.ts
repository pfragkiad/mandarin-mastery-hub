import { readCatalog } from '@/test/catalog-fixture';
import { beforeAll, describe, expect, it } from 'vitest';
import fs from 'fs';
import { hydrateCatalog } from './catalog-store';
import { hydrateUsageOrder } from './usage-frequency';
import { libraryEntries } from './character-library';
import { characterDestinations, pairScriptForms, groupScriptForms, groupSoundForms, radicalDestinations, syllableCharacters } from './syllable-characters';
import { hydrateCharacterVariants, verifiedOneToOneRow } from './character-variants';
import { usageRank } from './usage-frequency';
import { exactReadingLead } from './vocabulary-meaning';

const read = (f: string) => JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8'));
beforeAll(() => {
  hydrateCharacterVariants(read('character-variants-v1.4.0.json'));
  hydrateUsageOrder(read('usage-order.json'));
  hydrateCatalog(readCatalog(), read('radical-identities.json'), read('radical-strokes.json'));
});

describe('verified one-to-one Sound pairs', () => {
  it('marks 鲜/鮮 as 1-1 but never marks the contextual 郁/鬱 pair', () => {
    expect(verifiedOneToOneRow('鲜', '鮮')).toBe('3135');
    expect(verifiedOneToOneRow('郁', '鬱')).toBeUndefined();
  });
  it('groups 鲜/鮮 under xiān using the simplified definition despite different full meanings', () => {
    const found = syllableCharacters(libraryEntries('Characters'), 'xian', 1, true);
    const meaning = (entry: (typeof found)[number]) => exactReadingLead(entry.hanzi, 'xiān', entry.meaning).full;
    const rows = groupSoundForms(found, meaning, () => undefined);
    const pairs = rows.filter(row => row.forms.some(form => form.hanzi === '鲜' || form.hanzi === '鮮'));
    expect(pairs).toHaveLength(1);
    expect(pairs[0]?.forms.map(form => form.id)).toEqual(['Characters:鲜', 'Characters:鮮']);
    const first = pairs[0]?.forms[0];
    expect(first && meaning(first)).toBe('fresh; bright (in color); delicious; tasty; delicacy; aquatic foods; fish; old variant of 鮮 / 鲜 (xiān)');
  });

  it('never adds a verified counterpart absent from the selected sound list', () => {
    const rows = [{ id: 'Characters:鮮', hanzi: '鮮', meaning: 'fresh' }];
    expect(groupSoundForms(rows, row => row.meaning, () => undefined)[0]?.forms).toEqual(rows);
    const otherTone = syllableCharacters(libraryEntries('Characters'), 'xian', 4, true);
    expect(groupSoundForms(otherTone, row => row.meaning, () => undefined).flatMap(row => row.forms.map(form => form.hanzi))).not.toContain('鲜');
  });

  it('keeps context-dependent 郁/鬱 separate even with matching sound and gloss', () => {
    const rows = [{ id: 'Characters:郁', hanzi: '郁', meaning: 'same' }, { id: 'Characters:鬱', hanzi: '鬱', meaning: 'same' }];
    expect(groupSoundForms(rows, row => row.meaning, () => undefined).map(row => row.forms.map(form => form.hanzi))).toEqual([['郁'], ['鬱']]);
  });
});

describe('Sound chart groups exact radical-family forms', () => {
  it('shows 青 and 靑 as one qīng entry, retaining both exact records', () => {
    const found = syllableCharacters(libraryEntries('Characters'), 'qing', 1, true);
    const radical = radicalDestinations(libraryEntries('Radicals'), true);
    const rows = groupSoundForms(found, entry => entry.meaning, glyph => radical(glyph)?.entry.id);
    const qing = rows.filter(row => row.forms.some(form => form.hanzi === '青' || form.hanzi === '靑'));
    expect(qing).toHaveLength(1);
    expect(qing[0]?.forms.map(form => form.id).sort()).toEqual(['Characters:靑', 'Characters:青'].sort());
  });

  it('does not merge different meanings or unrelated identities', () => {
    const rows = [{ id: '1', hanzi: '青', meaning: 'blue' }, { id: '2', hanzi: '靑', meaning: 'young' }, { id: '3', hanzi: '清', meaning: 'blue' }];
    const family = (glyph: string) => glyph === '清' ? undefined : 'Radicals:靑';
    expect(groupSoundForms(rows, row => row.meaning, family).map(row => row.forms.map(form => form.id))).toEqual([['1'], ['2'], ['3']]);
  });

  it('does not introduce a form without the selected recorded tone', () => {
    const found = syllableCharacters(libraryEntries('Characters'), 'qing', 2, true);
    const radical = radicalDestinations(libraryEntries('Radicals'), true);
    const rows = groupSoundForms(found, entry => entry.meaning, glyph => radical(glyph)?.entry.id);
    expect(rows.flatMap(row => row.forms.map(form => form.hanzi))).not.toContain('青');
    expect(rows.flatMap(row => row.forms.map(form => form.hanzi))).not.toContain('靑');
  });
});

describe('Sound chart "In a character"', () => {
  it('lists only characters with the exact syllable and tone', () => {
    const glyphs = syllableCharacters(libraryEntries('Characters'), 'nai', 3).map(e => e.hanzi);
    expect(glyphs).toContain('奶');
    expect(glyphs).not.toContain('耐'); // nài, 4th tone
  });

  it('neutral tone lists characters recorded without a tone mark (吗 ma, 了 le)', () => {
    expect(syllableCharacters(libraryEntries('Characters'), 'ma', 5).map(e => e.hanzi)).toContain('吗');
    expect(syllableCharacters(libraryEntries('Characters'), 'ma', 1).map(e => e.hanzi)).not.toContain('吗');
  });

  it('orders the most used character first', () => {
    expect(syllableCharacters(libraryEntries('Characters'), 'shi', 4)[0]?.hanzi).toBe('是');
  });

  it('links each character to its exact Characters record', () => {
    const entries = libraryEntries('Characters');
    const [first] = syllableCharacters(entries, 'shi', 4);
    expect(characterDestinations(entries).get(first!.id)).toMatchObject({ tab: 'Characters', id: 'Characters:是' });
  });

  it('resolves a radical character to its radical card but orders the character tab by character rank', () => {
    const radicalCard = radicalDestinations(libraryEntries('Radicals'));
    const card = radicalCard('丿');
    expect(card?.search).toMatchObject({ tab: 'Radicals', id: 'Radicals:丿' });
    expect(card && usageRank(card.entry, 'Radicals', false)).toEqual(expect.any(Number));
    expect(radicalCard('马')?.search).toMatchObject({ tab: 'Radicals', id: 'Radicals:馬', variant: '187-0' });
    expect(radicalCard('玛')).toBeUndefined();
    // 是 (character rank 3) leads shì; the radical characters 示/氏/士 fall later by their character rank.
    const order = syllableCharacters(libraryEntries('Characters'), 'shi', 4).map(e => e.hanzi);
    expect(order.indexOf('是')).toBeLessThan(order.indexOf('示'));
    expect(order.indexOf('事')).toBeLessThan(order.indexOf('示'));
  });

  it('lists radicals and components reading the sound in their own libraries, by their own rank', () => {
    const radicals = syllableCharacters(libraryEntries('Radicals'), 'shi', 4);
    expect(radicals.map(e => e.hanzi)).toContain('示');
    const ranks = radicals.map(e => usageRank(e, 'Radicals', false)).filter((r): r is number => r !== null);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    const components = syllableCharacters(libraryEntries('Components'), 'shi', 4);
    expect(components.every(e => e.id.startsWith('Components:'))).toBe(true);
  });
});

describe('Sound chart groups script forms only for the same meaning', () => {
  const rows = [
    { id: 'a', hanzi: '贝', meaning: 'sea shell' },
    { id: 'b', hanzi: '被', meaning: 'by' },
    { id: 'c', hanzi: '貝', meaning: 'sea shell' },
    { id: 'd', hanzi: '郁', meaning: 'dense' },
    { id: 'e', hanzi: '鬱', meaning: 'depressed' },
  ];
  const head = (g: string) => ({ 貝: '贝', 鬱: '郁' } as Record<string, string>)[g] ?? g;
  const order = (g: string) => (head(g) === '贝' ? ['贝', '貝'] : head(g) === '郁' ? ['郁', '鬱'] : [g]);
  const grouped = groupScriptForms(rows, r => r.meaning, head, order).map(row => row.forms.map(f => f.hanzi).join(''));
  it('puts 贝 and 貝 in one row at the best-listed position', () => {
    expect(grouped).toEqual(['贝貝', '被', '郁', '鬱']);
  });
  it('keeps forms with different recorded meanings (郁 / 鬱) in separate rows', () => {
    expect(grouped).toContain('郁');
    expect(grouped).toContain('鬱');
  });
  it('never groups a context-dependent pair (了 / 瞭) using the real script groups', () => {
    hydrateCharacterVariants(read('character-variants-v1.4.0.json'));
    const real = groupScriptForms([{ id: '1', hanzi: '了', meaning: 'x' }, { id: '2', hanzi: '瞭', meaning: 'x' }, { id: '3', hanzi: '书', meaning: 'book' }, { id: '4', hanzi: '書', meaning: 'book' }], r => r.meaning);
    expect(real.map(row => row.forms.length)).toEqual([1, 1, 2]);
  });
});

// Owner's rule for every "In a character" grid: a simplified/traditional pair shares one card
// only when both are listed with the same translation and reading.
describe('"In a character" script pairs', () => {
  const pick = (glyphs: string) => libraryEntries('Characters').filter(entry => glyphs.includes(entry.hanzi));
  const shape = (glyphs: string) => pairScriptForms(pick(glyphs)).map(row => row.forms.map(form => form.hanzi).join('')).sort();
  it('puts 现 and 現 (same translation and reading) on one card', () => {
    expect(shape('现現理')).toEqual(['现現', '理'].sort());
  });
  it('keeps 顼 and 頊 apart because their recorded translations differ', () => {
    expect(shape('顼頊')).toEqual(['顼', '頊'].sort());
  });
  it('never pairs a form whose counterpart is not in the list', () => {
    expect(shape('现理')).toEqual(['现', '理'].sort());
  });
});
