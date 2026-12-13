import { checkAdminAccess, serverSecret } from "./admin-access-server";

const voice = "933563129e564b19a115bedd57b7406a";
const headers = { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" };

function reply(status: number, message: string): Response {
  return new Response(message, { status, headers });
}

async function readText(request: Request): Promise<string | null> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof data !== "object" || data === null || !("text" in data)) return null;
    const text = data.text;
    return typeof text === "string" &&
      text.length <= 300 &&
      /\p{Script=Han}/u.test(text) &&
      /^[\p{Script=Han}\p{P}\p{N}\p{Z}\s]+$/u.test(text)
      ? text
      : null;
  } catch {
    return null;
  }
}

/** Hosted endpoint: only a separately configured high-entropy access code can use the API key. */
export async function handleFishTts(request: Request, env: unknown): Promise<Response> {
  const key = serverSecret(env, "FISH_AUDIO_API_KEY");
  if (!key) return reply(503, "Fish Audio is not configured.");
  if (request.method !== "GET" && request.method !== "POST")
    return reply(405, "Method not allowed.");
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return reply(403, "Invalid origin.");
  if (request.method === "POST" && !origin)
    return reply(403, "A same-origin browser request is required.");
  const access = await checkAdminAccess(request, env);
  if (access === "unconfigured") return reply(503, "Admin access is not configured.");
  if (access === "denied") return reply(401, "Admin access code is incorrect.");
  if (request.method === "GET") return reply(200, "configured");
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? ""))
    return reply(415, "JSON is required.");
  const text = await readText(request);
  if (!text) return reply(400, "Enter Mandarin text of up to 300 characters.");
  try {
    const response = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        model: "s3-pro-free",
      },
      body: JSON.stringify({ text, reference_id: voice, format: "mp3", language: "zh-CN" }),
      signal: request.signal,
    });
    if (!response.ok) return reply(502, `Fish Audio request failed (${response.status}).`);
    return new Response(response.body, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
    });
  } catch {
    return reply(502, "Fish Audio could not be reached.");
  }
}
