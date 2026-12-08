import { glyphScript, type DecompositionNode } from './character-library';
import { resolveEnrichment, visibleGSourceDecompositions } from './character-enrichment';
import { inheritableCounterpart, resolveEtymology } from './etymology';
import { howellInline, howellPresentation } from './howell-structure';
import { hasKnownDecomposition } from './ids-tree';
import { contextualRadical, occurrenceContext } from './radical-context';

/** The "combined reason" for reading an unlisted graphical part as a structural variant of a
 *  radical inside one character (owner's rule, all three legs required):
 *  ETYMOLOGY (Howell's account lists the form among its elements) + HANZI graphical structure
 *  (records that radical at the very same place) + DICTIONARY RADICAL (the character's own
 *  declared Unihan radical). The etymology may be the character's own entry or, when it has
 *  none, its single plain traditional counterpart's (现 → 現): the owner treats both as the
 *  same case. Shared by breakdown tiles and the graphical detail card so they always agree.
 *  Nothing is inferred from shape, and nothing of the form is copied onto the part. */

/** The Kangxi radical the Hanzi graphical structure records at `path` of the same character.
 *  It answers only when both trees are laid out the same way down to this place (same
 *  operator and number of parts at every step, so the two leaves really are the same slot)
 *  and the Hanzi leaf there resolves to the character's own declared (Unihan) radical: 王 on
 *  the left of 现 is 玉 #96. Anything else (no tree, a different layout, a position guess,
 *  several candidates) yields null. */
export function structuralRadicalAt(parent: string, hanziTree: DecompositionNode | undefined, gTree: DecompositionNode | undefined, path: readonly number[]): string | null {
  if (!hanziTree || !gTree) return null;
  let node: DecompositionNode | undefined = hanziTree;
  let mirror: DecompositionNode | undefined = gTree;
  for (const step of path) {
    if (!node || !mirror || node.glyph !== mirror.glyph || node.children?.length !== mirror.children?.length) return null;
    node = node.children?.[step]; mirror = mirror.children?.[step];
  }
  const place = occurrenceContext(hanziTree, parent, [...path]);
  if (!node || node.children?.length || !place) return null;
  const context = contextualRadical(node.glyph, place.position, place.owner);
  return context.basis === 'declared' && context.radicals.length === 1 ? context.radicals[0]!.glyph : null;
}

/** Etymology leg: does Howell's account shown for `parent` list `target` among its elements
 *  ("見# appear + 玉 jewel")? It reads exactly the account the Etymology tab shows for that
 *  character: its own entry, or, with no entry of its own, the single plain traditional
 *  counterpart's, by the same inheritableCounterpart rule. Only an exact hanzi in the parsed
 *  "Elements" line counts, or the entry's own "<headword> adds <form>" sentence; other prose
 *  mentions never do. Returns the headword whose entry said so,
 *  or null (also on any load or integrity failure). */
export async function howellElementHeadword(parent: string, target: string): Promise<string | null> {
  const own = await resolveEtymology({ recordId: `Characters:${parent}`, glyph: parent });
  const form = inheritableCounterpart(own, glyph => glyphScript(glyph) === 'Traditional');
  const view = own?.entries.length ? own : form ? await resolveEtymology({ recordId: form.recordId, glyph: form.glyph }) : null;
  const entry = view?.entries.find(item => item.sourceId === 'howell');
  if (!view || !entry) return null;
  const named = howellPresentation(entry.text).blocks.some(block => block.kind === 'composition'
    && block.parts.some(part => howellInline(part.text).some(token => token.kind === 'glyph' && token.glyph === target)));
  // Howell's formula for a derivative character names its own added element in a later
  // sentence: "環 adds 玉 jewel". Only that exact wording, with the entry's own headword
  // directly before "adds" and the form directly after, counts; other prose never does.
  const added = entry.text.includes(`${view.glyph} adds ${target}`);
  return named || added ? view.glyph : null;
}

/** One character where the combined reason holds: `form` is the radical, `headword` the
 *  Howell entry that names it (the character itself or its traditional counterpart). */
export type CombinedReasonParent = { parent: string; form: string; headword: string };

/** Every leaf path of `part` in a tree, in reading order. */
function leafPaths(node: DecompositionNode, part: string, path: number[] = []): number[][] {
  if (!node.children?.length) return node.glyph === part ? [path] : [];
  return node.children.flatMap((child, index) => leafPaths(child, part, [...path, index]));
}

const cache = new Map<string, Promise<CombinedReasonParent | null>>();
/** Checks one character: `tree` is its recorded Hanzi graphical structure. The G-source tree
 *  comes only from the checksum-validated enrichment, so a stale sidecar fails closed. */
export function combinedReasonParent(part: string, parent: string, tree: DecompositionNode | undefined): Promise<CombinedReasonParent | null> {
  const key = `${part}|${parent}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const promise = (async () => {
    if (!tree || !hasKnownDecomposition(tree)) return null;
    const record = await resolveEnrichment(parent, tree);
    for (const alternative of visibleGSourceDecompositions(record)) {
      if (!alternative.tree) continue;
      for (const path of leafPaths(alternative.tree, part)) {
        const form = structuralRadicalAt(parent, tree, alternative.tree, path);
        const headword = form ? await howellElementHeadword(parent, form) : null;
        if (form && headword) return { parent, form, headword };
      }
    }
    return null;
  })().catch(() => null);
  cache.set(key, promise);
  return promise;
}
export function resetCombinedReasonParents() { cache.clear(); }
