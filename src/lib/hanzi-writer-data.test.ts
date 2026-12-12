import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('fetchHanziWriterData', () => {
  it('falls back to another host when the first one is unreachable', async () => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      calls.push(url);
      if (url.startsWith('https://cdn.jsdelivr.net/')) throw new TypeError('Failed to fetch');
      return new Response('{}', { status: 200 });
    }));
    const { fetchHanziWriterData } = await import('./hanzi-writer-data');
    expect((await fetchHanziWriterData('很')).status).toBe(200);
    expect(calls).toHaveLength(2);
    expect(calls[1]).toBe('https://unpkg.com/hanzi-writer-data@2.0.1/%E5%BE%88.json');
    // The working host is remembered, so the next glyph does not wait on the dead one.
    await fetchHanziWriterData('好');
    expect(calls).toHaveLength(3);
  });

  it('treats a 404 as final and never tries another host', async () => {
    const fetchMock = vi.fn(async () => new Response('', { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    const { fetchHanziWriterData } = await import('./hanzi-writer-data');
    expect((await fetchHanziWriterData('𬺰')).status).toBe(404);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('fails when every host is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    const { fetchHanziWriterData } = await import('./hanzi-writer-data');
    await expect(fetchHanziWriterData('很')).rejects.toThrow('Failed to fetch');
  });
});
