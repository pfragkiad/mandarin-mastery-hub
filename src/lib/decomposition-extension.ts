import { catalog } from './catalog-store';
import type { DecompositionNode } from './character-library';
import { resolveEnrichment, visibleGSourceDecompositions } from './character-enrichment';
import { hasKnownDecomposition } from './ids-tree';

export type ExtendedNode = Omit<DecompositionNode, 'children'> & { extension?: boolean; children?: ExtendedNode[] };
export type DecompositionResolver = (glyph: string) => Promise<DecompositionNode | null>;

/** Each source resolves exact glyphs independently. G-source records go through the
 * existing tree/geometry validation; no alternate region or Hanzi fallback is borrowed.
 * Multiple G alternatives are left unexpanded rather than arbitrarily choosing one. */
export function decompositionResolver(source: 'hanzi' | 'babelstone'): DecompositionResolver {
  const cache = new Map<string, Promise<DecompositionNode | null>>();
  return glyph => {
    const existing = cache.get(glyph);
    if (existing) return existing;
    const promise = (async () => {
      if (!/^\p{Script=Han}$/u.test(glyph)) return null;
      const tree = catalog.trees[glyph];
      if (!tree) return null;
      if (source === 'hanzi') return hasKnownDecomposition(tree) ? tree : null;
      const record = await resolveEnrichment(glyph, tree);
      const alternatives = visibleGSourceDecompositions(record);
      const candidate = alternatives.length === 1 ? alternatives[0]?.tree : null;
      return candidate && hasKnownDecomposition(candidate) ? candidate : null;
    })();
    cache.set(glyph, promise);
    return promise;
  };
}

/** Preserve glyph occurrence wrappers for the UI; cycles stop on the current branch,
 * not globally, so repeated sibling components still expand independently. */
export async function extendDecomposition(node: ExtendedNode, resolve: DecompositionResolver, ancestors: readonly string[] = []): Promise<ExtendedNode> {
  if (node.children?.length) {
    const children: ExtendedNode[] = [];
    for (const child of node.children) children.push(await extendDecomposition(child, resolve, ancestors));
    return { ...node, children };
  }
  if (ancestors.includes(node.glyph)) return node;
  const tree = await resolve(node.glyph);
  if (!tree) return node;
  return { ...node, extension: true, children: [await extendDecomposition(tree, resolve, [...ancestors, node.glyph])] };
}

/** Occurrence wrappers are not IDS operators. Comparison uses their expanded layout
 * at the original position, without altering the raw trees or source bindings. */
export function comparisonTree(node: ExtendedNode): DecompositionNode {
  const child = node.extension ? node.children?.[0] : undefined;
  if (child) return { ...comparisonTree(child), position: node.position };
  return { ...node, ...(node.children ? { children: node.children.map(comparisonTree) } : {}) };
}