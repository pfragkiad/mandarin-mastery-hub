import type { DecompositionNode } from './character-library';

const positions: Record<string, readonly string[]> = {
  // Each operator consumes exactly this many ordered children. Position labels
  // describe presentation slots; they do not establish stroke order or etymology.
  '⿰': ['left', 'right'], '⿱': ['top', 'bottom'],
  '⿲': ['left', 'middle', 'right'], '⿳': ['top', 'middle', 'bottom'],
  '⿴': ['outer', 'inner'], '⿵': ['outer', 'inner'], '⿶': ['outer', 'inner'],
  '⿷': ['outer', 'inner'], '⿸': ['outer', 'inner'], '⿹': ['outer', 'inner'],
  '⿺': ['outer', 'inner'], '⿻': ['first', 'second'],
  '⿼': ['outer', 'inner'], '⿽': ['outer', 'inner'],
  '⿾': ['original'], '⿿': ['original'], '㇯': ['base', 'removed'],
};

/** Presentation only: layout operators and explicit gaps are not known parts.
 * Keep source trees untouched for checksums, and keep numbered source identities known. */
export function hasKnownDecompositionParts(tree?: DecompositionNode | null): boolean {
  if (!tree) return false;
  const namedPart = Boolean(tree.glyph.trim()) && !/^[?？]$/.test(tree.glyph) && !positions[tree.glyph];
  return namedPart || Boolean(tree.children?.some(hasKnownDecompositionParts));
}

/** A root glyph alone describes no breakdown; the owner's identity isn't a part. */
export function hasKnownDecomposition(tree?: DecompositionNode | null): boolean {
  return Boolean(tree?.children?.length && tree.children.some(hasKnownDecompositionParts));
}

/** Display-only support for the recorded leading source modifier (七, 永).
 * The modifier is not a component. Strict parsing, source tuples and geometry bindings
 * still use the complete expression; this tree may suppress duplicate display but must
 * never authorize strict source agreement, contextual identity or geometry. */
export function modifiedIdsDisplayTree(expression: string): DecompositionNode | null {
  return expression.startsWith('〾') ? parseIdsTree(expression.slice(1)) : null;
}

/** Parse recorded prefix IDS only; unknown notation stays raw instead of guessed. */
export function parseIdsTree(expression: string): DecompositionNode | null {
  const tokens = Array.from(expression);
  let cursor = 0;
  function read(position: string): DecompositionNode | null {
    const glyph = tokens[cursor++];
    if (!glyph) return null;
    const childPositions = positions[glyph];
    if (childPositions) {
      const children: DecompositionNode[] = [];
      for (const childPosition of childPositions) {
        const child = read(childPosition);
        if (!child) return null;
        children.push(child);
      }
      return { glyph, position, children };
    }
    // BabelStone numbered components are opaque identifiers, not inferred glyphs.
    if (glyph === '{') {
      let identifier = '';
      while (cursor < tokens.length && tokens[cursor] !== '}') identifier += tokens[cursor++];
      if (tokens[cursor++] !== '}' || !/^\d+$/.test(identifier)) return null;
      return { glyph: `{${identifier}}`, position };
    }
    if (!/^[\p{Script=Han}\u2e80-\u2eff\u31c0-\u31ef？?]$/u.test(glyph)) return null;
    return { glyph, position };
  }
  const root = read('root');
  // Reject partial parses as well as trailing tokens; never display a plausible
  // tree built from only the supported fragment of an unsupported expression.
  return cursor === tokens.length ? root : null;
}