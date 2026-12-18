import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleAdminAccess } from "./admin-access-server";
import { handleFishTts } from "./fish-tts-server";

const code = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcd";
const env = { ADMIN_ACCESS_CODE: code, FISH_AUDIO_API_KEY: "test-key" };
const origin = "https://app.example";
const adminHeaders = { "X-Admin-Access-Code": code };

describe("hosted protected Fish audio", () => {
  // Blank the real secrets: handlers fall back to process.env, so a configured machine would
  // otherwise pass the "unconfigured" case through to the real Fish service.
  beforeEach(() => {
    vi.stubEnv("ADMIN_ACCESS_CODE", "");
    vi.stubEnv("FISH_AUDIO_API_KEY", "");
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("authenticates admin access independently of Fish configuration", async () => {
    const request = new Request(`${origin}/api/admin-access`, { headers: adminHeaders });
    expect(await (await handleAdminAccess(request, { ADMIN_ACCESS_CODE: code })).text()).toBe(
      "authorized",
    );
    expect((await handleAdminAccess(new Request(`${origin}/api/admin-access`), env)).status).toBe(
      401,
    );
    expect((await handleAdminAccess(request, { ADMIN_ACCESS_CODE: "" })).status).toBe(503);
  });

  it("accepts an exact configured code without obsolete minimum or entropy restrictions", async () => {
    const fixture = "demo-code-42";
    const request = new Request(`${origin}/api/admin-access`, {
      headers: { "X-Admin-Access-Code": fixture },
    });
    expect((await handleAdminAccess(request, { ADMIN_ACCESS_CODE: fixture })).status).toBe(200);
    expect((await handleAdminAccess(request, { ADMIN_ACCESS_CODE: "other-code" })).status).toBe(401);
  });

  it("fails closed for missing, invalid, and cross-origin access", async () => {
    const upstream = vi.spyOn(globalThis, "fetch");
    const url = `${origin}/api/fish-tts`;
    const send = (headers: Record<string, string>, text = "你好") =>
      new Request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ text }),
      });
    expect((await handleFishTts(send({ Origin: origin }), env)).status).toBe(401);
    expect(
      (await handleFishTts(send({ Origin: origin, "X-Admin-Access-Code": "wrong" }), env)).status,
    ).toBe(401);
    expect(
      (await handleFishTts(send({ Origin: "https://elsewhere.example", ...adminHeaders }), env))
        .status,
    ).toBe(403);
    expect((await handleFishTts(send(adminHeaders), env)).status).toBe(403);
    expect(
      (await handleFishTts(send({ Origin: origin, ...adminHeaders }, "hello"), env)).status,
    ).toBe(400);
    expect(
      (await handleFishTts(send({ Origin: origin, ...adminHeaders }), { ADMIN_ACCESS_CODE: code }))
        .status,
    ).toBe(503);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("sends only Mandarin text and the server key to Fish's free model", async () => {
    const upstream = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("fake-audio"));
    const request = new Request(`${origin}/api/fish-tts`, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json", ...adminHeaders },
      body: JSON.stringify({ text: "你好" }),
    });
    const response = await handleFishTts(request, env);
    expect(await response.text()).toBe("fake-audio");
    expect(upstream).toHaveBeenCalledOnce();
    const init = upstream.mock.calls[0]?.[1];
    expect(init?.headers).toEqual({
      Authorization: "Bearer test-key",
      "Content-Type": "application/json",
      model: "s3-pro-free",
    });
    expect(JSON.parse(String(init?.body))).toEqual({
      text: "你好",
      reference_id: "9cfa30b01e1a49108846e9db850052cf",
      format: "mp3",
      language: "zh-CN",
    });
  });
});
