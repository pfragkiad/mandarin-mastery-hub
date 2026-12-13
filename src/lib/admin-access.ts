const storageKey = "tutor-admin-access-code";

/** Admin access is stored only for this browser tab, never alongside saved preferences. */
export function adminAccessCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(storageKey);
  } catch {
    console.warn("Admin access code storage is unavailable in this browser.");
    return null;
  }
}

export async function unlockAdmin(code: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(code))
    return "Use the 32–128 character admin access code configured for this site.";
  try {
    const response = await fetch("/api/admin-access", {
      cache: "no-store",
      headers: { "X-Admin-Access-Code": code },
    });
    if (response.status === 401) return "That admin access code is incorrect.";
    if (!response.ok || (await response.text()) !== "authorized")
      return "Admin access is not configured or is unavailable.";
    window.sessionStorage.setItem(storageKey, code);
    return null;
  } catch {
    return "Admin access could not be unlocked. Check your connection and browser storage.";
  }
}

export function lockAdmin() {
  window.sessionStorage.removeItem(storageKey);
}
