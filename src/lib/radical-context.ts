/**
 * Contextual Kangxi resolution for components inside a character's recorded breakdown.
 *
 * Purpose: some codepoints are written for two Kangxi families (right-side 阝 = 邑 #163,
 * left-side 阝 = 阜 #170; 月 under 肉; 日 under 曰; 夂 under 夊; 王 as 玉's jade form), and a few identities are
 * dual by source (斗 #68/#191, ⺫ #109/#122). Standalone, a glyph keeps its exact Unicode
 * identity. Inside a character ("owner"), the owner's declared Unihan radical decides when
 * it is one of the candidates; only reviewed shared forms with an exported, contradiction-
 * free position rule (阝) fall back to position. Otherwise nothing is narrowed or guessed.
 *
 * Inputs: the node glyph, its IDS position and the owner character whose declared radical
 * applies (the nearest enclosing real component, see childOwner). Source trees are never
 * mutated — only the badge, presentation and link target change.
 */
import { catalog } from './catalog-store';
import { radicalIdentity, type RadicalLink } from './radical-identities';
import { glyphRadicalLinks } from './glyph-presentation';
import { radicalFamily } from './radical-strokes';
import { contextualVariantIdentity } from './radical-contextual-identity';
import { componentPresentationReview } from './component-presentation-review';
import type { DecompositionNode } from './character-library';

export type ContextualRadical = {
  radicals: RadicalLink[];
  /** The family form this shared glyph stands for, only when it differs from the glyph itself. */
  form?: { family: number; glyph: string };
  basis?: 'declared' | 'etymology' | 'position';
};

const OPERATOR = /^[\u2FF0-\u2FFF\u31EF]$/u;
const declaredCache = { version: -1, map: new Map<string, number>(), canonical: new Map<number, string>() };

function declaredIndex() {
  if (declaredCache.version === catalog.version) return declaredCache;
  const numbers = new Map<string, number>();
  const canonical = new Map<number, string>();
  for (const [glyph = '', , , note = ''] of catalog.radicals) {
    const number = Number(note.match(/\bRadical #(\d+)\b/)?.[1]);
    if (Number.isInteger(number)) { numbers.set(glyph, number); canonical.set(number, glyph); }
  }
  const map = new Map<string, number>();
  // Characters carry Unihan's radical as "· X radical"; components use componentRadicals.
  for (const [glyph = '', , , note = ''] of catalog.characters) {
    const number = numbers.get(note.match(/·\s*(.+?) radical$/)?.[1] ?? '');
    if (number && !map.has(glyph)) map.set(glyph, number);
  }
  for (const [glyph, radical] of Object.entries(catalog.componentRadicals ?? {})) {
    const number = numbers.get(radical);
    if (number && !map.has(glyph)) map.set(glyph, number);
  }
  Object.assign(declaredCache, { version: catalog.version, map, canonical });
  return declaredCache;
}

/** The owner's declared (Unihan kRSUnicode) Kangxi number, or undefined when unrecorded. */
export function declaredRadical(owner?: string): number | undefined {
  return owner ? declaredIndex().map.get(owner) : undefined;
}

/** Heading glyph of a character's declared (Unihan) radical family (琏 → 玉), if recorded. */
export function declaredRadicalHeading(owner?: string): string | undefined {
  const number = declaredRadical(owner);
  return number === undefined ? undefined : declaredIndex().canonical.get(number);
}

/** Children of an IDS operator belong to the same owner; children of a real component
 *  belong to that component, so its own declared radical applies inside it. */
export function childOwner(node: DecompositionNode, owner?: string): string | undefined {
  return OPERATOR.test(node.glyph) || node.position === 'root' ? owner : node.glyph;
}

function reviewedForm(family: number, glyph: string): boolean {
  const key = radicalFamily(family)?.forms.find(form => form.character === glyph)?.key;
  const review = componentPresentationReview(glyph);
  return Boolean(contextualVariantIdentity(family, key, glyph) ||
    (review?.kind === 'family-qualified-only' && review.family?.id === family && review.family.formKey === key));
}

/** Position and owner of the breakdown node at `path` (child indexes from the root), for
 *  surfaces that name one occurrence outside the tree (Practice stroke-group headings). */
export function occurrenceContext(root: DecompositionNode, character: string, path: number[]): { position: string; owner: string | undefined } | null {
  let node: DecompositionNode | undefined = root;
  let owner: string | undefined = character;
  for (const index of path) {
    if (!node) return null;
    owner = childOwner(node, owner);
    node = node.children?.[index];
  }
  return node ? { position: node.position, owner } : null;
}

/** Heading glyphs of the families this glyph is a recorded shared look-alike form of
 *  (王 → 玉). Empty for a glyph without recorded shared forms. */
export function sharedFamilyHeadings(glyph: string): string[] {
  return (catalog.radicalIdentities.sharedForms?.[glyph]?.families ?? []).map(family => family.glyph);
}

export function contextualRadical(glyph: string, position: string, owner?: string, identified?: string): ContextualRadical {
  const identity = radicalIdentity(glyph);
  const shared = catalog.radicalIdentities.sharedForms?.[glyph];
  const candidates = shared ? shared.families.map(family => family.number) : identity.radicals.map(radical => radical.number);
  // A reviewed one-family look-alike (王 = 玉's recorded 96-1 form, 母 = 毋's) has a single
  // candidate: it resolves only when the owner declares that family, else keeps its own identity.
  const single = Boolean(shared) && candidates.length === 1;
  if (candidates.length < 2 && !single) return { radicals: glyphRadicalLinks(glyph) };
  const declared = declaredRadical(owner);
  const byDeclared = declared !== undefined && candidates.includes(declared) ? declared : undefined;
  // `identified` is the radical heading the character's etymology identified at this exact
  // place (graphical-combined-forms.ts, 王 in 顼 → 玉). It applies only when this glyph is a
  // recorded form of that family, after the declared radical and before any position rule.
  const byEtymology = byDeclared === undefined && identified
    ? (shared?.families.find(family => family.glyph === identified)?.number ?? identity.radicals.find(radical => radical.glyph === identified)?.number)
    : undefined;
  const byPosition = byDeclared === undefined && byEtymology === undefined && owner ? shared?.positions?.[position] : undefined;
  const pick = byDeclared ?? byEtymology ?? byPosition;
  if (pick === undefined) return { radicals: single ? glyphRadicalLinks(glyph) : identity.radicals };
  const heading = shared?.families.find(family => family.number === pick)?.glyph ?? identity.radicals.find(radical => radical.number === pick)?.glyph ?? declaredIndex().canonical.get(pick) ?? '';
  const form = shared?.families.find(family => family.number === pick)?.form;
  return {
    radicals: [{ id: `kangxi-${pick}`, number: pick, glyph: heading }],
    // Same code point: the family lends its reading and meaning only where the variant audit
    // reviewed that exact family + form (王 as jade). Other look-alikes (母 in 每, 虎 in 彪)
    // gain the radical alone and keep their own recorded reading, meaning and card.
    ...(form && (form !== glyph || reviewedForm(pick, glyph)) ? { form: { family: pick, glyph: form } } : {}),
    basis: byDeclared !== undefined ? 'declared' : byEtymology !== undefined ? 'etymology' : 'position',
  };
}

/** Display-only agreement for two different codepoints in the same slot of the owner's
 *  breakdowns: they agree only when the owner's context resolves both to one Kangxi family
 *  and the same recorded family form (胖: BabelStone writes 月, the graphical structure ⺼;
 *  胖 declares 肉 #130, so both stand for 肉's form ⺼). Without an owner, a reviewed shared
 *  form or a resolved family, distinct glyphs stay distinct. */
export function sameContextualForm(a: string, b: string, position: string, owner?: string): boolean {
  if (a === b) return true;
  if (!owner) return false;
  const left = contextualRadical(a, position, owner);
  const right = contextualRadical(b, position, owner);
  if (!left.form && !right.form) return false;
  const family = (context: ContextualRadical) => context.radicals.length === 1 ? context.radicals[0]!.number : undefined;
  const leftFamily = family(left);
  return leftFamily !== undefined && leftFamily === family(right)
    && (left.form?.glyph ?? a) === (right.form?.glyph ?? b);
}

/** Whether the owner's recorded breakdown uses this family's exact form, either written
 *  directly or as a shared glyph that resolves to that family in this owner's context. */
export function breakdownUsesForm(root: DecompositionNode, owner: string, family: number, form: string): boolean {
  const visit = (node: DecompositionNode, current: string | undefined): boolean => {
    const resolved = contextualRadical(node.glyph, node.position, current);
    // An exact glyph counts unless context moved it to another family (鄱's 阝 is not 阜's);
    // a shared glyph counts when context resolves it to this family's form (鄱's 阝 → ⻏).
    const uses = node.glyph === form
      ? !resolved.form || resolved.form.family === family
      : resolved.form?.family === family && resolved.form.glyph === form;
    if (uses) return true;
    const next = childOwner(node, current);
    return Boolean(node.children?.some(child => visit(child, next)));
  };
  return visit(root, owner);
}
