import { afterEach, describe, expect, it, vi } from "vitest";
import { adminAccessCode, lockAdmin, unlockAdmin } from "./admin-access";

const code = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcd";

describe("tab-scoped admin access", () => {
  afterEach(() => {
    lockAdmin();
    vi.unstubAllGlobals();
  });

  it("stores only a successfully verified access code and can lock it again", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 401 }))
      .mockResolvedValueOnce(new Response("authorized", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await unlockAdmin(code)).toContain("incorrect");
    expect(adminAccessCode()).toBeNull();
    expect(await unlockAdmin(code)).toBeNull();
    expect(adminAccessCode()).toBe(code);
    lockAdmin();
    expect(adminAccessCode()).toBeNull();
  });

  it("submits a configured code without the obsolete minimum restriction", async () => {
    const fixture = "demo-code-42";
    const fetchMock = vi.fn().mockResolvedValue(new Response("authorized"));
    vi.stubGlobal("fetch", fetchMock);
    expect(await unlockAdmin(fixture)).toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(adminAccessCode()).toBe(fixture);
  });
});
