import { afterEach, describe, expect, it, vi } from "vitest";
import { adminAccessCode, adminAccessVerified, restoreAdminAccess, webSearchLinksEnabled, lockAdmin, unlockAdmin } from "./admin-access";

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


describe("admin-only Web search", () => {
  afterEach(() => { lockAdmin(); vi.unstubAllGlobals(); });
  it("keeps non-admin Web search off even with a previously enabled preference", () => {
    expect(webSearchLinksEnabled(true, false)).toBe(false);
  });
  it("requires explicit opt-in for verified admins", () => {
    expect(webSearchLinksEnabled(undefined, true)).toBe(false);
    expect(webSearchLinksEnabled(false, true)).toBe(false);
    expect(webSearchLinksEnabled(true, true)).toBe(true);
  });
  it("does not trust a stored code and verifies restored access with the server", async () => {
    sessionStorage.setItem("tutor-admin-access-code", "test-code");
    expect(adminAccessVerified()).toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 401 })));
    await restoreAdminAccess();
    expect(adminAccessVerified()).toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("authorized")));
    await restoreAdminAccess();
    expect(adminAccessVerified()).toBe(true);
    lockAdmin();
    expect(adminAccessVerified()).toBe(false);
  });
});
