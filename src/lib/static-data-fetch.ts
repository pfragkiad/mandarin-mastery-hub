import { createIsomorphicFn } from '@tanstack/react-start';

/** Fetch a public data asset without bundling its contents. SSR needs an absolute
 * URL from the current request; browser navigation keeps the same-origin path.
 * In development, forwarded preview addresses are outside the sandbox: use the
 * actual local request host/protocol, not the proxy's public HTTPS address. */
export const fetchStaticData = createIsomorphicFn()
  .server(async (path: string): Promise<Response> => {
    const { getRequestUrl } = await import('@tanstack/react-start/server');
    const origin = import.meta.env.DEV
      ? getRequestUrl({ xForwardedHost: false, xForwardedProto: false }).origin
      : getRequestUrl().origin;
    return fetch(new URL(path, origin));
  })
  .client(async (path: string): Promise<Response> => fetch(path));