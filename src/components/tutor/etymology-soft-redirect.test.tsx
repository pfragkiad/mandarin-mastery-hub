import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import type { EtymologyView } from "@/lib/etymology";
import type { GlyphNotesView } from "@/lib/glyph-notes";

// Soft-redirect forwarding: 丢's only content is a Wiktionary soft redirect to 丟, so 丟's own
// notes appear in place with the asterisk note. Two targets keep the plain redirect line.
vi.mock("@tanstack/react-router", async original => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({ children }: { children: ReactNode }) => <a href="#record">{children}</a>,
}));
const resolved = vi.hoisted(() => ({ views: new Map<string, unknown>() }));
vi.mock("@/lib/etymology", async original => ({
  ...(await original<typeof import("@/lib/etymology")>()),
  resolveDisplayEtymology: async (request: { glyph: string }) => resolved.views.get(request.glyph) ?? null,
}));
import { EtymologyPanel } from "./etymology-section";
import { WorkspaceProvider } from "./workspace";

const metadata = { source_id: "wiktionary", source_name: "Wiktionary", label: "Wiktionary", content_kind: "glyph-origin-explanation", intended_ui_section: "Etymology", version: "1.0.0", import_date: "2026-01-01", license: "CC-BY-SA-4.0", license_url: "https://example.test", attribution: "Wiktionary", changes: "none", disclaimer: "none", license_notices: [] } as unknown as GlyphNotesView["metadata"];
const wikiEntry = (headword: string, extra: Record<string, unknown>) => ({
  id: `wiktionary:${headword}`, sourceId: "wiktionary", headword, contentKind: "glyph-origin-explanation", language: "en",
  textSha256: "a".repeat(64), sourceLanguage: "zh", etymologyNumber: null, reviewStatus: "unreviewed-source-material",
  historicalRoleVerified: false, sourceUrl: `https://en.wiktionary.org/wiki/${headword}#Chinese`, historyUrl: `https://en.wiktionary.org/wiki/${headword}?action=history`,
  sourceRecord: { file: "test", sha256: "b".repeat(64), revision: "r", locator: { rawLineSha256: "d".repeat(64) } },
  etymologyTemplates: [], glyphOriginEvidence: [], ...extra,
}) as unknown as GlyphNotesView["entries"][number];
const view = (glyph: string, entries: GlyphNotesView["entries"]): EtymologyView => ({
  glyph, status: "no-exact-headword", entries: [], coverage: "none", standalone: null, related: [],
  metadata: { source_name: "Wiktionary", import_date: "2026-01-01", version: "1.0.0", disclaimer: "none", license_notices: [] },
  wiktionary: { glyph, status: "exact-headword", entries, metadata },
}) as unknown as EtymologyView;
const redirect = (glyph: string, targets: string[]) => view(glyph, [wikiEntry(glyph, { sourcePos: "soft-redirect", textScope: "chinese-soft-redirect-to-etymology", text: `Wiktionary (zh) soft-redirect: see ${targets.join(" or ")}.`, redirectTargets: targets })]);
const origin = (glyph: string, text: string) => view(glyph, [wikiEntry(glyph, { sourcePos: "character", textScope: "glyph-origin-only", text, glyphOriginEvidence: [{ name: "Han compound", args: {}, expansion: text }] })]);

describe("Wiktionary soft-redirect forwarding", () => {
  afterEach(() => { cleanup(); resolved.views.clear(); });

  it("shows the single target form's notes in place with the soft-redirect asterisk note", async () => {
    resolved.views.set("丟", origin("丟", "Ideogrammic compound: one and gone."));
    const { container } = render(<WorkspaceProvider><div className="etymology-section"><EtymologyPanel view={redirect("丢", ["丟"])}/></div></WorkspaceProvider>);
    expect(await screen.findByText(/Ideogrammic compound: one and gone\./)).toBeVisible();
    expect(container.querySelector(".etymology-inherited-note")).toHaveTextContent("No entry for 丢 in Howell or Shuowen Jiezi. These notes are for 丟*:");
    const note = container.querySelector(".etymology-fallback-note");
    expect(note).toHaveTextContent("* Wiktionary soft redirect: its Chinese (zh) entry for 丢 points to 丟.");
    expect(note?.querySelector("a")).toHaveAttribute("href", "https://en.wiktionary.org/wiki/丢#Chinese");
    expect(container.textContent).not.toContain("soft-redirect: see");
  });

  it("keeps the plain redirect line when two forms are named or the target has no notes", async () => {
    resolved.views.set("突", origin("突", "A dog rushing out of a cave."));
    const { container, rerender } = render(<WorkspaceProvider><div className="etymology-section"><EtymologyPanel view={redirect("㐬", ["突", "育"])}/></div></WorkspaceProvider>);
    expect(container.textContent).toContain("soft-redirect: see");
    expect(container.querySelector(".etymology-inherited")).toBeNull();
    rerender(<WorkspaceProvider><div className="etymology-section"><EtymologyPanel view={redirect("丢", ["丟"])}/></div></WorkspaceProvider>);
    expect(await screen.findByText(/soft-redirect: see/)).toBeVisible();
    expect(container.querySelector(".etymology-inherited")).toBeNull();
  });
});
