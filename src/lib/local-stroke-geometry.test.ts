import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadStrokeGeometry, StrokeDataUnavailable } from './character-enrichment';

afterEach(() => vi.unstubAllGlobals());

describe('self-hosted stroke geometry', () => {
  it.each(['一', '艹'])('loads the exact local file for %s and preserves its original byte checksum', async glyph => {
    const manifest = JSON.parse(readFileSync('public/data/hanzi-writer-data/manifest.json', 'utf8'));
    const entry = manifest.files[glyph];
    const raw = readFileSync(`public/data/hanzi-writer-data/${entry.file}`);
    const fetcher = vi.fn(async () => new Response(raw));
    vi.stubGlobal('fetch', fetcher);
    const pending = loadStrokeGeometry(glyph);
    expect(loadStrokeGeometry(glyph)).toBe(pending);
    const geometry = await pending;
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(`/data/hanzi-writer-data/${entry.file}`);
    expect(geometry.checksum).toBe(createHash('sha256').update(raw).digest('hex'));
    expect(geometry.checksum).toBe(entry.sha256);
    expect(geometry.data).toMatchObject(JSON.parse(raw.toString('utf8')));
  });

  it('distinguishes an absent exact glyph from a failed request and permits retry', async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(loadStrokeGeometry('𧢲')).rejects.toThrow('Failed to fetch');
    await expect(loadStrokeGeometry('𧢲')).rejects.toBeInstanceOf(StrokeDataUnavailable);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('rejects invalid local geometry and permits a fresh request', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ strokes: ['M 0 0'], medians: [] })));
    vi.stubGlobal('fetch', fetcher);
    await expect(loadStrokeGeometry('二')).rejects.toThrow('Invalid stroke geometry');
    await expect(loadStrokeGeometry('二')).rejects.toThrow('Invalid stroke geometry');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('keeps an unavailable supplementary-plane code point exact instead of substituting a BMP glyph', async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(loadStrokeGeometry('𠂉')).rejects.toBeInstanceOf(StrokeDataUnavailable);
    expect(fetcher).toHaveBeenCalledExactlyOnceWith('/data/hanzi-writer-data/20089.json');
  });

  it.each(['', '一二', '../manifest'])('rejects non-character input %j without making a request', async value => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await expect(loadStrokeGeometry(value)).rejects.toBeInstanceOf(StrokeDataUnavailable);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
