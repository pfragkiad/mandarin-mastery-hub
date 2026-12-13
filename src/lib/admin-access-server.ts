export function serverSecret(env: unknown, name: string): string | undefined {
  if (typeof env === "object" && env !== null && name in env) {
    const value = (env as Record<string, unknown>)[name];
    if (typeof value === "string") return value.trim();
  }
  return typeof process !== "undefined" ? process.env[name]?.trim() : undefined;
}

/** Check the shared, high-entropy code without exposing either secret to the browser. */
export async function checkAdminAccess(
  request: Request,
  env: unknown,
): Promise<"allowed" | "denied" | "unconfigured"> {
  const expected = serverSecret(env, "ADMIN_ACCESS_CODE");
  if (
    !expected ||
    !/^[A-Za-z0-9_-]{32,128}$/.test(expected) ||
    new Set(expected).size < 12 ||
    expected === serverSecret(env, "FISH_AUDIO_API_KEY")
  )
    return "unconfigured";
  const actual = request.headers.get("x-admin-access-code") ?? "";
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(actual)) return "denied";
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(actual)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const left = new Uint8Array(a);
  const right = new Uint8Array(b);
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i]! ^ right[i]!;
  return difference === 0 ? "allowed" : "denied";
}

export async function handleAdminAccess(request: Request, env: unknown): Promise<Response> {
  const headers = { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" };
  if (request.method !== "GET")
    return new Response("Method not allowed.", { status: 405, headers });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return new Response("Invalid origin.", { status: 403, headers });
  const result = await checkAdminAccess(request, env);
  return new Response(
    result === "allowed"
      ? "authorized"
      : result === "denied"
        ? "Invalid admin access code."
        : "Admin access is not configured.",
    {
      status: result === "allowed" ? 200 : result === "denied" ? 401 : 503,
      headers,
    },
  );
}
