import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type ViteDevServer } from "vite";
import { resolve } from "node:path";
import { fishTtsDevPlugin } from "./fish-tts-dev";

describe("local Fish Audio proxy", () => {
  let server: ViteDevServer;
  let origin: string;
  const nativeFetch = globalThis.fetch;
  const upstream = vi.fn();
  const previousKey = process.env["FISH_AUDIO_API_KEY"];
  const previousCode = process.env["ADMIN_ACCESS_CODE"];
  const code = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcd";

  beforeAll(async () => {
    process.env["FISH_AUDIO_API_KEY"] = "test-key";
    process.env["ADMIN_ACCESS_CODE"] = code;
    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      if (url === "https://api.fish.audio/v1/tts") return upstream(input, init);
      if (url.startsWith("http://127.0.0.1:")) return nativeFetch(input, init);
      throw new Error("Unexpected external request in test");
    });
    upstream.mockResolvedValue(
      new Response("fake-audio", { headers: { "Content-Type": "audio/mpeg" } }),
    );
    server = await createServer({
      configFile: false,
      root: resolve("src/test"),
      envDir: resolve("src/test"),
      plugins: [fishTtsDevPlugin()],
      optimizeDeps: { noDiscovery: true },
      server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false },
      appType: "custom",
      logLevel: "silent",
    });
    await server.listen();
    const address = server.httpServer?.address();
    if (!address || typeof address === "string") throw new Error("Local test server did not start");
    origin = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await server?.close();
    vi.restoreAllMocks();
    if (previousKey === undefined) delete process.env["FISH_AUDIO_API_KEY"];
    else process.env["FISH_AUDIO_API_KEY"] = previousKey;
    if (previousCode === undefined) delete process.env["ADMIN_ACCESS_CODE"];
    else process.env["ADMIN_ACCESS_CODE"] = previousCode;
  });

  it("verifies the local admin code without exposing either secret", async () => {
    const url = `${origin}/api/admin-access`;
    expect((await fetch(url)).status).toBe(401);
    const response = await fetch(url, { headers: { "X-Admin-Access-Code": code } });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("authorized");
  });

  it("pins Mandarin text to the recorded reading on the free model", async () => {
    const status = await fetch(`${origin}/__local/fish-tts`);
    expect(await status.text()).toBe("configured");
    const response = await fetch(`${origin}/__local/fish-tts`, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ text: "大学生", reading: "dàxuéshēng" }),
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("fake-audio");
    expect(upstream).toHaveBeenCalledOnce();
    const init = upstream.mock.calls[0]?.[1] as RequestInit;
    expect(init.headers).toEqual({
      Authorization: "Bearer test-key",
      "Content-Type": "application/json",
      model: "s3-pro-free",
    });
    expect(JSON.parse(String(init.body))).toEqual({
      text: "<|phoneme_start|>da4<|phoneme_end|><|phoneme_start|>xue2<|phoneme_end|><|phoneme_start|>sheng1<|phoneme_end|>",
      reference_id: "9cfa30b01e1a49108846e9db850052cf",
      format: "mp3",
      language: "zh-CN",
    });
  });

  it("rejects cross-origin and non-Mandarin requests before contacting Fish", async () => {
    upstream.mockClear();
    const send = (text: string, requestOrigin: string) =>
      fetch(`${origin}/__local/fish-tts`, {
        method: "POST",
        headers: { Origin: requestOrigin, "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    expect((await send("你好", "https://untrusted.example")).status).toBe(403);
    expect((await send("Hello", origin)).status).toBe(400);
    expect((await send("你好 hello", origin)).status).toBe(400);
    expect((await send("你".repeat(301), origin)).status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });
});
