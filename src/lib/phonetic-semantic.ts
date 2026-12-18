/**
 * Sound part and meaning part of a character, read only from what its recorded etymology
 * notes state (public/data/etymology) — never from the drawn decomposition, the dictionary
 * radical or matching pinyin. A note that does not state the roles in one of the two plain
 * formulas below yields nothing (fail closed); it stays readable in the Etymology tab.
 *
 *  - Howell: the first "A# … + B …" combination with exactly two elements and exactly one
 *    hanzi-attached # (his mark for the element that gives sound as well as meaning). The #
 *    element is the sound part; the other element's leading hanzi is the meaning part, with
 *    Howell's own short gloss when it is plain text. A note that opens with a preface (an
 *    older inscription form, a variant) or whose # element is itself explained through other
 *    hanzi describes a different shape than the modern character, so it yields nothing.
 *  - Shuowen Jiezi: one whole clause "从X Y聲" / "从X，Y省聲" in the original Chinese (meaning
 *    part X, sound part Y; 省聲 = the sound part is written abbreviated). Clauses with a second
 *    从, 亦聲 or anything else around the formula are left alone.
 *
 * Input: one record's source entries (sourceId + exact text). Output: one row per source that
 * states the roles, Howell first (the project's Howell priority); a Shuowen row is kept only
 * when Howell is silent or names a different sound part, so sources are never merged.
 */
import { howellInline, howellPresentation, type HowellToken } from './howell-structure';

export type PartRoles = {
  sourceId: 'howell' | 'shuowen';
  /** Exact hanzi the source names as the sound part. */
  sound: string;
  /** Exact hanzi the source names as the meaning part (its full form, e.g. 水 not 氵); null
   *  when the source describes that element in words instead of writing a hanzi. */
  meaning: string | null;
  /** Howell's own short gloss of the sound part ("clean/pure"), when plain. One
   *  parenthesized idea ("(enclosed land)") is kept without its brackets. */
  soundGloss?: string;
  /** Howell's own short gloss of the meaning part ("water"), when plain. */
  gloss?: string;
  /** Shuowen 省聲: the sound part appears in abbreviated shape. */
  abbreviated?: boolean;
};

const MAX_GLOSS = 40;
/** Presentation-only deduplication against the exact displayed radical forms. This does
 * not change source roles or infer that a side form belongs to a radical family. */
export function radicalPartRoles(rows: readonly PartRoles[], radicals: readonly string[]) {
  const soundMatches = rows.filter(row => radicals.includes(row.sound));
  const meaningMatches = rows.filter(row => row.meaning !== null && radicals.includes(row.meaning));
  return {
    soundMatches,
    meaningMatches,
    sounds: rows.filter(row => !radicals.includes(row.sound)),
    meanings: rows.filter(row => row.meaning !== null && !radicals.includes(row.meaning)),
  };
}
const ELEMENT_LEAD = /^(?:As per |Originally,? )?$/;

/** The element a composition part opens with: its first top-level hanzi, allowed only after
 *  nothing or a bounded lead-in ("As per "), plus the plain text that follows it. */
function leadingElement(text: string): { glyph: string; marked: boolean; rest: HowellToken[] } | null {
  const tokens = howellInline(text).filter(token => !token.reason);
  const at = tokens.findIndex(token => token.kind === 'glyph');
  const first = tokens[at];
  if (!first || first.kind !== 'glyph') return null;
  const lead = tokens.slice(0, at);
  if (lead.some(token => token.kind !== 'text') || !ELEMENT_LEAD.test(lead.map(token => token.kind === 'text' ? token.text : '').join(''))) return null;
  return { glyph: first.glyph, marked: first.phonosemantic, rest: tokens.slice(at + 1) };
}

/** Howell's short wording for the sound element. A single parenthesized idea is the
 *  same source gloss with its presentation brackets removed; other parentheses, marked
 *  Japanese senses, arrows or further hanzi fail closed rather than becoming a gloss. */
function howellSoundGloss(tokens: HowellToken[]): string | undefined {
  if (!tokens.every(token => token.kind === 'text')) return undefined;
  let gloss = (tokens.map(token => token.kind === 'text' ? token.text : '').join('').split(':')[0] ?? '').replace(/[.\s]+$/u, '').trim();
  const wrapped = /^\(([^()]+)\)$/u.exec(gloss);
  if (wrapped) gloss = wrapped[1]?.trim() ?? '';
  else if (/[()]/.test(gloss)) return undefined;
  return gloss && gloss.length <= MAX_GLOSS ? gloss : undefined;
}

export function howellRoles(text: string): PartRoles | null {
  const blocks = howellPresentation(text).blocks.filter(block => block.kind !== 'gap');
  // The combination must open the note: a preface means it describes another (older) form.
  const composition = blocks[0];
  if (!composition || composition.kind !== 'composition' || composition.parts.length !== 2) return null;
  // Exactly one # across both elements, attached to a hanzi (a "#" after a description is a marker token).
  const all = composition.parts.flatMap(part => howellInline(part.text).filter(token => !token.reason));
  if (all.some(token => token.kind === 'marker') || all.filter(token => token.kind === 'glyph' && token.phonosemantic).length !== 1) return null;
  const elements = composition.parts.map(part => leadingElement(part.text));
  const soundAt = elements.findIndex(element => element?.marked);
  const sound = elements[soundAt];
  // "甹# is 丂 as described in 号 …": the # element is being explained, not combined.
  if (!sound || sound.rest.some(token => token.kind === 'glyph')) return null;
  const soundGloss = howellSoundGloss(sound.rest);
  const other = elements[1 - soundAt] ?? null;
  if (!other) return { sourceId: 'howell', sound: sound.glyph, meaning: null, ...(soundGloss ? { soundGloss } : {}) };
  // Gloss only when the rest of the element is plain words (no further hanzi or arrows).
  const plain = other.rest.every(token => token.kind === 'text' || token.kind === 'meaning');
  const gloss = plain ? (other.rest.map(token => 'text' in token ? token.text : '').join('').split(':')[0] ?? '').replace(/[.\s]+$/u, '').trim() : '';
  return { sourceId: 'howell', sound: sound.glyph, meaning: other.glyph, ...(soundGloss ? { soundGloss } : {}), ...(gloss && gloss.length <= MAX_GLOSS && !/[()]/.test(gloss) ? { gloss } : {}) };
}

const SHUOWEN_FORMULA = /^[从從](\p{Script=Han})[，、]?(\p{Script=Han})(省)?聲$/u;

export function shuowenRoles(text: string): PartRoles | null {
  const found = text.split(/[。；]/u).map(clause => SHUOWEN_FORMULA.exec(clause.trim())).filter(match => match !== null);
  const match = found[0];
  if (found.length !== 1 || !match || !match[1] || !match[2]) return null;
  return { sourceId: 'shuowen', sound: match[2], meaning: match[1], ...(match[3] ? { abbreviated: true } : {}) };
}

export function soundMeaningParts(entries: readonly { sourceId: string; text: string }[]): PartRoles[] {
  const first = (sourceId: string, read: (text: string) => PartRoles | null) => {
    for (const entry of entries) { if (entry.sourceId !== sourceId) continue; const roles = read(entry.text); if (roles) return roles; }
    return null;
  };
  const howell = first('howell', howellRoles);
  const shuowen = first('shuowen', shuowenRoles);
  if (howell && shuowen) return shuowen.sound === howell.sound ? [howell] : [howell, shuowen];
  return [howell, shuowen].filter(roles => roles !== null);
}
