import { describe, expect, it } from 'vitest';
import { defaultPreferences } from './learning-preferences';
import { filterLibrary, libraryEntries, libraryPage, libraryDestination, decompositionGlyphIndex, decompositionDestination, glyphScript, radicalCardRecord, radicalVariantFallback, radicalVariantEntry, savedGlyphEntry, savedGlyphDestination, rowSearchText } from './character-library';
import { radicalForm } from './radical-strokes';
import { catalog } from './catalog-store';
import { displayMeaning } from './glyph-presentation';
describe('Decomposition exact-record priority', () => {
  it('chooses Components before same-glyph Characters and Radicals', () => {
    expect(decompositionGlyphIndex()['木']?.id).toBe('Components:木');
    expect(decompositionDestination('卓')?.id).toBe('Components:卓');
    expect(libraryDestination('木')?.id).toBe('Radicals:木');
  });
  it('chooses Characters when no same-glyph Component exists', () => {
    expect(decompositionDestination('杲')?.id).toBe('Characters:杲');
  });
  it('uses sourced Radical fallback only without an exact Component or Character', () => {
    expect(decompositionDestination('⼁')?.id).toBe('Radicals:丨');
    expect(decompositionDestination('㇒')?.id).toBe('Strokes:㇒');
    expect(decompositionDestination('牜')?.tab).toBe('Radicals');
    expect(decompositionDestination('牜')?.variant).toBeDefined();
  });
});
describe('reviewed character reading search', () => {
  it('keeps records without a reading when the pinyin query is empty', () => {
    const entry = { id: 'Components:⺀', hanzi: '⺀', pinyin: '', meaning: 'Two-dot component', note: '' };
    expect(filterLibrary([entry], '', '', false, true, undefined, undefined, true, true)).toEqual([entry]);
  });
  it.each([
    ['觉', 'nap', 'jiào', 'jiao4', 'jiao1'],
    ['觉', 'sleep', 'jiào', 'jiao4', 'jiao1'],
    ['泡', 'puffed', 'pāo', 'pao1', 'pao2'],
    ['乐', 'music', 'yuè', 'yue4', 'yue1'],
    ['长', 'Taiwan reading', 'zhàng', 'zhang4', 'zhang1'],
    ['地', 'ground', 'dì', 'di4', 'di1'],
    ['差', 'official post', 'chāi', 'chai1', 'chai2'],
    ['呢', 'wool fabric', 'ní', 'ni2', 'ni4'],
  ])('finds %s by reviewed %s and its secondary pinyin', (glyph, meaning, marked, numbered, wrongTone) => {
    const entries = libraryEntries('Characters');
    const matches = (query: string, pinyinOnly = false, exact = false) => filterLibrary(entries, query, '', false, false, undefined, undefined, pinyinOnly, exact).some(entry => entry.hanzi === glyph);
    expect(matches(meaning)).toBe(true);
    expect(matches(meaning, true)).toBe(false);
    for (const [pinyinOnly, exact] of [[false, false], [true, false], [true, true]]) {
      expect(matches(marked, pinyinOnly, exact)).toBe(true);
      expect(matches(numbered, pinyinOnly, exact)).toBe(true);
      expect(matches(wrongTone, pinyinOnly, exact)).toBe(false);
    }
  });

  it('refreshes reviewed text without replacing entries and rejects a changed source', () => {
    const entries = libraryEntries('Characters');
    const record = catalog.readingMeanings['泡']!;
    const meaning = record.readings['pāo']!;
    const combined = record.combined;
    const matches = (query: string) => filterLibrary(entries, query).some(entry => entry.hanzi === '泡');
    try {
      expect(matches('puffed')).toBe(true);
      record.readings['pāo'] = 'edited review gloss';
      expect(matches('puffed')).toBe(false);
      expect(matches('edited review gloss')).toBe(true);
      record.combined = 'changed source definition';
      expect(matches('edited review gloss')).toBe(false);
    } finally {
      record.readings['pāo'] = meaning;
      record.combined = combined;
    }
  });

  it('indexes every reviewed character gloss and its original definition despite card presentation', () => {
    const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const entries = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
    for (const [glyph, review] of Object.entries(catalog.readingMeanings)) {
      const entry = entries.get(glyph);
      if (!entry) continue; // Pure component forms are browsed in Components.
      const text = rowSearchText(entry, entry.hanzi, entry.pinyin, entry.meaning, entry.note);
      for (const meaning of Object.values(review.readings)) expect(text.meaning, glyph).toContain(normalize(meaning));
      expect(text.meaning, glyph).toContain(normalize(displayMeaning(review.combined)));
    }
  });

  it('does not lend lexical secondary readings or meanings to contextual family forms', () => {
    const heading = libraryEntries('Radicals').find(entry => entry.kangxiIndex === 96)!;
    const form = radicalForm(96, '96-1')!;
    const variant = radicalVariantEntry(heading, form);
    expect(variant.hanzi).toBe('王');
    expect(filterLibrary([variant], 'wang4', '', false, true)).toEqual([]);
    expect(filterLibrary([variant], 'to rule', '', false, true)).toEqual([]);
  });
});

describe('Catalogue requirements', () => {
  it('preserves exact traditional script for lion in Practice', () => {
    expect(glyphScript('獅')).toBe('Traditional');
    expect(glyphScript('狮')).toBe('Simplified');
    expect(glyphScript('not recorded')).toBeUndefined();
  });
  it('preserves Traditional script when a character is also a Kangxi radical heading', () => {
    expect(glyphScript('長')).toBe('Traditional');
    expect(glyphScript('門')).toBe('Traditional');
    expect(glyphScript('长')).toBe('Simplified');
  });
  it('classifies decomposition parts independently of traditional lion', () => {
    expect(glyphScript('師')).toBe('Traditional');
    expect(glyphScript('犭')).not.toBe('Traditional');
  });
  it('saves the selected 人 variant separately and restores its exact form', () => {
    const heading = libraryEntries('Radicals').find(entry => entry.id === 'Radicals:人');
    const form = radicalForm(9, '9-1');
    if (!heading || !form) throw new Error('Missing recorded 人 family');
    const variant = radicalVariantEntry(heading, form);
    expect(variant.id).toBe('Radicals:人:variant:9-1');
    expect(variant.hanzi).toBe('亻');
    expect(savedGlyphEntry(variant.id)).toEqual(variant);
    expect(savedGlyphDestination(variant)).toEqual({ tab: 'Radicals', id: 'Radicals:人', variant: '9-1' });
    expect(filterLibrary(libraryEntries('Radicals'), '', '', false, true, undefined, [variant.id]).map(entry => entry.id)).toEqual([variant.id]);
    expect(filterLibrary(libraryEntries('Radicals'), '', '', false, true, undefined, [heading.id, variant.id]).map(entry => entry.id).sort()).toEqual([heading.id, variant.id].sort());
    expect(libraryEntries('Radicals')).toHaveLength(214);
  });
  it('rejects an unrecorded saved radical form key', () => {
    expect(savedGlyphEntry('Radicals:人:variant:9-999')).toBeUndefined();
  });
  for (const kind of ['Characters', 'Radicals', 'Components', 'Strokes'] as const) {
    it(`shows only bookmarked ${kind.toLowerCase()} in Saved`, () => {
      const entries = libraryEntries(kind);
      const first = entries[0];
      expect(first).toBeDefined();
      if (!first) return;
      expect(filterLibrary(entries, '', '', false, true, undefined, [first.id, 'unrelated-word']).map(entry => entry.id)).toEqual([first.id]);
      expect(filterLibrary(entries, '', '', false, true, undefined, [])).toEqual([]);
    });
  }
  it('combines Saved with search rather than showing every bookmark', () => {
    const entries = libraryEntries('Radicals');
    expect(filterLibrary(entries, 'water', '', false, true, undefined, ['Radicals:水', 'Radicals:口']).map(entry => entry.id)).toEqual(['Radicals:水']);
  });
  it('imports all 38 stroke types', () => expect(libraryEntries('Strokes')).toHaveLength(38));
  it('imports all 214 radicals', () => expect(libraryEntries('Radicals')).toHaveLength(214));
  it('preserves the official Kangxi indices for all 214 radicals', () => {
    const radicals = libraryEntries('Radicals');
    expect(radicals.find(entry => entry.hanzi === '一')?.kangxiIndex).toBe(1);
    expect(radicals.find(entry => entry.hanzi === '水')?.kangxiIndex).toBe(85);
    expect(radicals.find(entry => entry.hanzi === '龠')?.kangxiIndex).toBe(214);
    expect(radicals.map(entry => entry.kangxiIndex).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual(Array.from({ length: 214 }, (_, i) => i + 1));
    for (const kind of ['Characters', 'Components', 'Strokes'] as const) {
      expect(libraryEntries(kind).some(entry => entry.kangxiIndex !== undefined)).toBe(false);
    }
  });
  it('imports all 1843 components', () => expect(libraryEntries('Components')).toHaveLength(1843));
  it('imports 10127 character records after moving pure component forms to Components', () => expect(libraryEntries('Characters')).toHaveLength(10127));
  it('keeps dual radical forms as characters and never repeats pure component forms', () => {
    const characters = libraryEntries('Characters');
    expect(characters.find(entry => entry.hanzi === '门')?.pinyin).toBe('mén');
    expect(characters.find(entry => entry.hanzi === '马')?.meaning).toContain('horse');
    for (const glyph of ['⺀', '⺮', '亻', '忄', '氵', '灬', '辶', '阝', '乛', '镸', '糹', '釒']) {
      expect(characters.find(entry => entry.hanzi === glyph)).toBeUndefined();
      expect(libraryEntries('Components').find(entry => entry.hanzi === glyph)).toBeDefined();
    }
  });
  it('includes traditional characters in the default preferences', () => {
    expect(defaultPreferences.includeTraditional).toBe(true);
  });
  it('excludes traditional characters when the setting is off', () => {
    const entries = [{ id: 'traditional', hanzi: '學', pinyin: 'xué', meaning: 'learn', note: '', script: 'Traditional' as const }, { id: 'shared', hanzi: '我', pinyin: 'wǒ', meaning: 'I', note: '', script: 'Common' as const }];
    expect(filterLibrary(entries, '').map(e => e.hanzi)).toEqual(['我']);
  });
  it('includes traditional characters when enabled', () => {
    const entries = [{ id: 'traditional', hanzi: '學', pinyin: 'xué', meaning: 'learn', note: '', script: 'Traditional' as const }];
    expect(filterLibrary(entries, '', '', false, true).map(e => e.hanzi)).toEqual(['學']);
  });
  it('keeps existing Traditional metadata and adds only source-classified Traditional records', () => {
    const n = libraryEntries('Characters').filter(e => e.script === 'Traditional').length;
    expect(n).toBe(2447); // 2,110 original + 336 app/corpus additions + one Pinyin-coverage addition.
    expect(libraryEntries('Characters').find(e => e.hanzi === '學')?.script).toBe('Traditional');
    expect(libraryEntries('Characters').find(e => e.hanzi === '学')?.script).toBe('Simplified');
  });
  it('searches tone-free pinyin and translations', () => {
    expect(filterLibrary(libraryEntries('Characters'), 'wo').map(e => e.hanzi)).toContain('我');
    expect(filterLibrary(libraryEntries('Radicals'), 'water').map(e => e.hanzi)).toContain('水');
  });
  it('matches tone-number pinyin even without pinyin mode', () => {
    expect(filterLibrary(libraryEntries('Radicals'), 'shui3').map(e => e.hanzi)).toContain('水');
    expect(filterLibrary(libraryEntries('Radicals'), 'shui2').map(e => e.hanzi)).not.toContain('水');
  });
  it('can restrict the search to pinyin only', () => {
    expect(filterLibrary(libraryEntries('Radicals'), 'shui', '', false, false, undefined, undefined, true).map(e => e.hanzi)).toContain('水');
    expect(filterLibrary(libraryEntries('Radicals'), 'water', '', false, false, undefined, undefined, true).map(e => e.hanzi)).not.toContain('水');
  });
  it('keeps large catalogues bounded to one page', () => {
    const entries = Array.from({ length: 9564 }, (_, i) => ({ id: String(i), hanzi: String(i), pinyin: '', meaning: '', note: '' }));
    expect(libraryPage(entries, 2).entries[0]?.id).toBe('48');
    expect(libraryPage(entries, 2).entries).toHaveLength(48);
    expect(libraryPage(entries, 500).current).toBe(200);
  });
  it('opens a radical on the page containing its exact record', () => {
    const destination = libraryDestination('水');
    expect(destination?.tab).toBe('Radicals');
    expect(destination?.id).toBe('Radicals:水');
    const entries = filterLibrary(libraryEntries('Radicals'), '');
    expect(libraryPage(entries, destination?.page ?? 1).entries.map(entry => entry.id)).toContain('Radicals:水');
  });
  for (const kind of ['Characters', 'Radicals', 'Components', 'Strokes'] as const) {
    it(`renders the selected ${kind} record regardless of the supplied page`, () => {
      const entries = libraryEntries(kind);
      const target = entries.at(-1);
      if (!target) throw new Error('Missing catalogue record');
      expect(libraryPage(entries, 1, 12, target.id).entries).toContain(target);
    });
  }
  it('links character-only and component-only glyphs to their own categories', () => {
    expect(libraryDestination('你')?.id).toBe('Characters:你');
    const component = libraryEntries('Components').find(entry => libraryDestination(entry.hanzi)?.tab === 'Components');
    expect(component).toBeDefined();
    expect(libraryDestination(component?.hanzi ?? '')?.id).toBe(component?.id);
  });
  it('resolves the exact ㇒ stroke in 耂 decomposition without substituting 丿', () => {
    expect(libraryDestination('㇒')).toEqual(expect.objectContaining({ tab: 'Strokes', id: 'Strokes:㇒' }));
    expect(libraryDestination('一')?.id).toBe('Radicals:一');
    expect(libraryDestination('?')).toBeUndefined();
  });
  it('retains an explicitly linked traditional record while traditional browsing is off', () => {
    expect(libraryDestination('學')?.id).toBe('Characters:學');
    expect(libraryDestination('學')?.tab).toBe('Characters');
  });
  it('attaches decompositions only from the imported trees', () => {
    expect(libraryEntries('Characters').find(e => e.hanzi === '我')?.decomposition?.root.glyph).toBe('⿰');
    expect(libraryEntries('Characters').filter(e => e.decomposition).length).toBe(9483);
  });
  it('lists records with and without a sourced decomposition together', () => {
    const entries = [
      { id: 'a', hanzi: '我', pinyin: 'wǒ', meaning: 'I', note: '', decomposition: { root: { glyph: '⿰', position: 'root', children: [] }, source: 'Make Me a Hanzi IDS', status: 'Imported graphical structure' } },
      { id: 'b', hanzi: '一', pinyin: 'yī', meaning: 'one', note: '' },
    ];
    expect(filterLibrary(entries, '').map(e => e.hanzi)).toEqual(['我', '一']);
  });
  it('gives a Kangxi variant without its own recorded name the family heading\'s name, reading and audio', () => {
    const fallback = radicalVariantFallback('⻗');
    expect(fallback).not.toBeNull();
    expect(fallback?.headingGlyph).toBe('雨');
    expect(fallback?.pinyin).toBe('yǔ');
    expect(fallback?.spoken).toBe('雨');
  });
  it('never overrides a variant form that carries its own recorded reading', () => {
    expect(radicalVariantFallback('门', 'mén')).toBeNull();
    expect(radicalVariantFallback('雨', 'yǔ')).toBeNull();
  });
});
describe('Exact pinyin search', () => {
  const toneless = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  it('matches only whole readings, not substrings', () => {
    const entries = libraryEntries('Characters');
    const loose = filterLibrary(entries, 'qi', '', false, true, undefined, undefined, true);
    const exact = filterLibrary(entries, 'qi', '', false, true, undefined, undefined, true, true);
    expect(loose.length).toBeGreaterThan(exact.length);
    expect(exact.some(e => e.hanzi === '七')).toBe(true);
    for (const entry of exact) expect(entry.pinyin.split(/[,/;]/).some(r => toneless(r) === 'qi')).toBe(true);
  });
  it('exact mode without pinyin mode falls back to normal matching', () => {
    const entries = libraryEntries('Characters');
    expect(filterLibrary(entries, 'qi', '', false, true, undefined, undefined, false, true).length)
      .toBe(filterLibrary(entries, 'qi', '', false, true).length);
  });
  it('tone numbers match only the requested tone', () => {
    const entries = libraryEntries('Characters');
    const first = filterLibrary(entries, 'qi1', '', false, true, undefined, undefined, true, true);
    expect(first.some(e => e.hanzi === '七')).toBe(true);
    expect(first.some(e => e.hanzi === '其')).toBe(false); // qí
    expect(first.some(e => e.hanzi === '气')).toBe(false); // qì
    for (const entry of first) expect(entry.pinyin.split(/[,/;]/).some(r => toneless(r) === 'qi' && r.includes('ī'))).toBe(true);
    const second = filterLibrary(entries, 'qi2', '', false, true, undefined, undefined, true, true);
    expect(second.some(e => e.hanzi === '其')).toBe(true);
    expect(second.some(e => e.hanzi === '七')).toBe(false);
  });
});

describe('hanzi search ignores the radical note', () => {
  it('searching 干 in Characters lists 干 and its related 乾/幹 but not characters filed under radical 干', async () => {
    const { filterLibrary, libraryEntries } = await import('./character-library');
    const { readFileSync } = await import('node:fs');
    const { hydrateCharacterVariants } = await import('./character-variants');
    hydrateCharacterVariants(JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8')));
    const hits = filterLibrary(libraryEntries('Characters'), '干', '', false, true).map(entry => entry.hanzi);
    expect(hits).toContain('干');
    // 乾 and 幹 are recorded related characters of 干, so they stay in the results.
    expect(hits).toContain('乾');
    expect(hits).toContain('幹');
    for (const h of ['年', '平', '幸', '并']) expect(hits).not.toContain(h);
  });
});
describe('Component stroke counts from radical forms', () => {
  it('gives ⺗ the 4 strokes recorded for its 心 family form', () => {
    expect(libraryEntries('Components').find(entry => entry.hanzi === '⺗')?.strokes).toBe(4);
  });
  it('gives ⺈ the 2 strokes recorded for its 刀 family form', () => {
    expect(libraryEntries('Components').find(entry => entry.hanzi === '⺈')?.strokes).toBe(2);
  });
  it('keeps a component’s own recorded count (忄 3 strokes)', () => {
    expect(libraryEntries('Components').find(entry => entry.hanzi === '忄')?.strokes).toBe(3);
  });
});
// "Hide radicals" (Glyphs' Characters and Components tabs) removes whole cards, so the predicate
// has to see the card a record rides on, not only the record itself.
describe('Radical card records', () => {
  const record = (kind: 'Characters' | 'Components' | 'Radicals', glyph: string) => {
    const entry = libraryEntries(kind).find(item => item.hanzi === glyph);
    if (!entry) throw new Error(`Missing ${kind} record for ${glyph}`);
    return entry;
  };
  it('hides a radical record in both libraries', () => {
    const characters = libraryEntries('Characters');
    const components = libraryEntries('Components');
    expect(radicalCardRecord(record('Characters', '刀'), 'Characters', characters)).toBe(true);
    expect(radicalCardRecord(record('Components', '刀'), 'Components', components)).toBe(true);
    expect(radicalCardRecord(record('Characters', '我'), 'Characters', characters)).toBe(false);
    expect(radicalCardRecord(record('Components', '我'), 'Components', components)).toBe(false);
  });
  it('hides every form folded onto a radical card (刂 and ⺈ ride on 刀)', () => {
    const components = libraryEntries('Components');
    expect(radicalCardRecord(record('Components', '刂'), 'Components', components)).toBe(true);
    expect(radicalCardRecord(record('Components', '⺈'), 'Components', components)).toBe(true);
  });
  it('hides a traditional form sharing a radical card (屍 on 尸)', () => {
    const characters = libraryEntries('Characters');
    expect(radicalCardRecord(record('Characters', '尸'), 'Characters', characters)).toBe(true);
    expect(radicalCardRecord(record('Characters', '屍'), 'Characters', characters)).toBe(true);
  });
  it('hides a traditional form folded onto a radical card (兒 on 儿)', () => {
    const characters = libraryEntries('Characters');
    expect(radicalCardRecord(record('Characters', '儿'), 'Characters', characters)).toBe(true);
    expect(radicalCardRecord(record('Characters', '兒'), 'Characters', characters)).toBe(true);
  });
  it('keeps a context-dependent related form, which has its own card (乾 beside 干)', () => {
    const characters = libraryEntries('Characters');
    expect(radicalCardRecord(record('Characters', '干'), 'Characters', characters)).toBe(true);
    expect(radicalCardRecord(record('Characters', '乾'), 'Characters', characters)).toBe(false);
    expect(radicalCardRecord(record('Characters', '幹'), 'Characters', characters)).toBe(false);
  });
  it('hides a Kangxi family heading on the Radicals tab', () => {
    const radicals = libraryEntries('Radicals');
    expect(radicalCardRecord(record('Radicals', '人'), 'Radicals', radicals)).toBe(true);
  });
  it('gives each radical variant only its own exact recorded breakdown', () => {
    const heading = (n: number) => libraryEntries('Radicals').find(entry => entry.kangxiIndex === n);
    const dao = heading(18), jiong = heading(13);
    const knife = radicalForm(18, '18-1'), frame = jiong?.kangxiIndex ? radicalForm(13, '13-1') : undefined;
    if (!dao || !jiong || !knife || !frame) throw new Error('Missing radical forms');
    // 刀 and its side form 刂 each keep their own tree.
    expect(dao.decomposition).toBeDefined();
    expect(knife.character).toBe('刂');
    expect(radicalVariantEntry(dao, knife).decomposition?.root).toEqual(libraryEntries('Components').find(e => e.hanzi === '刂')?.decomposition?.root);
    expect(radicalVariantEntry(dao, knife).decomposition?.root).not.toEqual(dao.decomposition?.root);
    // ⺆ has no recorded tree, so it never borrows 冂's.
    expect(frame.character).toBe('⺆');
    expect(jiong.decomposition).toBeDefined();
    expect(radicalVariantEntry(jiong, frame).decomposition).toBeUndefined();
  });
});
