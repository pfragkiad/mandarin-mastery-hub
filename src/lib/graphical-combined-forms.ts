import { glyphScript, type DecompositionNode } from './character-library';
import { resolveEnrichment, visibleGSourceDecompositions } from './character-enrichment';
import { inheritableCounterpart, resolveEtymology } from './etymology';
import { howellInline, howellPresentation } from './howell-structure';
import { hasKnownDecomposition } from './ids-tree';
import { contextualRadical, occurrenceContext } from './radical-context';

/** The "combined reason" for reading an unlisted graphical part as a structural variant of a
 *  radical inside one character (owner's rule, all three legs required):
 *  ETYMOLOGY (Howell's account, or failing that Shuowen's "从…" formula, names the form as an element) + HANZI graphical structure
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

/** Which source supplied the etymology leg, and under which headword. */
export type EtymologyEvidence = { headword: string; source: 'howell' | 'shuowen' };

/** Etymology leg: do the notes shown for `parent` name `target` as one of its elements? It
 *  reads exactly the notes the Etymology tab shows for that character: its own entries, or,
 *  with none of its own, the single plain traditional counterpart's (现 → 現), by the same
 *  inheritableCounterpart rule. Howell has priority; Shuowen is consulted only when Howell
 *  has no entry at all. What counts, and nothing else:
 *  - Howell: an exact hanzi in the parsed "Elements" line ("見# appear + 玉 jewel"), or the
 *    entry's own "<headword> adds <form>" sentence ("環 adds 玉 jewel");
 *  - Shuowen: the original Chinese formula "从<form>" ("从玉敻聲"), never the English draft.
 *  Other prose mentions never count. Null on any load or integrity failure. */
export async function etymologyEvidence(parent: string, target: string): Promise<EtymologyEvidence | null> {
  const own = await resolveEtymology({ recordId: `Characters:${parent}`, glyph: parent });
  const form = inheritableCounterpart(own, glyph => glyphScript(glyph) === 'Traditional');
  const view = own?.entries.length ? own : form ? await resolveEtymology({ recordId: form.recordId, glyph: form.glyph }) : null;
  if (!view) return null;
  for (const entry of view.entries) {
    if (entry.sourceId !== 'howell') continue;
    const named = howellPresentation(entry.text).blocks.some(block => block.kind === 'composition'
      && block.parts.some(part => howellInline(part.text).some(token => token.kind === 'glyph' && token.glyph === target)));
    if (named || entry.text.includes(`${view.glyph} adds ${target}`)) return { headword: view.glyph, source: 'howell' };
  }
  // Howell has priority: where he has an entry that does not name the form (有: Howell reads
  // the part differently from Shuowen's 从月), Shuowen never overrides him.
  if (view.entries.some(entry => entry.sourceId === 'howell')) return null;
  for (const entry of view.entries) {
    if (entry.sourceId === 'shuowen' && entry.headword === view.glyph && entry.text.includes(`从${target}`)) return { headword: view.glyph, source: 'shuowen' };
  }
  return null;
}

/** One character where the combined reason holds: `form` is the radical, `headword` the
 *  entry that names it (the character itself or its traditional counterpart) and `source`
 *  the dictionary that entry belongs to. */
export type CombinedReasonParent = { parent: string; form: string } & EtymologyEvidence;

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
        const evidence = form ? await etymologyEvidence(parent, form) : null;
        if (form && evidence) return { parent, form, ...evidence };
      }
    }
    return null;
  })().catch(() => null);
  cache.set(key, promise);
  return promise;
}
export function resetCombinedReasonParents() { cache.clear(); }
