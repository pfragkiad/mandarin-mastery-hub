import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const componentFile = () => JSON.parse(readFileSync('public/data/stroke-names/component-supplements.json', 'utf8'));
const componentManifest = () => JSON.parse(readFileSync('src/data/component-stroke-outlines.json', 'utf8'));
let names: typeof import('./stroke-name-supplements').supplementalStrokeNames;
let geometry: typeof import('./character-enrichment').loadStrokeGeometry;

beforeEach(async () => {
  vi.resetModules();
  names = (await import('./stroke-name-supplements')).supplementalStrokeNames;
  geometry = (await import('./character-enrichment')).loadStrokeGeometry;
});
afterEach(() => vi.unstubAllGlobals());

/** Serve the real, lazy public data and optionally corrupt a single response. */
function serve(change?: (url: string, value: any) => any) {
  const fetcher = vi.fn(async (url: string) => {
    try {
      const raw = readFileSync(`public${url}`);
      if (!change) return new Response(raw);
      const value = change(url, JSON.parse(raw.toString('utf8')));
      return new Response(JSON.stringify(value));
    } catch { return new Response(null, { status: 404 }); }
  });
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}

describe('exact non-character component stroke sources', () => {
  it.each([
    ['𤴔', ['横钩', '竖', '横', '竖', '提']],
    ['𥫗', ['撇', '横', '点', '撇', '横', '点']],
    ['𦍌', ['点', '撇', '横', '横', '竖', '横']],
    ['𧾷', ['竖', '横折', '横', '竖', '横', '竖', '提']],
  ] as const)('keeps %s’s recorded component order without borrowing its heading’s sequence', async (glyph, expected) => {
    const fetcher = serve();
    const result = await names(glyph);
    expect(result?.map(stroke => stroke.name)).toEqual(expected);
    expect(result?.every(stroke => stroke.provisional)).toBe(true);
    expect(result?.every(stroke => !stroke.estimated)).toBe(true);
    expect(fetcher.mock.calls.map(([url]) => url)).toContain('/data/stroke-names/component-supplements.json');
    const bound = await geometry(glyph);
    expect(bound.source).toMatchObject({ name: 'AnimCJK', recordedAs: glyph, exact: true });
    expect(bound.data.strokes).toHaveLength(expected.length);
  });

  it.each(['亀', '斉', '歯', '竜', '鼡'])('keeps %s’s Japanese reference explicitly regional and provisional', async glyph => {
    serve();
    const result = await names(glyph);
    const bound = await geometry(glyph);
    expect(result).toHaveLength(bound.data.strokes.length);
    expect(result?.every(stroke => stroke.provisional && stroke.source?.includes('Japanese'))).toBe(true);
    expect(bound.source?.style).toBe('Japan (Ja)');
    if (glyph === '亀') {
      expect(result?.[1]?.name).toBe('横撇');
      expect(result?.[3]?.name).toBe('横折');
    }
    if (glyph === '歯') expect(result?.[9]).toMatchObject({ name: '点 / 捺', pinyin: 'diǎn / nà', ambiguous: true });
  });

  it('keeps the existing 龶 supplement first without requesting the component layer', async () => {
    const fetcher = serve();
    expect((await names('龶'))?.map(stroke => stroke.name)).toEqual(['横', '横', '竖', '横']);
    expect(fetcher.mock.calls.map(([url]) => url)).not.toContain('/data/stroke-names/component-supplements.json');
  });

  it('rejects stale component geometry hashes instead of shifting labels', async () => {
    serve((url, value) => {
      if (url.endsWith('component-supplements.json')) value.records['𧾷'].geometrySha256 = '0'.repeat(64);
      return value;
    });
    expect(await names('𧾷')).toBeNull();
  });

  it('rejects a name version whose region differs from the selected exact outline', async () => {
    serve((url, value) => {
      if (url.endsWith('component-supplements.json')) value.records['斉'].sourceRecord.region = 'Mainland (ZhHans)';
      return value;
    });
    expect(await names('斉')).toBeNull();
  });

  it('keeps basic labels after a failed optional component file and permits a retry', async () => {
    const fetcher = serve();
    const original = fetcher.getMockImplementation()!;
    let fail = true;
    fetcher.mockImplementation(async url => {
      if (url.endsWith('component-supplements.json') && fail) {
        fail = false;
        return new Response(null, { status: 503 });
      }
      return original(url);
    });
    expect(await names('𤴔')).toBeNull();
    const bound = await geometry('𤴔');
    const { strokeLabelsForGeometry } = await import('./stroke-name-fallback');
    expect(strokeLabelsForGeometry(bound.data, null).every(label => label.name && label.pinyin && label.estimated)).toBe(true);
    expect(await names('𤴔')).toHaveLength(5);
    expect(fetcher.mock.calls.filter(([url]) => url.endsWith('component-supplements.json'))).toHaveLength(2);
  });

  it('rejects a substituted source glyph even under an exact manifest key', async () => {
    const target = componentManifest()['𠘨'].file;
    serve((url, value) => {
      if (url === target) value.source.recordedAs = '几';
      return value;
    });
    await expect(geometry('𠘨')).rejects.toThrow('Invalid exact component source');
  });

  it.each(['𠘨', '𫜹'])('always has basic fallback names for %s without inventing a detailed recording', async glyph => {
    serve();
    expect(await names(glyph)).toBeNull();
    const bound = await geometry(glyph);
    const { strokeLabelsForGeometry } = await import('./stroke-name-fallback');
    const labels = strokeLabelsForGeometry(bound.data, null);
    expect(labels).toHaveLength(bound.data.strokes.length);
    expect(labels.every(label => label.name && label.pinyin && label.estimated)).toBe(true);
  });

  it.each(['𦉫', '𦥑', '𩙿'])('leaves %s unavailable when source and catalogue counts disagree', async glyph => {
    serve();
    expect(componentManifest()[glyph]).toBeUndefined();
    expect(componentFile().records[glyph]).toBeUndefined();
    const { StrokeDataUnavailable } = await import('./character-enrichment');
    await expect(geometry(glyph)).rejects.toBeInstanceOf(StrokeDataUnavailable);
  });
});
