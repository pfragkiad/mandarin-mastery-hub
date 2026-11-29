import { createIsomorphicFn } from '@tanstack/react-start';

/** Fetch a public data asset without bundling its contents. SSR needs an absolute
 * URL from the current request; browser navigation keeps the same-origin path. */
export const fetchStaticData = createIsomorphicFn()
  .server(async (path: string): Promise<Response> => {
    const { getRequestUrl } = await import('@tanstack/react-start/server');
    return fetch(new URL(path, getRequestUrl().origin));
  })
  .client(async (path: string): Promise<Response> => fetch(path));