/** Shared display policy for every recorded meaning, independent of catalogue IDs,
 * reading review status and label position. Unknown bracket content stays prose.
 * This module has no data imports so the offline audit uses the exact browser rule. */
export const MAX_USAGE_LABEL_PILL_LENGTH = 40;

// A compositional grammatical category may have several modifiers. An explanatory
// clause ("marking an adverbial", "used for emphasis") never matches this grammar.
const GRAMMAR =
  /^(?:(?:bound|free) form|(?:(?:possessive|structural|modal|aspect|aspectual|sentence|sentence-final|final|initial|exclamatory|discourse|dialectal|interrogative|question|emphatic|adverbial|nominal|verbal|negative|noun|verb|directional|resultative|potential|degree) )*(?:particle|complement|prefix|suffix|intensifier|classifier|interjection|pronoun|noun|verb|adjective|adverb|conjunction|preposition|determiner|specifier|auxiliary|numeral)|negative prefix for verbs|onomatopoeia|abbreviation|loanword|idiom|plural|attributive|imperative|superlative|reduplicated|(?:adj|adv|interj|n|v|onom)\.)$/i;
const REGISTER =
  /^(?:archaic|arch\.|classical|Classical Chinese|colloquial|coll\.|formal|informal|literary|historical|figurative|fig\.|literal|lit\.|metonym|slang|(?:Internet|fandom) slang|polite|courteous|honorific|humble|respectful|derogatory|derog\.|disparaging|vulgar|jocular|euphemism|neologism|spoken|written)$/i;
/** Exact language-label aliases only: a Taiwan dictionary citation or Hokkien label
 * is not Taiwan Mandarin. Keep source text/offsets intact; normalize only pill display. */
export function regionalMeaningLabel(label: string): "Taiwan" | "Cantonese" | null {
  const text = label.trim();
  if (/^(?:Taiwan(?: reading)?|Taiwanese[- ]Mandarin|Taiwan[- ]Mandarin|Guoyu\/Taiwan reading)$/i.test(text)) return "Taiwan";
  if (/^(?:Cant\.?|Cantonese)$/i.test(text)) return "Cantonese";
  return null;
}

const REGION =
  /^(?:Taiwan(?: reading)?|mainland reading|Cantonese|Cant\.|dialect(?:al)?|(?:Sichuan|Wu|Shanghai|Northeastern|northern) dialect)$/i;
// Subject vocabulary describes categories, never record-specific exceptions. References
// to an object ("a computer", "of medicine"), examples and citations do not match.
const SUBJECT =
  /^(?:anatomy|human anatomy|archaeology|astronomy|athletics|automotive|aviation|banking|baseball|biology|botany|Buddhism|Budd\.|Buddhist|business|calligraphy|card games|chemistry|chem\.|Chinese chess|Chinese opera|cinematography|communications|computing|construction|cooking|cuisine|economics|electricity|epidemiology|ethics|fashion|finance|filmmaking|gaming|genetics|geography|geology|geometry|golf|history|hydrology|Internet|law|legal|linguistics|literature|logic|machining|marketing|math\.|mathematics|mechanics|medicine|medical|metalwork|meteorology|military|mining|music|nuclear energy|painting|pastry|pharm\.|photography|physics|physiology|poetry|printing|psychology|religion|science|semantics|set theory|sewing|software|sports|statistics|surveying|Taoism|taxonomy|TCM|technology|textiles|tourism|transportation|woodwork|zoology)$/i;

export type MeaningStyle = "text" | "pill" | "prose";
export type MeaningSegment = {
  text: string;
  start: number;
  end: number;
  style: MeaningStyle;
  reason: string;
  parenthesized: boolean;
};

export function usageLabelCategory(label: string): string | null {
  const text = label.trim();
  if (!text || Array.from(text).length > MAX_USAGE_LABEL_PILL_LENGTH) return null;
  if (GRAMMAR.test(text)) return "grammatical category";
  if (REGISTER.test(text)) return "register or usage category";
  if (regionalMeaningLabel(text) || REGION.test(text)) return "regional or language category";
  if (SUBJECT.test(text)) return "subject category";
  return null;
}

export const showUsageLabelPill = (label: string): boolean => usageLabelCategory(label) !== null;

/** Recognize metalinguistic descriptions only at the start of a gloss. Ordinary
 * lexical nouns ("particle physics", "a particle of dust") stay upright. */
export function isMeaningDescription(text: string): boolean {
  return /^(?:component form of\b|(?:(?:structural|modal|aspectual|sentence-final|final|initial|exclamatory|discourse|dialectal|interrogative|question|emphatic|adverbial|nominal|verbal|negative|noun|verb|directional|resultative|potential|degree|sentence)\s+)*(?:particle|prefix|suffix|complement|marker|interjection)\s+(?:marking|indicating|expressing|showing|introducing|calling|equivalent|used|of|for|that|which)\b)/i.test(
    text.trimStart(),
  );
}

/** Balanced outer parentheses keep their complete context, at any nesting depth.
 * Offsets are JS UTF-16 offsets; slices always reconstruct the supplied text.
 * Malformed parentheses fail closed to unchanged upright text, without pills. */
export function meaningSegments(text: string, sentence = false): MeaningSegment[] {
  const brackets: { start: number; end: number }[] = [];
  const stack: { char: string; start: number }[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === "(" || char === "（") stack.push({ char, start: index });
    else if (char === ")" || char === "）") {
      const open = stack.pop();
      if (!open || open.char !== (char === ")" ? "(" : "（"))
        return [
          {
            text,
            start: 0,
            end: text.length,
            style: "text",
            reason: "unbalanced parentheses",
            parenthesized: false,
          },
        ];
      if (!stack.length) brackets.push({ start: open.start, end: index + 1 });
    }
  }
  if (stack.length)
    return [
      {
        text,
        start: 0,
        end: text.length,
        style: "text",
        reason: "unbalanced parentheses",
        parenthesized: false,
      },
    ];
  const segments: MeaningSegment[] = [];
  const plain = (start: number, end: number) => {
    // Separators remain verbatim text. Do not treat semicolons inside brackets
    // as new glosses, or style a neighbouring lexical translation as explanation.
    const value = text.slice(start, end);
    let offset = start;
    for (const piece of value.split(/([;；·\n])/)) {
      if (!piece) continue;
      // Explicit literal/figurative gloss prefixes are labels, including idiom
      // sentence-style cards. Keep whitespace and source offsets verbatim.
      const prefix = /^(\s*)(lit\.|fig\.)(?=\s|$)/i.exec(piece);
      if (prefix) {
        const leading = prefix[1] ?? '';
        const label = prefix[2] ?? '';
        if (leading) segments.push({ text: leading, start: offset, end: offset + leading.length, style: 'text', reason: 'translation text', parenthesized: false });
        const labelStart = offset + leading.length;
        segments.push({ text: label, start: labelStart, end: labelStart + label.length, style: 'pill', reason: 'literal or figurative gloss label', parenthesized: false });
        const rest = piece.slice(leading.length + label.length);
        if (rest) segments.push({ text: rest, start: labelStart + label.length, end: offset + piece.length, style: 'text', reason: 'translation text', parenthesized: false });
        offset += piece.length;
        continue;
      }
      const prose = !sentence && isMeaningDescription(piece);
      segments.push({
        text: piece,
        start: offset,
        end: offset + piece.length,
        style: prose ? "prose" : "text",
        reason: prose ? "unparenthesized grammatical or form explanation" : "translation text",
        parenthesized: false,
      });
      offset += piece.length;
    }
  };
  let start = 0;
  for (const bracket of brackets) {
    // Word-internal optional letters (west(ern), colo(u)r) are lexical text,
    // not explanation labels. Keep their brackets and ink in every shared renderer.
    const internal = /[\p{L}]$/u.test(text.slice(0, bracket.start))
      && /^[\p{L}]+$/u.test(text.slice(bracket.start + 1, bracket.end - 1));
    if (internal) continue;
    plain(start, bracket.start);
    const part = text.slice(bracket.start, bracket.end);
    const content = part.slice(1, -1);
    // Idiom cards retain sentence punctuation but their explicit lit./fig. labels
    // must match unbracketed gloss prefixes. Other sentence context stays prose.
    const glossLabel = /^(?:lit\.|fig\.)$/i.test(content.trim());
    const category = sentence && !glossLabel ? null : usageLabelCategory(content);
    segments.push({
      text: part,
      ...bracket,
      style: category ? "pill" : "prose",
      reason:
        (glossLabel ? "literal or figurative gloss label" : category) ??
        (Array.from(content.trim()).length > MAX_USAGE_LABEL_PILL_LENGTH
          ? "long explanation (over 40 characters)"
          : "explanation, reference or lexical context"),
      parenthesized: true,
    });
    start = bracket.end;
  }
  plain(start, text.length);
  return segments;
}
