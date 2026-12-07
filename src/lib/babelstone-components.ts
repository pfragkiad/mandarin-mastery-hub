import type { DecompositionNode } from './character-library';

export type BabelStoneComponent = {
  id: number; description: string | null; codePoint: number | null;
  suggestedSubstitution: string | null;
};
let definitions: Promise<Record<string, BabelStoneComponent>> | undefined;
let parentsIndex: Promise<Record<string, string>> | undefined;
const HAN_RE = /\p{Script=Han}/gu;

/** Stable URL/detail identifier for a numbered BabelStone graphical component. */
export function babelStoneId(id: number | string) { return `BabelStone:${id}`; }

/** Parse a BabelStone detail identifier back to its numeric component ID, or null. */
export function parseBabelStoneId(id?: string): number | null {
  const match = /^BabelStone:(\d+)$/.exec(id ?? '');
  return match ? Number(match[1]) : null;
}

/** Format a single glyph's Unicode code point as e.g. "U+200CB" or "U+2E9D". */
export function unicodeCodePointLabel(glyph: string): string {
  const cp = glyph.codePointAt(0);
  return cp === undefined ? '' : `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** Format the grid/hint identity pill for a Unicode graphical component, e.g. "Unicode/#24D13". */
export function unicodeGraphicalPillLabel(glyph: string): string {
  const cp = glyph.codePointAt(0);
  return cp === undefined ? '' : `Unicode/#${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** Format the learner-facing pseudo-translation for a Unicode graphical component. */
export function unicodeGraphicalPseudoTranslation(refChar: string | null, location: string | null): string {
  if (location && refChar) return `${location} of ${refChar}`;
  if (refChar) return `part of ${refChar}`;
  return 'Standard Unicode graphical part';
}

/** Stable URL/detail identifier for an unlisted standard Unicode graphical component. */
export function unicodeGraphicalId(glyph: string): string {
  const cp = glyph.codePointAt(0);
  return cp === undefined ? '' : `Unicode:${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** Parse a Unicode graphical component detail identifier back to its exact glyph, or null. */
export function parseUnicodeGraphicalId(id?: string): string | null {
  const match = /^Unicode:([0-9A-Fa-f]{4,6})$/.exec(id ?? '');
  if (!match) return null;
  const cp = parseInt(match[1] ?? '', 16);
  if (!Number.isFinite(cp) || cp < 0 || cp > 0x10FFFF) return null;
  return String.fromCodePoint(cp);
}

/** True for code points that should not be listed as standard Unicode graphical parts
 * (Private Use Areas, IDS operators, or placeholder marks). */
export function isExcludedGraphicalCodePoint(cp: number): boolean {
  if ((cp >= 0xE000 && cp <= 0xF8FF) || (cp >= 0xF0000 && cp <= 0xFFFFD) || (cp >= 0x100000 && cp <= 0x10FFFD)) return true;
  if ((cp >= 0x2FF0 && cp <= 0x2FFF) || cp === 0x31EF) return true;
  if (cp === 0x003F || cp === 0xFF1F) return true;
  return false;
}

/** Find the first recorded slot position (e.g. "top", "left") of `glyph` in a decomposition tree. */
export function findGlyphPositionInTree(root: DecompositionNode | undefined, glyph: string): string | null {
  if (!root) return null;
  const queue: DecompositionNode[] = [root];
  while (queue.length) {
    const node = queue.shift()!;
    if (node.glyph === glyph && node.position && node.position !== 'whole') return node.position;
    if (node.children) queue.push(...node.children);
  }
  return null;
}

/** Load all numbered BabelStone component definitions on demand. */
export async function loadBabelStoneComponents(): Promise<Record<string, BabelStoneComponent>> {
  definitions ??= import('@/data/babelstone-components.json').then(data => data.default.components);
  return definitions;
}

/** Load the static index of direct-G parent characters per BabelStone component ID. */
export async function loadBabelStoneParents(): Promise<Record<string, string>> {
  if (parentsIndex) return parentsIndex;
  parentsIndex = fetch('/data/character-enrichment/babelstone-parents.json').then(async response => {
    if (!response.ok) return {};
    const data = await response.json();
    return data && typeof data === 'object' ? data as Record<string, string> : {};
  }).catch(() => { parentsIndex = undefined; return {}; });
  return parentsIndex;
}

/** Extract unique Han reference characters mentioned in a BabelStone description (e.g. "top of 免象"). */
export function babelStoneReferenceChars(description: string | null): string[] {
  if (!description) return [];
  const seen = new Set<string>();
  for (const ch of description.match(HAN_RE) ?? []) seen.add(ch);
  return [...seen];
}

/** The reference shown on cards and details is the first character named by the source
 * description itself; a more frequent parent character must never replace it. */
export function babelStoneReference(description: string | null): string | null {
  return babelStoneReferenceChars(description)[0] ?? null;
}

/** The bracketed "… source glyph" note names the font-specific glyph the source drew
 * from, which is technical provenance rather than something a learner reads. It is
 * therefore hidden from the description line shown in place of a translation; the raw
 * record is untouched and the complete note stays in the detail's technical information.
 * Bracketed form notes (e.g. "[J-form of 㐄]") carry identity information and remain. */
const SOURCE_GLYPH_NOTE = /\s*\[[^\]]*source glyph[^\]]*\]/gi;

/** The learner-facing form of a recorded BabelStone description. */
export function babelStoneDescriptionText(description: string | null): string {
  if (!description) return 'Numbered BabelStone component';
  return description.replace(SOURCE_GLYPH_NOTE, '').replace(/\s{2,}/g, ' ').trim();
}

/** Decomposition label for a numbered BabelStone graphical part. It presents the recorded
 * description exactly like the unlisted Unicode parts' shared breakdown label, so both
 * graphical kinds read the same way in a breakdown. A part with no recorded description
 * keeps the bare label: nothing is invented to fill the parentheses. */
export function babelStoneGraphicalLabel(description: string | null): string {
  if (!description) return 'Graphical component';
  return `Graphical component (${babelStoneDescriptionText(description)})`;
}

/** Present the location phrase already recorded in a BabelStone description using the
 * same hyphenated corner names as decomposition rows. This is presentation only: the
 * complete source description remains available in the detail's technical information. */
export function babelStoneLocation(description: string | null): string {
  const text = babelStoneDescriptionText(description);
  if (!description) return 'Location not recorded';
  const location = /^(.+?)\s+of\s+\p{Script=Han}/u.exec(text)?.[1];
  return (location ?? text).replace(/^(top|bottom) (left|right)$/, '$1-$2');
}

/** Keep source identifiers opaque in trees; resolve presentation independently, on demand. */
export async function resolveBabelStoneComponent(token: string): Promise<BabelStoneComponent | null> {
  const match = /^\{(\d+)\}$/.exec(token);
  if (!match) return null;
  const all = await loadBabelStoneComponents();
  return all[match[1] ?? ''] ?? null;
}