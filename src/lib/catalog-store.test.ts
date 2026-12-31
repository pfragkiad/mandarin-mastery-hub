import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import type { StrokeFile } from './catalog-store';

let store: typeof import('./catalog-store');
beforeEach(async () => {
  // Exercise the browser's initial load rather than the test setup's hydrated singleton.
  vi.resetModules();
  store = await import('./catalog-store');
});
afterEach(() => vi.unstubAllGlobals());

describe('primary reading designation', () => {
  it('uses the first reviewed reading for polyphones and treats subsequent readings as secondary', () => {
    store.hydrateCatalog(readCatalog());
    for (const [glyph, primary, secondary] of [
      ['觉', 'jué', ['jiào']],
      ['泡', 'pào', ['pāo']],
      ['乐', 'lè', ['yuè', 'lào']],
      ['长', 'zhǎng', ['cháng', 'zhàng']],
    ] as const) {
      expect(store.primaryReading(glyph)).toBe(primary);
      expect(store.isPrimaryReading(glyph, primary)).toBe(true);
      expect(store.isPrimaryReading(glyph, primary.normalize('NFD'))).toBe(true);
      for (const reading of secondary) expect(store.isPrimaryReading(glyph, reading)).toBe(false);
      expect(store.isPrimaryReading(glyph, 'unknown')).toBe(false);
    }
    for (const [glyph, review] of Object.entries(store.catalog.readingMeanings)) {
      expect(store.primaryReading(glyph), glyph).toBe(Object.keys(review.readings)[0]);
    }
  });

  it('uses the sole character reading without borrowing component or family readings', () => {
    store.hydrateCatalog(readCatalog());
    expect(store.primaryReading('字')).toBe('zì');
    expect(store.isPrimaryReading('字', 'zì')).toBe(true);
    expect(store.isPrimaryReading('字', 'zī')).toBe(false);
    expect(store.primaryReading('水')).toBe('shuǐ');
    expect(store.primaryReading('⻗')).toBeUndefined();
    expect(store.primaryReading('unknown')).toBeUndefined();
    expect(store.isPrimaryReading('unknown', '')).toBe(false);
  });

  it('fails closed on stale reviews and unreviewed polyphones, and rebuilds after hydration', () => {
    store.hydrateCatalog(readCatalog());
    expect(store.primaryReading('觉')).toBe('jué');
    const row = store.catalog.characters.find(row => row[0] === '觉')!;
    row[2] = 'changed source meaning';
    expect(store.primaryReading('觉')).toBeUndefined();
    expect(store.isPrimaryReading('觉', 'jué')).toBe(false);
    store.hydrateCatalog(readCatalog());
    expect(store.primaryReading('觉')).toBe('jué');
    delete store.catalog.readingMeanings['觉'];
    expect(store.primaryReading('觉')).toBeUndefined();
  });
});

describe('split catalogue loading', () => {
  it('keeps usage off metadata-only cards, then shares an upgrade without refetching metadata', async () => {
    const fetchFile = vi.fn(async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public${url}`, 'utf8')) }));
    vi.stubGlobal('fetch', fetchFile);
    const usage = await import('./usage-frequency');
    const metadata = store.loadCatalogMetadata();
    expect(store.loadCatalogMetadata()).toBe(metadata);
    await metadata;
    expect(store.catalog.loaded).toBe(true);
    expect(usage.usageOrder.loaded).toBe(false);
    expect(store.characterAudioRequest('䗚蟭', 'bó jiāo').browserText).toBeUndefined();
    expect(fetchFile.mock.calls.some(([url]) => url === '/data/usage-order.json')).toBe(false);
    const version = store.catalog.version;
    const upgrade = store.loadCatalog();
    const separateUsage = usage.loadUsageOrder();
    await Promise.all([upgrade, separateUsage]);
    expect(store.catalog.version).toBe(version);
    expect(fetchFile.mock.calls.filter(([url]) => url === '/data/catalog.json')).toHaveLength(1);
    expect(fetchFile.mock.calls.filter(([url]) => url === '/data/usage-order.json')).toHaveLength(1);
    expect(usage.usageOrder.data).toEqual(JSON.parse(readFileSync('public/data/usage-order.json', 'utf8')));
    expect(store.characterAudioRequest('䗚蟭', 'bó jiāo').browserText).toBe('博交');
  });

  it('retries unavailable rank tables without discarding already usable card metadata', async () => {
    let fail = true;
    const fetchFile = vi.fn(async (url: string) => ({ ok: !(fail && url === '/data/usage-order.json'), status: 503, json: async () => JSON.parse(readFileSync(`public${url}`, 'utf8')) }));
    vi.stubGlobal('fetch', fetchFile);
    await store.loadCatalogMetadata();
    await expect(store.loadCatalog()).rejects.toThrow('usage order 503');
    const usage = await import('./usage-frequency');
    expect(store.catalog.loaded).toBe(true);
    expect(usage.usageOrder.loaded).toBe(false);
    expect(usage.usageOrder.data).toBeNull();
    fail = false;
    await store.loadCatalog();
    expect(usage.usageOrder.loaded).toBe(true);
    expect(fetchFile.mock.calls.filter(([url]) => url === '/data/catalog.json')).toHaveLength(1);
    expect(fetchFile.mock.calls.filter(([url]) => url === '/data/usage-order.json')).toHaveLength(2);
  });

  it('joins the recorded sections and sidecars once while retaining shared row arrays', async () => {
    const rows = { characters: store.catalog.characters, radicals: store.catalog.radicals, components: store.catalog.components, strokes: store.catalog.strokes };
    const fetchFile = vi.fn(async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public${url}`, 'utf8')) }));
    vi.stubGlobal('fetch', fetchFile);
    const first = store.loadCatalog();
    expect(store.loadCatalog()).toBe(first);
    await first;

    const data = readCatalog();
    for (const key of ['characters', 'radicals', 'components'] as const) {
      expect(store.catalog[key]).toBe(rows[key]);
      const revised = new Set(data.readingRevisions?.filter(revision => key === 'characters' ? revision.recordedRow : revision.recordedSections?.[key]).map(revision => revision.glyph));
      if (key === 'characters') for (const glyph of Object.keys(data.characterAdditions?.records ?? {})) revised.add(glyph);
      expect(store.catalog[key]).toHaveLength(data[key].length);
      expect(store.catalog[key].filter(row => !revised.has(row[0]))).toEqual(data[key].filter(row => !revised.has(row[0])));
      expect(store.catalog[key].map(row => [row[0], ...row.slice(2)])).toEqual(data[key].map(row => [row[0], ...row.slice(2)]));
      expect(fetchFile.mock.calls.filter(([url]) => url === `/data/${key}.json`)).toHaveLength(1);
    }
    expect(store.catalog.strokes).toBe(rows.strokes);
    const strokeData = JSON.parse(readFileSync('public/data/strokes.json', 'utf8')) as StrokeFile;
    expect(store.catalog.strokes).toEqual(strokeData.strokes);
    expect(fetchFile.mock.calls.filter(([url]) => url === '/data/strokes.json')).toHaveLength(1);
    expect(store.catalog.trees).toEqual(data.trees);
    const retainedBindings = Object.fromEntries(Object.entries(data.readingAudio).map(([glyph, bindings]) => [glyph, Object.fromEntries(Object.keys(bindings).map(reading => [reading, store.catalog.readingAudio[glyph]?.[reading]]))]));
    expect(retainedBindings).toEqual(data.readingAudio);
    expect(store.readingMeaning('了', 'liǎo')).toBe('to finish; to understand (as in 了解)');
    expect(store.catalog.loaded).toBe(true);
    expect(store.catalog.version).toBe(1); // Runtime invalidation counter, independent of file schema version.
    const requests = fetchFile.mock.calls.length;
    await store.loadCatalog();
    expect(fetchFile).toHaveBeenCalledTimes(requests);
  });

  it('applies the sourced 伲 reading choice without mutating its imported tuple or retagging the original recording', () => {
    const data = readCatalog();
    const original = JSON.stringify(data);
    store.hydrateCatalog(data);
    expect(store.catalog.characters.find(row => row[0] === '伲')?.[1]).toBe('nì / nǐ');
    expect(store.readingMeaning('伲', 'nì')).toBe('I; we; my; our (dialectal)');
    expect(store.readingMeaning('伲', 'nǐ')).toBe('you (archaic variant of 你)');
    expect(store.catalog.readingAudio['伲']).toMatchObject({ 'ní': 'cmn-syl-ni2', 'nì': 'cmn-syl-ni4', 'nǐ': 'cmn-syl-ni3' });
    expect(JSON.stringify(data)).toBe(original);
  });

  it('drops both the pronunciation choice and added audio if the exact original tuple changes', () => {
    const data = readCatalog();
    data.characters.find(row => row[0] === '伲')![2] = 'updated source definition';
    store.hydrateCatalog(data);
    expect(store.catalog.characters.find(row => row[0] === '伲')?.[1]).toBe('ní / nǐ');
    expect(store.readingMeanings('伲')).toBeNull();
    expect(store.catalog.readingAudio['伲']?.['nì']).toBeUndefined();
  });

  it('restores 剖 pǒu with its exact pou3 recording while preserving the original pǒ/po3 import', () => {
    const data = readCatalog();
    const original = JSON.stringify(data);
    store.hydrateCatalog(data);
    expect(store.catalog.characters.find(row => row[0] === '剖')?.[1]).toBe('pōu / pǒu');
    expect(store.catalog.readingAudio['剖']).toMatchObject({ 'pōu': 'cmn-syl-pou1', 'pǒ': 'cmn-syl-po3', 'pǒu': 'cmn-syl-pou3' });
    expect(store.characterRecording('剖', 'pǒu')?.url).toBe(data.audio['cmn-syl-pou3']?.url);
    expect(store.characterRecording('剖', 'pǒu')?.url).not.toBe(data.audio['cmn-syl-po3']?.url);
    expect(JSON.stringify(data)).toBe(original);
  });

  it('restores both 艮 readings across only the reviewed section tuples, with independent recordings', () => {
    const data = readCatalog();
    const original = JSON.stringify(data);
    store.hydrateCatalog(data);
    for (const section of ['characters', 'radicals', 'components'] as const) {
      expect(store.catalog[section].find(row => row[0] === '艮')?.[1]).toBe('gěn / gèn');
    }
    expect(store.readingMeaning('艮', 'gěn')).toContain('tough; chewy');
    expect(store.readingMeaning('艮', 'gěn')).not.toContain('trigram');
    expect(store.readingMeaning('艮', 'gèn')).toContain('mountain trigram ☶; hexagram ䷳');
    expect(store.characterRecording('艮', 'gěn')).toMatchObject({ ...data.audio['cmn-syl-gen3'], glyph: '艮', reading: 'gěn' });
    expect(store.characterRecording('艮', 'gèn')).toMatchObject({ ...data.audio['cmn-syl-gen4'], glyph: '艮', reading: 'gèn' });
    expect(JSON.stringify(data)).toBe(original);
  });

  it.each(['characters', 'radicals', 'components'] as const)('drops the 艮 revision when its exact %s tuple changes', section => {
    const data = readCatalog();
    data[section].find(row => row[0] === '艮')![3] += ' changed';
    store.hydrateCatalog(data);
    expect(store.catalog[section].find(row => row[0] === '艮')?.[1]).toBe('gěn');
    if (section === 'characters') {
      expect(store.readingMeanings('艮')).toBeNull();
      expect(store.catalog.readingAudio['艮']?.['gèn']).toBeUndefined();
    }
  });

  it('retains the original source tuple behind a valid overlay and rejects edits on either side', () => {
    const data = readCatalog();
    const source = data.characters.find(row => row[0] === '卷')!;
    store.hydrateCatalog(data);
    const displayed = store.catalog.characters.find(row => row[0] === '卷')!;
    expect(displayed[1]).toBe('juǎn / juàn');
    expect(store.recordedCatalogRow(displayed)).toBe(source);
    const originalMeaning = source[2];
    source[2] = 'changed source';
    expect(store.recordedCatalogRow(displayed)).toBeUndefined();
    source[2] = originalMeaning;
    expect(store.recordedCatalogRow(displayed)).toBe(source);
    displayed[1] = 'edited display reading';
    expect(store.recordedCatalogRow(displayed)).toBeUndefined();
  });

  it.each(['了', '发'])('completes the independently bound %s Components reading list without changing source tuples', glyph => {
    const data = readCatalog();
    const before = JSON.stringify(data);
    const original = data.components.find(row => row[0] === glyph)!;
    const sourcePinyin = original[1];
    store.hydrateCatalog(data);
    const component = store.catalog.components.find(row => row[0] === glyph)!;
    const character = store.catalog.characters.find(row => row[0] === glyph)!;
    expect(component[1]).toBe(character[1]);
    expect(component[1].split(' / ').length).toBeGreaterThan(sourcePinyin.split(' / ').length);
    expect(store.recordedCatalogRow(component)).toBe(original);
    expect(store.readingMeanings(glyph)?.map(item => item.reading)).toEqual(component[1].split(' / '));
    expect(JSON.stringify(data)).toBe(before);
    original[3] += ' source changed';
    store.hydrateCatalog(data);
    expect(store.catalog.components.find(row => row[0] === glyph)?.[1]).toBe(sourcePinyin);
    expect(store.catalog.characters.find(row => row[0] === glyph)?.[1]).toBe(character[1]);
  });

  it.each(['characters', 'radicals', 'components', 'strokes', 'character-meaning-normalizations'] as const)('keeps an incomplete load unpublished and retries failed %s', async section => {
    let fail = true;
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url === `/data/${section}.json` && fail) return { ok: false, status: 503 };
      return { ok: true, json: async () => JSON.parse(readFileSync(`public${url}`, 'utf8')) };
    }));
    await expect(store.loadCatalog()).rejects.toThrow(`${section} 503`);
    expect(store.catalog.loaded).toBe(false);
    expect(store.catalog.version).toBe(0);
    expect(store.catalog.characters).toEqual([]);
    expect(store.catalog.radicals).toEqual([]);
    expect(store.catalog.components).toEqual([]);
    expect(store.catalog.strokes).toEqual([]);

    fail = false;
    await store.loadCatalog();
    expect(store.catalog.loaded).toBe(true);
    expect(store.catalog[section === 'character-meaning-normalizations' ? 'meaningNormalizations' : section].length).toBeGreaterThan(0);
  });
});

it('ignores pinyin capitalisation without moving secondary meanings to the primary reading', () => {
  store.hydrateCatalog(readCatalog());
  expect(store.isPrimaryReading('舍', 'Shě')).toBe(true);
  expect(store.isPrimaryReading('舍', 'Shè')).toBe(false);
  expect(store.readingMeaning('舍', 'Shè')).toBe(store.readingMeaning('舍', 'shè'));
  expect(store.readingMeaning('舍', 'Shè')).toContain('residence');
  expect(store.readingMeaning('舍', 'Shě')).not.toContain('residence');
});

describe('source-bound practical English before usage notes', () => {
  it('displays the practical 䖃 translation on the shared character lead', async () => {
    store.hydrateCatalog(readCatalog());
    const row = store.catalog.characters.find(row => row[0] === '䖃')!;
    const { glyphLead } = await import('./vocabulary-meaning');
    expect(store.readingMeaning('䖃', 'yuè')).toBe('water rippling in the wind; only used in 䖃䖃');
    expect(glyphLead('Characters', row[0], row[1], row[2]).lead.startsWith('water rippling in the wind')).toBe(true);
    expect(glyphLead('Characters', row[0], row[1], row[2]).full).toContain('only used in 䖃䖃');
  });

  it('applies every reviewed English lead without changing other reading meanings', () => {
    type Review = {
      entries: Record<string, { recordedReadings: Record<string, string>; changes: Record<string, { prefix: string; meaning: string }> }>;
    };
    const review = JSON.parse(readFileSync('importer/data/character-meanings/practical-glosses/review.json', 'utf8')) as Review;
    const followup = JSON.parse(readFileSync('importer/data/character-meanings/practical-glosses/followup-review.json', 'utf8')) as Review;
    for (const [glyph, record] of Object.entries(followup.entries)) {
      const previous = review.entries[glyph];
      review.entries[glyph] = { ...record, changes: { ...previous?.changes, ...record.changes } };
    }
    store.hydrateCatalog(readCatalog());
    for (const [glyph, record] of Object.entries(review.entries)) {
      for (const [reading, before] of Object.entries(record.recordedReadings)) {
        const expected = record.changes[reading]?.meaning ?? before;
        if (reading.includes('/')) {
          const row = store.catalog.characters.find(row => row[0] === glyph)!;
          expect(store.definitionSupplement(glyph, row[1], row[2])?.meaning, glyph).toBe(expected);
        } else {
          expect(store.readingMeaning(glyph, reading), `${glyph} ${reading}`).toBe(expected);
        }
      }
    }
  });

  it('shows a direct English lead for a variant and preserves secondary compound readings', async () => {
    store.hydrateCatalog(readCatalog());
    const { glyphLead } = await import('./vocabulary-meaning');
    const small = store.catalog.characters.find(row => row[0] === '尛')!;
    expect(glyphLead('Characters', small[0], small[1], small[2]).lead.startsWith('tiny; insignificant')).toBe(true);
    expect(store.readingMeaning('薄', 'bò')).toBe('mint (the plant) (in 薄荷); see 薄荷 (bò he)');
    expect(store.readingMeaning('薄', 'báo')).toContain('thin');
    expect(store.readingMeaning('薄', 'báo')).not.toContain('mint');
    expect(store.readingMeaning('垃', 'lè')).toContain('Taiwan reading');
    expect(store.catalog.characters.find(row => row[0] === '垃')?.[1]).toBe('lā / lè');
    expect(store.readingMeaning('𧊭', 'yīn')).toBe('a kind of wasp (in 𧊭䗸); (Classical) only used in 𧊭䗸');
  });

  it('rejects a practical lead after its original meaning map changes', () => {
    const data = readCatalog();
    data.characterAdditions!.records['䖃']!.readings['yuè'] = 'updated source definition';
    store.hydrateCatalog(data);
    const row = store.catalog.characters.find(row => row[0] === '䖃')!;
    expect(store.readingMeaning('䖃', 'yuè')).toBe('updated source definition');
    expect(store.definitionSupplement('䖃', row[1], row[2])).toBeUndefined();
  });
});
