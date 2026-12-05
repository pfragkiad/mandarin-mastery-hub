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

/** Choose the exact parent with the lowest recorded frequency rank (smallest number).
 * Unranked parents never win by catalogue order; when no parent has a rank, this
 * returns null rather than inventing a frequency relationship. */
export function lowestRankedReference(parents: readonly string[], rankOf: (character: string) => number | null): string | null {
  let reference: string | null = null;
  let lowest = Number.POSITIVE_INFINITY;
  for (const character of parents) {
    const rank = rankOf(character);
    if (rank !== null && rank < lowest) {
      reference = character;
      lowest = rank;
    }
  }
  return reference;
}

/** Extract unique Han reference characters mentioned in a BabelStone description (e.g. "top of 免象"). */
export function babelStoneReferenceChars(description: string | null): string[] {
  if (!description) return [];
  const seen = new Set<string>();
  for (const ch of description.match(HAN_RE) ?? []) seen.add(ch);
  return [...seen];
}

/** Present the location phrase already recorded in a BabelStone description using the
 * same hyphenated corner names as decomposition rows. This is presentation only: the
 * complete source description remains available in the detail's technical information. */
export function babelStoneLocation(description: string | null): string {
  if (!description) return 'Location not recorded';
  const location = /^(.+?)\s+of\s+\p{Script=Han}/u.exec(description)?.[1];
  return (location ?? description).replace(/^(top|bottom) (left|right)$/, '$1-$2');
}

/** Keep source identifiers opaque in trees; resolve presentation independently, on demand. */
export async function resolveBabelStoneComponent(token: string): Promise<BabelStoneComponent | null> {
  const match = /^\{(\d+)\}$/.exec(token);
  if (!match) return null;
  const all = await loadBabelStoneComponents();
  return all[match[1] ?? ''] ?? null;
}