import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchHanziWriterData } from './hanzi-writer-data';

afterEach(() => vi.unstubAllGlobals());

describe('fetchHanziWriterData', () => {
  it('fetches the exact character from the app origin', async () => {
    const response = new Response('{}');
    const fetchMock = vi.fn(async () => response);
    vi.stubGlobal('fetch', fetchMock);
    expect(await fetchHanziWriterData('很')).toBe(response);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/data/hanzi-writer-data/5f88.json');
  });

  it('returns a missing-outline 404 without requesting an external host', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    expect((await fetchHanziWriterData('𬺰')).status).toBe(404);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/data/hanzi-writer-data/2ceb0.json');
  });

  it('preserves network failures without requesting an external host', async () => {
    const fetchMock = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
    vi.stubGlobal('fetch', fetchMock);
    await expect(fetchHanziWriterData('很')).rejects.toThrow('Failed to fetch');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['', '很好', '../manifest'])('rejects invalid input %j before fetching', async input => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(fetchHanziWriterData(input)).rejects.toThrow('Expected one exact character');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
