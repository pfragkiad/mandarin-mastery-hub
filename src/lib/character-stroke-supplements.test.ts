import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const characterManifest = () => JSON.parse(readFileSync('src/data/character-stroke-outlines.json', 'utf8'));
let strokeNames: typeof import('./stroke-names').strokeNames;
let supplementalStrokeNames: typeof import('./stroke-name-supplements').supplementalStrokeNames;
let loadStrokeGeometry: typeof import('./character-enrichment').loadStrokeGeometry;

beforeEach(async () => {
  vi.resetModules();
  strokeNames = (await import('./stroke-names')).strokeNames;
  supplementalStrokeNames = (await import('./stroke-name-supplements')).supplementalStrokeNames;
  loadStrokeGeometry = (await import('./character-enrichment')).loadStrokeGeometry;
});
afterEach(() => vi.unstubAllGlobals());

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

describe('Mainland AnimCJK character stroke supplements', () => {
  it('loads 齉’s exact Mainland outline and 36 cnchar-order stroke names without requesting extra name files', async () => {
    const fetcher = serve();
    const geometry = await loadStrokeGeometry('齉');
    expect(geometry.data.strokes).toHaveLength(36);
    expect(geometry.data.medians).toHaveLength(36);
    expect(geometry.source).toMatchObject({ name: 'AnimCJK', recordedAs: '齉', style: 'Mainland (ZhHans)', exact: true });
    const names = await strokeNames('齉');
    expect(names).toHaveLength(36);
    expect(names?.[0]).toEqual({ name: '撇', pinyin: 'piě' });
    expect(names?.[35]).toEqual({ name: '捺', pinyin: 'nà' });
    expect(fetcher.mock.calls.map(([url]) => url)).not.toContain('/data/stroke-names/character-supplements.json');
  });

  it.each([
    ['鸛', 28, 'cnchar-trad'],
    ['貰', 12, 'cnchar-trad'],
    ['驃', 21, 'cnchar-trad'],
    ['㐄', 3, 'hanzilib'],
    ['丅', 2, 'hanzilib'],
    ['囬', 7, 'hanzilib'],
  ] as const)('loads %s’s complementary provisional names from %s matched to its Mainland outline', async (glyph, count, sourceLabel) => {
    const fetcher = serve();
    const geometry = await loadStrokeGeometry(glyph);
    expect(geometry.data.strokes).toHaveLength(count);
    expect(geometry.source).toMatchObject({ name: 'AnimCJK', recordedAs: glyph, style: 'Mainland (ZhHans)', exact: true });
    const result = await strokeNames(glyph);
    expect(result).toHaveLength(count);
    expect(result?.every(stroke => stroke.provisional && stroke.source?.includes(sourceLabel))).toBe(true);
    expect(fetcher.mock.calls.map(([url]) => url)).toContain('/data/stroke-names/character-supplements.json');
  });

  it('keeps equal-complexity slash alternatives for 髏, 魴 and 鰒', async () => {
    serve();
    const names = await strokeNames('髏');
    expect(names).toHaveLength(20);
    const alt = names?.find(stroke => stroke.ambiguous);
    expect(alt).toMatchObject({ name: '横撇 / 横钩', pinyin: 'héng piě / héng gōu', alternatives: ['横撇', '横钩'], provisional: true });
  });

  it('provides exact Mainland outlines and basic fallback labels for characters without detailed name tables', async () => {
    serve();
    const { strokeLabelsForGeometry } = await import('./stroke-name-fallback');
    for (const [glyph, count] of [['茝', 10], ['齁', 19], ['拤', 8], ['熥', 14]] as const) {
      expect(await strokeNames(glyph)).toBeNull();
      const geometry = await loadStrokeGeometry(glyph);
      expect(geometry.data.strokes).toHaveLength(count);
      const labels = strokeLabelsForGeometry(geometry.data, null);
      expect(labels).toHaveLength(count);
      expect(labels.every(label => label.name && label.pinyin && label.estimated)).toBe(true);
    }
  });

  it('rejects stale character geometry hashes or mismatched outline styles', async () => {
    serve((url, value) => {
      if (url.endsWith('character-supplements.json')) value.records['鸛'].geometrySha256 = '0'.repeat(64);
      return value;
    });
    expect(await supplementalStrokeNames('鸛')).toBeNull();

    vi.resetModules();
    supplementalStrokeNames = (await import('./stroke-name-supplements')).supplementalStrokeNames;
    const target = characterManifest()['貰'].file;
    serve((url, value) => {
      if (url === target) value.source.style = 'Taiwan (ZhHant)';
      return value;
    });
    expect(await supplementalStrokeNames('貰')).toBeNull();
  });

  it('rejects a substituted source glyph under a character manifest key', async () => {
    const target = characterManifest()['齁'].file;
    serve((url, value) => {
      if (url === target) value.source.recordedAs = '齉';
      return value;
    });
    await expect(loadStrokeGeometry('齁')).rejects.toThrow('Invalid exact component source');
  });
});
