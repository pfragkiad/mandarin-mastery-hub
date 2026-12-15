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
