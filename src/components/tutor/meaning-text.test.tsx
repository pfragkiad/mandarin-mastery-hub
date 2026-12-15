import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeaningText } from "./meaning-text";

describe("shared meaning renderer", () => {
  it("pills an embedded possessive category without a source-reviewed-label gate", () => {
    const html = renderToStaticMarkup(<MeaningText text="of; ~'s (possessive particle)" />);
    expect(html).toContain("translation-qualifier");
    expect(html).toContain(">possessive particle</span>");
    expect(html).not.toContain("<em");
  });

  it("keeps an unparenthesized explanation italic and its lexical neighbours upright", () => {
    const html = renderToStaticMarkup(
      <MeaningText text="ground; structural particle marking an adverbial; earth" />,
    );
    expect(html).toContain("ground;");
    expect(html).toContain(
      '<em class="italic"> structural particle marking an adverbial</em>; earth',
    );
    expect(html).not.toContain("translation-qualifier");
  });

  it("preserves prose parentheses and provides an explicit pill opt-out", () => {
    expect(renderToStaticMarkup(<MeaningText text="try (after a verb)" />)).toContain(
      '<em class="italic">(after a verb)</em>',
    );
    expect(renderToStaticMarkup(<MeaningText text="(particle)" qualifierPills={false} />)).toBe(
      '<em class="italic">(particle)</em>',
    );
  });
});

// Handover rule: reading forms, meaning forms and List rows share one label/prose look.
describe("label and prose styling in reading forms, meaning forms and List rows", () => {
  const note = '<span class="meaning-parenthetical">';

  it("keeps a recognised label a pill and its translation unchanged", () => {
    const html = renderToStaticMarkup(<MeaningText text="of; ~'s (possessive particle)" notes />);
    expect(html).toContain("of; ~&#x27;s ");
    expect(html).toContain(">possessive particle</span>");
    expect(html).not.toContain("meaning-parenthetical");
  });

  it("shows a bracketed explanation as one grey upright note, never a partial pill", () => {
    const html = renderToStaticMarkup(<MeaningText text="(particle used for emphasis) indeed" notes />);
    expect(html).toBe(`${note}particle used for emphasis</span> indeed`);
  });

  it("gives an unbracketed grammatical explanation the same note style", () => {
    const html = renderToStaticMarkup(
      <MeaningText text="ground; structural particle marking an adverbial" notes />,
    );
    expect(html).toBe(`ground;${note} structural particle marking an adverbial</span>`);
  });

  it("leaves lexical uses of a label word as plain translation", () => {
    const html = renderToStaticMarkup(<MeaningText text="(particle) particle physics" notes />);
    expect(html.match(/translation-qualifier/g)).toHaveLength(1);
    expect(html).toContain("</span> particle physics");
  });

  it("uses the identical styling whether a List row is closed or expanded", () => {
    const text = "try (after a verb); radius (anatomy)";
    expect(renderToStaticMarkup(<MeaningText text={text} notes />)).toBe(
      renderToStaticMarkup(<MeaningText text={text} stackExamples />),
    );
  });

  it("keeps a sentence translation exactly as recorded", () => {
    expect(renderToStaticMarkup(<MeaningText text="He left (at last)." sentence notes />)).toBe(
      "He left <em class=\"italic\">(at last)</em>.",
    );
  });
});
