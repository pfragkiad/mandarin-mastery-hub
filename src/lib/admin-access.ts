import { useEffect, useSyncExternalStore } from "react";

const storageKey = "tutor-admin-access-code";
// Only a successful server check grants UI access; stored text alone never does.
let verified = false;
let revision = 0;
const listeners = new Set<() => void>();
function publishAccess(value: boolean) {
  verified = value;
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function adminAccessVerified(): boolean { return verified; }
export function webSearchLinksEnabled(requested: boolean | undefined, admin: boolean): boolean {
  return admin && requested === true;
}
/** Recheck this tab's saved code after hydration, failing closed during validation. */
export async function restoreAdminAccess(): Promise<void> {
  const code = adminAccessCode();
  if (!code || verified) return;
  const current = ++revision;
  try {
    const response = await fetch("/api/admin-access", { cache: "no-store", headers: { "X-Admin-Access-Code": code } });
    const allowed = response.ok && (await response.text()) === "authorized";
    if (current === revision) publishAccess(allowed);
  } catch { if (current === revision) publishAccess(false); }
}
export function useAdminAccess(): boolean {
  const access = useSyncExternalStore(subscribe, adminAccessVerified, () => false);
  useEffect(() => { void restoreAdminAccess(); }, []);
  return access;
}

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
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(code))
    return "Enter the admin access code configured for this site.";
  const current = ++revision;
  try {
    const response = await fetch("/api/admin-access", {
      cache: "no-store",
      headers: { "X-Admin-Access-Code": code },
    });
    if (response.status === 401) return "That admin access code is incorrect.";
    if (!response.ok || (await response.text()) !== "authorized")
      return "Admin access is not configured or is unavailable.";
    if (current !== revision) return "Admin access is locked.";
    window.sessionStorage.setItem(storageKey, code);
    publishAccess(true);
    return null;
  } catch {
    return "Admin access could not be unlocked. Check your connection and browser storage.";
  }
}

export function lockAdmin() {
  revision++;
  publishAccess(false);
  window.sessionStorage.removeItem(storageKey);
}
