import { describe, expect, it } from "vitest";
import {
  MAX_USAGE_LABEL_PILL_LENGTH,
  meaningSegments,
  showUsageLabelPill,
} from "./meaning-presentation";

describe("universal meaning presentation", () => {
  it.each([
    "particle",
    "possessive particle",
    "structural particle",
    "dialectal sentence particle",
    "noun suffix",
    "bound form",
    "pronoun",
    "figurative",
    "chemistry",
  ])("pills the category %s", (label) => {
    expect(showUsageLabelPill(label)).toBe(true);
  });

  it.each([
    "after a verb",
    "joining two nouns",
    "particle used for emphasis",
    "interjection expressing surprise",
    "structural particle marking an adverbial",
    "Han Dian historical entry",
    "of medicine",
    "a computer",
    "x".repeat(40),
  ])("keeps the explanation/context %s out of pills", (label) => {
    expect(showUsageLabelPill(label)).toBe(false);
  });

  it("uses length only to exclude long labels, never to qualify arbitrary short text", () => {
    expect(MAX_USAGE_LABEL_PILL_LENGTH).toBe(40);
    expect(showUsageLabelPill("dialectal sentence final discourse particle")).toBe(false);
    expect(showUsageLabelPill("short")).toBe(false);
  });

  it("recognizes labels after the translation and across several senses", () => {
    const text = "of; ~'s (possessive particle); (bound form) this; (after a verb) try";
    expect(
      meaningSegments(text)
        .filter((part) => part.style === "pill")
        .map((part) => part.text),
    ).toEqual(["(possessive particle)", "(bound form)"]);
    expect(meaningSegments(text).find((part) => part.text === "(after a verb)")?.style).toBe(
      "prose",
    );
  });

  it("italicizes unparenthesized grammatical explanations without styling adjacent lexical senses", () => {
    const parts = meaningSegments("ground; structural particle marking an adverbial; earth");
    expect(parts.filter((part) => part.style === "prose").map((part) => part.text.trim())).toEqual([
      "structural particle marking an adverbial",
    ]);
    expect(
      meaningSegments("particle physics; a particle of dust").every(
        (part) => part.style === "text",
      ),
    ).toBe(true);
  });

  it("keeps nested explanation scope and both parenthesis types, at any depth", () => {
    const text = "word （explanation (including (particle))）; （possessive particle）";
    const parts = meaningSegments(text);
    expect(parts.filter((part) => part.style === "pill").map((part) => part.text)).toEqual([
      "（possessive particle）",
    ]);
    expect(parts.find((part) => part.style === "prose")?.text).toBe(
      "（explanation (including (particle))）",
    );
    expect(parts.map((part) => part.text).join("")).toBe(text);
    for (const part of parts) expect(text.slice(part.start, part.end)).toBe(part.text);
  });

  it.each(["word (particle", "word particle)", "word (particle）", "word （particle)"])(
    "fails closed on malformed parentheses: %s",
    (text) => {
      expect(meaningSegments(text)).toEqual([
        {
          text,
          start: 0,
          end: text.length,
          style: "text",
          reason: "unbalanced parentheses",
          parenthesized: false,
        },
      ]);
    },
  );

  it("does not turn sentence translation words into labels or grammar notes", () => {
    const parts = meaningSegments(
      "The structural particle marking an adverbial is explained (particle).",
      true,
    );
    expect(parts.some((part) => part.style === "pill")).toBe(false);
    expect(parts[0]?.style).toBe("text");
  });
});
