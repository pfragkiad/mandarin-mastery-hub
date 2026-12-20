import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RadicalForm } from './radical-strokes';

const geometry = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock('./character-enrichment', () => ({ loadStrokeGeometry: geometry.load }));
const fixture = () => JSON.parse(readFileSync('public/data/stroke-names/supplements.json', 'utf8'));
let names: typeof import('./stroke-name-supplements').supplementalStrokeNames;

beforeEach(async () => {
  vi.resetModules();
  geometry.load.mockReset();
  names = (await import('./stroke-name-supplements')).supplementalStrokeNames;
});
afterEach(() => vi.unstubAllGlobals());

function prepare(glyph: string, file = fixture()) {
  const record = file.records[glyph];
  geometry.load.mockResolvedValue({ checksum: record.geometrySha256,
    data: { strokes: Array.from({ length: record.strokeCount }, () => 'M 0 0'), medians: [] } });
  const fetcher = vi.fn(async () => new Response(JSON.stringify(file)));
  vi.stubGlobal('fetch', fetcher);
  return { record, fetcher };
}

describe('complementary recorded and provisional stroke names', () => {
  it('loads the real handoff lazily and keeps 丟’s exact recorded sequence', async () => {
    const { fetcher } = prepare('丟');
    expect(fetcher).not.toHaveBeenCalled();
    const result = await names('丟');
    expect(result?.map(stroke => stroke.name)).toEqual(['横', '横', '竖', '横', '撇折', '点']);
    expect(result?.[4]).toEqual({ name: '撇折', pinyin: 'piě zhé', source: 'cnchar-trad 3.2.6' });
    expect(fetcher).toHaveBeenCalledExactlyOnceWith('/data/stroke-names/supplements.json');
    await names('丟');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('retains the recorded alternatives of 亞 rather than resolving a source ambiguity silently', async () => {
    prepare('亞');
    expect((await names('亞'))?.[3]).toMatchObject({ name: '竖折撇 / 竖折折', pinyin: 'shù zhé piě / shù zhé zhé', ambiguous: true });
  });

  it('keeps 鱻’s component-derived name version explicitly provisional', async () => {
    prepare('鱻');
    const result = await names('鱻');
    expect(result).toHaveLength(33);
    expect(result?.[1]).toMatchObject({ name: '横钩', pinyin: 'héng gōu', provisional: true });
    expect(result?.every(stroke => stroke.provisional)).toBe(true);
  });

  it('keeps equal-complexity source disagreements slash separated', async () => {
    prepare('與');
    const result = await names('與');
    expect(result?.some(stroke => stroke.name.includes(' / ') && stroke.ambiguous && stroke.provisional)).toBe(true);
    expect(result?.every(stroke => stroke.name && stroke.pinyin)).toBe(true);
  });

  it('uses the exact-position website choice with attribution and keeps its source version provisional', async () => {
    prepare('亂');
    const result = await names('亂');
    expect(result?.[11]).toMatchObject({ name: '点', pinyin: 'diǎn', provisional: true, alternatives: ['点', '捺'] });
    expect(result?.[11]?.ambiguous).not.toBe(true);
    expect(result?.[11]?.source).toContain('https://www.dancihu.com/bishun/4e82.htm');
    expect(fixture().records['亂'].strokes[11].alternatives).toContain('捺');
  });

  it('uses longer labels only to order an explicitly estimated fallback and retains the shorter source name', async () => {
    const file = fixture();
    const entry = Object.entries(file.records).find(([, record]) =>
      (record as { strokes: { resolution?: string }[] }).strokes.some(stroke => stroke.resolution === 'fallback-source-alternatives'))!;
    const glyph = entry[0];
    const record = file.records[glyph];
    const index = record.strokes.findIndex((stroke: { resolution?: string }) => stroke.resolution === 'fallback-source-alternatives');
    prepare(glyph, file);
    const result = await names(glyph);
    expect(result?.[index]).toMatchObject({ estimated: true, ambiguous: true, fallbackReason: 'source-name-conflict' });
    expect(result?.[index]?.name.split(' / ')).toHaveLength(record.strokes[index].alternatives.length);
    expect(file.records[glyph].strokes[index].resolution).not.toBe('more-complex-name');
  });

  it.each([
    ['澀', 12, '提'], ['牴', 3, '提'], ['聯', 12, '竖提'], ['慼', 8, '斜钩'],
  ] as const)('uses the reviewed smaller-group name for %s at index %i', async (glyph, index, name) => {
    prepare(glyph);
    const result = await names(glyph);
    expect(result?.[index]).toMatchObject({ name, provisional: true });
    expect(result?.[index]?.ambiguous).not.toBe(true);
    expect(result?.[index]?.source).toContain('website names:');
    expect(fixture().records[glyph].strokes[index].alternatives.length).toBeGreaterThan(1);
  });

  it('rejects a changed geometry checksum or stroke count without shifting labels', async () => {
    const { record } = prepare('丟');
    geometry.load.mockResolvedValueOnce({ checksum: '0'.repeat(64), data: { strokes: Array(record.strokeCount).fill('M') } });
    expect(await names('丟')).toBeNull();
    geometry.load.mockResolvedValueOnce({ checksum: record.geometrySha256, data: { strokes: ['M'] } });
    expect(await names('丟')).toBeNull();
  });

  it('does not use a record stored under a different exact character', async () => {
    const file = fixture();
    file.records['丟'].character = '丢';
    prepare('丟', file);
    expect(await names('丟')).toBeNull();
    expect(geometry.load).not.toHaveBeenCalled();
  });

  it('fills only the explicitly bound, unrecorded 長 family form', async () => {
    prepare('長');
    const form: RadicalForm = { key: '168-kangxi', character: '長', aliases: [], formKind: 'kangxi-heading', strokeCount: 8,
      record: { status: 'unrecorded', strokes: [] } };
    expect(await names('長', { ...form, key: '169-kangxi' })).toBeNull();
    expect(await names('長', { ...form, record: { status: 'derived', strokes: [] } })).toBeNull();
    expect(await names('長', { ...form, character: '长' })).toBeNull();
    expect(await names('長', form)).toHaveLength(8);
  });

  it('permits retry after an optional handoff failure', async () => {
    const { fetcher } = prepare('丟');
    fetcher.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    expect(await names('丟')).toBeNull();
    expect(await names('丟')).toHaveLength(6);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('fails closed on malformed name readings while the caller retains its basic fallback', async () => {
    const file = fixture();
    file.records['丟'].strokes[0].pinyin = 'unknown reading';
    prepare('丟', file);
    expect(await names('丟')).toBeNull();
    expect(geometry.load).not.toHaveBeenCalled();
  });
});
