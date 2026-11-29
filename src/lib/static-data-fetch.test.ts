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
  getRequestUrl: (options?: { xForwardedHost?: boolean; xForwardedProto?: boolean }) =>
    new URL(options?.xForwardedHost === false && options.xForwardedProto === false
      ? 'http://localhost:8080/lessons/char-4EE5'
      : 'https://mandarin-character-joy.lovable.app/lessons/char-4EE5'),
}));
import { fetchStaticData } from './static-data-fetch';

afterEach(() => { runtime.client = false; vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('lazy static lesson fetching', () => {
  const path = '/data/study_lessons/lessons/independent/CHARACTER_LESSON_YI/CHARACTER_LESSON_YI.json';

  it('resolves a direct SSR visit against the current site without changing the asset path', async () => {
    vi.stubEnv('DEV', false);
    const response = new Response('{"lesson_id":"char-4EE5"}');
    const fetch = vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', fetch);
    expect(await fetchStaticData(path)).toBe(response);
    expect(fetch.mock.calls[0]?.[0]?.href).toBe(`https://mandarin-character-joy.lovable.app${path}`);
  });

  it('uses the internal server origin behind the preview proxy, never its unreachable forwarded HTTPS address', async () => {
    vi.stubEnv('DEV', true);
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    await fetchStaticData(path);
    expect(fetch.mock.calls[0]?.[0]?.href).toBe(`http://localhost:8080${path}`);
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