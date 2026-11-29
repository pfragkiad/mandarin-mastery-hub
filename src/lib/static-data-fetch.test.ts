import { afterEach, describe, expect, it, vi } from 'vitest';

// Exercise both runtime branches without needing an active SSR request context.
const runtime = vi.hoisted(() => ({ client: false }));
vi.mock('@tanstack/react-start', () => ({
  createIsomorphicFn: () => ({
    server: (server: (path: string) => Promise<Response>) => ({
      client: (client: (path: string) => Promise<Response>) =>
        (path: string) => runtime.client ? client(path) : server(path),
    }),
  }),
}));
vi.mock('@tanstack/react-start/server', () => ({
  getRequestUrl: () => new URL('https://mandarin-character-joy.lovable.app/lessons/char-4EE5'),
}));
import { fetchStaticData } from './static-data-fetch';

afterEach(() => { runtime.client = false; vi.unstubAllGlobals(); });

describe('lazy static lesson fetching', () => {
  const path = '/data/study_lessons/lessons/independent/CHARACTER_LESSON_YI/CHARACTER_LESSON_YI.json';

  it('resolves a direct SSR visit against the current site without changing the asset path', async () => {
    const response = new Response('{"lesson_id":"char-4EE5"}');
    const fetch = vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', fetch);
    expect(await fetchStaticData(path)).toBe(response);
    expect(fetch.mock.calls[0]?.[0]?.href).toBe(`https://mandarin-character-joy.lovable.app${path}`);
  });

  it('keeps browser navigation on the relative same-origin asset URL', async () => {
    runtime.client = true;
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    await fetchStaticData(path);
    expect(fetch).toHaveBeenCalledWith(path);
  });

  it('preserves failed responses for the lesson loader to reject rather than inventing content', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
    expect((await fetchStaticData(path)).status).toBe(404);
  });
});