import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ShuowenSection } from "./etymology-section";
import { WiktionaryGlyphNotes } from "./glyph-notes";
import { WorkspaceProvider } from "./workspace";
import type { EtymologyEntry } from "@/lib/etymology";
import type { GlyphNotesView } from "@/lib/glyph-notes";

const entry: EtymologyEntry = {
  id: "shuowen:941",
  sourceId: "shuowen",
  headword: "舌",
  contentKind: "historical-dictionary",
  language: "lzh",
  text: "在口所以言也。",
  reviewStatus: "unreviewed-source-material",
  sourceUrl: "https://example.test/source/941",
  translation: {
    language: "en",
    text: "That within the mouth by which one speaks.",
    method: "ai-generated",
    reviewStatus: "unreviewed-ai-draft",
    uncertain: false,
    sourceTextSha256: "a".repeat(64),
  },
};

describe("Shuowen source and English disclosure", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  it("shows labeled English while preserving Chinese behind its remembered toggle", () => {
    const { unmount } = render(<ShuowenSection entries={[entry]} />);
    expect(screen.getByText(entry.translation!.text)).toHaveAttribute("lang", "en");
    // The heading carries no inline draft tag (owner 2026-11-25: it duplicated the (i));
    // the disclosure appears only inside the source details popover.
    expect(screen.queryByText(/AI draft/)).toBeNull();
    expect(screen.queryByText(/AI-generated draft/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Source details" }));
    expect(screen.getByText(/AI-generated draft/)).toBeVisible();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(screen.queryByText(entry.text)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Original Classical Chinese/ }));
    expect(screen.getByText(entry.text)).toHaveAttribute("lang", "lzh");
    expect(screen.getByText(entry.translation!.text)).toBeVisible();
    unmount();
    render(<ShuowenSection entries={[entry]} />);
    expect(screen.getByText(entry.text)).toBeVisible();
  });
  it("keeps duplicate headwords independent and flags the uncertain passage", () => {
    const second: EtymologyEntry = {
      ...entry,
      id: "shuowen:1437",
      text: "別條原文。",
      translation: {
        ...entry.translation!,
        text: "A separate source explanation.",
        uncertain: true,
      },
    };
    const { container } = render(<ShuowenSection entries={[entry, second]} />);
    expect(container.querySelector('[data-source-entry="shuowen:941"]')).toHaveTextContent(
      entry.translation!.text,
    );
    expect(container.querySelector('[data-source-entry="shuowen:1437"]')).toHaveTextContent(
      second.translation!.text,
    );
    // Only the uncertain passage carries the warning triangle.
    const marks = screen.getAllByRole("button", { name: "Uncertain translation" });
    expect(marks).toHaveLength(1);
    expect(container.querySelector('[data-source-entry="shuowen:1437"]')).toContainElement(marks[0]!);
    fireEvent.click(marks[0]!);
    fireEvent.click(screen.getByRole("button", { name: /Original Classical Chinese/ }));
    expect(screen.getByText(entry.text)).toBeVisible();
    expect(screen.getByText(second.text)).toBeVisible();
  });
  it("retains access to the original when no usable English draft is available", () => {
    const { translation: _translation, ...original } = entry;
    render(<ShuowenSection entries={[original]} />);
    expect(screen.queryByText(/AI draft/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Source details" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Original Classical Chinese/ }));
    expect(screen.getByText(entry.text)).toBeVisible();
    expect(screen.queryByText(/English drafts above/)).toBeNull();
  });
  it("discloses a different editorial headword and preserves both Chinese readings", () => {
    const reviewed: EtymologyEntry = {
      ...entry,
      id: "shuowen:2118",
      headword: "钉",
      text: "蔽人視也。",
      translation: {
        ...entry.translation!,
        text: "To obstruct another person's view.",
        editorialReview: {
          reviewId: "test-review",
          status: "partial-editorial-review",
          changes: ["translation", "source-reading"],
          sourceReading: {
            headword: "䀘",
            text: "蔽人視也。",
            textSha256: "b".repeat(64),
            classification: "verified_alternative_witness",
            note: "The supplied review identifies the eye-radical headword.",
            evidenceUrls: ["https://example.test/witness"],
          },
        },
      },
    };
    render(<ShuowenSection entries={[reviewed]} />);
    // Every review note sits in the one (i) popup, not in the visible block.
    expect(screen.queryByText(/Translated for the review headword/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Source details" }));
    expect(screen.getByText(/AI-generated draft, partly reviewed/)).toBeVisible();
    expect(screen.getByText("English partly corrected in a supplied editorial review.")).toBeVisible();
    expect(screen.getByText(/Translated for the review headword/)).toHaveTextContent("䀘");
    expect(screen.getByText(/Translated for the review headword/)).toHaveTextContent("钉");
    expect(screen.getByText(/The supplied review identifies/)).toBeVisible();
    expect(screen.queryByText(reviewed.text)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Original Classical Chinese/ }));
    expect(screen.getByText(reviewed.text)).toBeVisible();
    expect(screen.getByText("䀘 — 蔽人視也。")).toBeVisible();
  });
  it("labels a revised-but-still-uncertain passage separately from a checked one", () => {
    const revised: EtymologyEntry = {
      ...entry,
      translation: {
        ...entry.translation!,
        uncertain: true,
        editorialReview: {
          reviewId: "external-v3-test",
          status: "partial-editorial-review",
          changes: ["translation", "review-assessment"],
          caseEvidence: { decision: "revised_retained", checkedInSuppliedReview: true, reviewerNote: "Revised wording.", sourceUrls: ["https://example.test/entry"] },
        },
      },
    };
    render(<ShuowenSection entries={[revised]} />);
    fireEvent.click(screen.getByRole("button", { name: "Source details" }));
    expect(screen.getByText(/Supplied reviewer assessment/)).toHaveTextContent("English revised, uncertainty retained");
  });
  it("attributes a retained uncertainty assessment to the supplied reviewer", () => {
    const reviewed: EtymologyEntry = {
      ...entry,
      translation: {
        ...entry.translation!,
        uncertain: true,
        editorialReview: {
          reviewId: "external-v3-test",
          status: "partial-editorial-review",
          changes: ["review-assessment"],
          caseEvidence: {
            decision: "checked_retained",
            checkedInSuppliedReview: true,
            reviewerNote: "The final quoted phrase remains unresolved in the supplied commentary.",
            sourceUrls: ["https://example.test/entry"],
          },
        },
      },
    };
    render(<ShuowenSection entries={[reviewed]} />);
    fireEvent.click(screen.getByRole("button", { name: "Uncertain translation" }));
    expect(screen.getByText("The latest review checked this passage and kept the flag.")).toBeVisible();
    expect(screen.queryByText(/The final quoted phrase remains/)).toBeNull();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Source details" }));
    // An assessment-only review never claims the English was corrected.
    expect(screen.getByText("English unchanged by the supplied editorial review.")).toBeVisible();
    expect(screen.queryByText(/partly corrected/)).toBeNull();
    expect(screen.getByText(/Supplied reviewer assessment/)).toHaveTextContent(
      "checked, English unchanged, uncertainty retained",
    );
    expect(screen.getByText(/The final quoted phrase remains/)).toBeVisible();
    // No editorial reading on this entry, so the Advanced intro never points to one.
    fireEvent.click(screen.getByRole("button", { name: /Original Classical Chinese/ }));
    expect(screen.queryByText(/separate editorial reading/)).toBeNull();
  });
});

describe("Wiktionary fallback asterisk note", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  const baseEntry = {
    id: "wiktionary:zh:505a:line-1",
    sourceId: "wiktionary" as const,
    headword: "做",
    contentKind: "glyph-origin-explanation" as const,
    language: "en" as const,
    text: "Originally a vulgar variant of 作.",
    textSha256: "a".repeat(64),
    sourceLanguage: "zh" as const,
    sourcePos: "character" as const,
    etymologyNumber: null,
    reviewStatus: "unreviewed-source-material" as const,
    historicalRoleVerified: false as const,
    sourceUrl: "https://en.wiktionary.org/wiki/%E5%81%9A#Chinese",
    historyUrl: "https://en.wiktionary.org/wiki/%E5%81%9A?action=history",
    sourceRecord: { file: "test", sha256: "b".repeat(64), revision: "sha256:" + "c".repeat(64), locator: { rawLineSha256: "d".repeat(64) } },
  };
  const makeView = (entries: GlyphNotesView["entries"], glyph = "做"): GlyphNotesView => ({
    glyph,
    status: "exact-headword",
    entries,
    metadata: { source_id: "wiktionary", source_name: "Wiktionary", label: "Wiktionary", content_kind: "glyph-origin-explanation", intended_ui_section: "Etymology", version: "1.0.0", import_date: "2026-01-01", review_status: "unreviewed-source-material", license: "CC-BY-SA-4.0", license_url: "https://example.test", attribution: "Wiktionary", changes: "none", disclaimer: "none", license_notices: [] },
  });

  it("groups asterisk-started lines into lists without treating reconstructions as bullets", () => {
    const { container } = render(<WorkspaceProvider><WiktionaryGlyphNotes view={makeView([{
      ...baseEntry,
      text: 'Possible explanations:\n* First explanation.\n* Second explanation with OC *la.\nFollowing narrative.\n*la remains a reconstruction.\n* Another explanation.',
      textScope: "origin-section-with-additional-context",
      etymologyTemplates: [],
      glyphOriginEvidence: [],
    }])} /></WorkspaceProvider>);
    const lists = container.querySelectorAll('.wiktionary-text ul');
    expect(lists).toHaveLength(2);
    expect(Array.from(lists[0]!.children, item => item.textContent)).toEqual(['First explanation.', 'Second explanation with OC *la.']);
    expect(lists[1]).toHaveTextContent('Another explanation.');
    expect(container.querySelector('.wiktionary-text')).toHaveTextContent('*la remains a reconstruction.');
    expect(container.querySelector('.wiktionary-text')).toHaveTextContent('Following narrative.');
  });

  it("names the Chinese varieties cited by a fallback note instead of raw template names", () => {
    const { container } = render(<WorkspaceProvider><WiktionaryGlyphNotes view={makeView([{
      ...baseEntry,
      textScope: "chinese-etymology-without-glyph-template",
      etymologyTemplates: [{ name: "zh-l", args: {}, expansion: "作" }, { name: "ltc-l", args: {}, expansion: "作" }],
      glyphOriginEvidence: [],
    }])} /></WorkspaceProvider>);
    expect(container.querySelector(".etymology-fallback-asterisk")).toHaveTextContent("*");
    const note = container.querySelector(".etymology-fallback-note");
    expect(note).toHaveTextContent("* Forms cited: Chinese (zh), Middle Chinese (ltc)");
    expect(note?.textContent).not.toMatch(/zh-l|ltc-l|template|Fallback/i);
    // The heading hint keeps only the single source link; the scope stays in the footnote.
    fireEvent.click(screen.getByRole("button", { name: "About Wiktionary glyph origin" }));
    const hint = document.querySelector(".source-info-popover");
    expect(hint?.querySelectorAll("a")).toHaveLength(1);
    expect(hint?.textContent).toBe("Wiktionary entry for 做");
    expect(hint?.textContent).not.toMatch(/Forms cited/i);
  });

  it("keeps one link to the character's Wiktionary entry, with no per-record list", () => {
    render(<WorkspaceProvider><WiktionaryGlyphNotes view={makeView([
      { ...baseEntry, textScope: "origin-section-with-additional-context", etymologyTemplates: [], glyphOriginEvidence: [] },
      { ...baseEntry, id: "wiktionary:zh:505a:line-2", text: "A second recorded note.", textScope: "origin-section-with-additional-context", etymologyTemplates: [], glyphOriginEvidence: [] },
    ])} /></WorkspaceProvider>);
    fireEvent.click(screen.getByRole("button", { name: "About Wiktionary glyph origin" }));
    const hint = document.querySelector(".source-info-popover");
    expect(hint).not.toBeNull();
    const links = hint?.querySelectorAll("a") ?? [];
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute("href")).toBe("https://en.wiktionary.org/wiki/%E5%81%9A#Chinese");
    expect(hint?.textContent).toBe("Wiktionary entry for 做");
    expect(hint?.textContent).not.toMatch(/Source record|Page history/i);
  });

  it("shows soft-redirect asterisk footnote and omits asterisk on standard templated glyph origins", () => {
    const { container, rerender } = render(<WorkspaceProvider><WiktionaryGlyphNotes view={makeView([{
      ...baseEntry,
      headword: "丢",
      sourcePos: "soft-redirect",
      text: "Wiktionary (zh) soft-redirect: see 丟.",
      textScope: "chinese-soft-redirect-to-etymology",
      etymologyTemplates: [],
      glyphOriginEvidence: [],
      redirectTargets: ["丟"],
    }], "丢")} /></WorkspaceProvider>);
    expect(container.querySelector(".etymology-fallback-asterisk")).toHaveTextContent("*");
    expect(container.querySelector(".etymology-fallback-note")).toHaveTextContent("* Forms cited: Chinese (zh)");

    rerender(<WorkspaceProvider><WiktionaryGlyphNotes view={makeView([{
      ...baseEntry,
      headword: "炖",
      text: "For pronunciation and definitions of 炖 – see 燉 (“to stew”).",
      textScope: "chinese-etymology-without-glyph-template",
      etymologyTemplates: [{ name: "zh-see", args: { "1": "燉" }, expansion: "For pronunciation and definitions of 炖 – see 燉." }],
      glyphOriginEvidence: [],
    }], "炖")} /></WorkspaceProvider>);
    expect(container.querySelector(".etymology-fallback-note")).toHaveTextContent("* Forms cited: Chinese (zh)");

    rerender(<WorkspaceProvider><WiktionaryGlyphNotes view={makeView([{
      ...baseEntry,
      textScope: "glyph-origin-only",
      etymologyTemplates: [{ name: "Han compound", args: {}, expansion: "A + B" }],
      glyphOriginEvidence: [{ name: "Han compound", args: {}, expansion: "A + B" }],
    }])} /></WorkspaceProvider>);
    expect(container.querySelector(".etymology-fallback-asterisk")).toBeNull();
    expect(container.querySelector(".etymology-fallback-note")).toBeNull();
  });
});
