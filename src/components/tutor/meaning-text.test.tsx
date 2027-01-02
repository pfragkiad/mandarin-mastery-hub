import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MeaningText, MeaningHanziHidden, maskMeaningHanzi, withoutRepeatedMeaningReading } from "./meaning-text";

// Isolate playback hooks while checking the exact written-form/reading binding.
vi.mock("./meaning-reading", () => ({ MeaningReading: ({ reading, glyph, bare = false, stacked = false }: { reading: string; glyph: string; bare?: boolean; stacked?: boolean }) => <span aria-label={`Listen to ${glyph} ${reading}`} className={stacked ? 'example-pinyin-row' : undefined}>{bare ? reading : `(${reading})`}</span> }));

describe('hidden-answer translations', () => {
  it('masks Hanzi runs while retaining English, pinyin and punctuation', () => {
    expect(maskMeaningHanzi('how much (多少钱、多少人); duōshao; 𠮷\uFE00')).toBe('how much (…、…); duōshao; …');
  });
  it('masks both notes and nested translation examples in Recall scope without changing Trace', () => {
    const text = 'as in 椅子 (yǐ zi) "chair"';
    const recall = renderToStaticMarkup(<MeaningHanziHidden.Provider value><MeaningText text={text} stackExamples/></MeaningHanziHidden.Provider>);
    expect(recall).not.toContain('椅子');
    expect(recall).toContain('chair');
    expect(recall).toContain('yǐ zi');
    expect(renderToStaticMarkup(<MeaningText text={text}/>)).toContain('椅子');
  });
  it('masks Drawing prompts without a surrounding record card', () => {
    expect(renderToStaticMarkup(<MeaningText text="variant of 九; nine" hideHanzi/>)).not.toContain('九');
  });
});

describe('hint translation duplicate pronunciation', () => {
  it('omits the repeated 长 reading already shown above the translation', () => {
    expect(withoutRepeatedMeaningReading('grow; develop; leader (zhǎng)', 'zhǎng')).toBe('grow; develop; leader');
  });
  it('matches numbered and tone-marked pronunciation tokens', () => {
    expect(withoutRepeatedMeaningReading('grow; develop; leader [zhang3]', 'zhǎng')).toBe('grow; develop; leader');
  });
  it('retains different readings and ordinary explanations', () => {
    expect(withoutRepeatedMeaningReading('long (cháng); grow (after a verb)', 'zhǎng')).toBe('long (cháng); grow (after a verb)');
  });
  it('retains pronunciation belonging to an explicitly named character', () => {
    expect(withoutRepeatedMeaningReading('as in 长 (zhǎng)', 'zhǎng')).toBe('as in 长 (zhǎng)');
  });
});

describe("shared meaning renderer", () => {
  it('routes a numbered reading within a meaning note through the shared inline pronunciation', () => {
    const html = renderToStaticMarkup(<MeaningText text="Chongqing municipality (short name 渝[Yu2])"/>);
    expect(html).toContain('aria-label="Listen to 渝 yú"');
    expect(html).not.toContain('[Yu2]');
    expect(html).toContain('short name 渝');
  });
  it('uses shared pills for explicit idiom literal and figurative prefixes, including sentence cards', () => {
    const text = "lit. to have a target in mind when shooting one's arrows; fig. to have a clear objective";
    for (const sentence of [false, true]) {
      const html = renderToStaticMarkup(<MeaningText text={text} sentence={sentence}/>);
      expect(html.match(/translation-qualifier/g)).toHaveLength(2);
      expect(html).toContain('>lit.</span> to have a target in mind when shooting one&#x27;s arrows; ');
      expect(html).toContain('>fig.</span> to have a clear objective');
    }
  });

  it('does not label literal or figurative words inside ordinary prose', () => {
    expect(renderToStaticMarkup(<MeaningText text="a fig. tree; literally a target" sentence/>)).not.toContain('translation-qualifier');
  });

  it('pills bracketed idiom labels from the screenshot just like plain prefixes', () => {
    const text = '(lit.) a warning taken from the overturned cart ahead; (fig.) lesson learned from past mistakes or failures';
    for (const sentence of [false, true]) {
      const html = renderToStaticMarkup(<MeaningText text={text} sentence={sentence}/>);
      expect(html.match(/translation-qualifier/g)).toHaveLength(2);
      expect(html).toContain('>lit.</span> a warning taken from the overturned cart ahead; ');
      expect(html).toContain('>fig.</span> lesson learned from past mistakes or failures');
    }
    expect(renderToStaticMarkup(<MeaningText text="(of an official) to travel with little luggage" sentence/>)).not.toContain('translation-qualifier');
  });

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

  it.each([{}, { notes: true }, { stackExamples: true }])('keeps optional word letters upright and bracketed (%j)', props => {
    expect(renderToStaticMarkup(<MeaningText text="west(ern); westward; occident" {...props}/>)).toBe('west(ern); westward; occident');
    expect(renderToStaticMarkup(<MeaningText text="colo(u)r" {...props}/>)).toBe('colo(u)r');
  });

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


describe("structured references inside meanings", () => {
  it("recognises the chair reference before pinyin parentheses are split into prose", () => {
    const text = 'noun suffix, as in 椅子 (yǐ zi) "chair"';
    const html = renderToStaticMarkup(<MeaningText text={text} stackExamples/>);
    expect(html).toContain('dictionary-example-hanzi">椅子</span>');
    expect(html).toContain('aria-label="Listen to 椅子 yǐ zi"');
    expect(html).toContain('dictionary-example-translation">chair</span>');
    expect(html).toContain('noun suffix, as in');
    expect(html).not.toContain('&quot;chair&quot;');
  });

  it("puts bare pinyin below the Hanzi in a structured small card", () => {
    const html = renderToStaticMarkup(<MeaningText text='noun suffix, as in 椅子 (yǐ zi) "chair"' stackExamples/>);
    expect(html).toContain('class="example-pinyin-row"');
    expect(html).toContain('>yǐ zi</span>');
    expect(html).not.toContain('(yǐ zi)');
    expect(html.indexOf('dictionary-example-hanzi">椅子</span>')).toBeLessThan(html.indexOf('>yǐ zi</span>'));
  });

  it("keeps category styling and translation-internal context in structured examples", () => {
    const html = renderToStaticMarkup(<MeaningText text='(bound form) as in 椅子 (yǐ zi) "chair (a seat)"' stackExamples/>);
    expect(html).toContain('translation-qualifier');
    expect(html).toContain('>bound form</span>');
    expect(html).toContain('dictionary-example-translation">chair (a seat)</span>');
  });

  it("does not turn an unrecorded or invalid reading into a structured audio entry", () => {
    const html = renderToStaticMarkup(<MeaningText text='as in 椅子 (chair) "chair"' stackExamples/>);
    expect(html).not.toContain('dictionary-example-heading');
    expect(html).not.toContain('Listen to');
  });
});

describe('unattested meaning notes', () => {
  it('shows the note without its prefix or generic tail, keeping specific detail', async () => {
    const { unattestedMeaningNote } = await import('./meaning-text');
    expect(unattestedMeaningNote('Note: meaning unattested in historical dictionaries (only pronunciation recorded)')).toBe('Meaning unattested in historical dictionaries');
    expect(unattestedMeaningNote('Note: meaning unattested in classical dictionaries (suspected variant of 稾)')).toBe('Meaning unattested in classical dictionaries (suspected variant of 稾)');
    expect(unattestedMeaningNote('sound of gnawing or biting bones')).toBeNull();
  });
});


describe('regional translation label aliases', () => {
  it.each(['Taiwanese-Mandarin', 'Taiwanese Mandarin', 'Taiwan Mandarin', 'Taiwan-Mandarin', 'Guoyu/Taiwan reading', 'Taiwan reading', 'Taiwan'])('uses the Taiwan pill for the complete label %s', label => {
    for (const props of [{}, { notes: true }, { stackExamples: true }]) {
      const html = renderToStaticMarkup(<MeaningText text={`(${label}) Used in personal names`} {...props}/>);
      expect(html).toContain('translation-region');
      expect(html).toContain('>Taiwan</span> Used in personal names');
      expect(html).not.toContain('<em');
    }
  });
  it.each(['Cant.', 'Cant', 'Cantonese', 'cant.'])('uses the red Cantonese pill for %s', label => {
    const html = renderToStaticMarkup(<MeaningText text={`(${label}) to stare angrily`}/>);
    expect(html).toContain('translation-cantonese');
    expect(html).toContain('>Cantonese</span> to stare angrily');
  });
  it.each(['Taiwanese-Hokkien', 'Taiwan: column', 'Taiwan MOE historical reading', 'from Taiwanese, Tai-lo pr. [ô]', 'Cantonese, Hakka'])('does not collapse distinct languages or scoped explanations: %s', label => {
    const html = renderToStaticMarkup(<MeaningText text={`(${label}) recorded meaning`}/>);
    expect(html).not.toContain('translation-region');
    expect(html).not.toContain('translation-cantonese');
    expect(html).toContain(label);
  });
  it('retains pronunciation and sentence context rather than replacing them with a regional label', () => {
    const html = renderToStaticMarkup(<MeaningText text="a move (Taiwan pr. [huo4])"/>);
    expect(html).toContain('huò');
    expect(renderToStaticMarkup(<MeaningText text="He speaks (Taiwanese-Mandarin)." sentence/>)).not.toContain('translation-region');
  });
});
