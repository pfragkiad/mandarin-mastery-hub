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