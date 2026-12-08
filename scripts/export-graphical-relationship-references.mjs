/** Offline source screening through the existing Howell and IDS parsers.
 * Named elements remain unassigned to modern component occurrences. This bridge
 * exports no identities, lexical readings, stroke bindings or approvals.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

if (process.argv.length !== 4) throw new Error('Expected output path and exact-library context snapshot');
const root = new URL('../', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
const { howellPresentation, howellInline } = await jiti.import(fileURLToPath(new URL('src/lib/howell-structure.ts', root)));
const { parseIdsTree } = await jiti.import(fileURLToPath(new URL('src/lib/ids-tree.ts', root)));
const { hydrateCatalog } = await jiti.import(fileURLToPath(new URL('src/lib/catalog-store.ts', root)));
const { contextualRadical, declaredRadical, childOwner } = await jiti.import(fileURLToPath(new URL('src/lib/radical-context.ts', root)));
const { glyphRadicalLinks } = await jiti.import(fileURLToPath(new URL('src/lib/glyph-presentation.ts', root)));
const metadata = json('public/data/catalog.json');
const evidence = json('importer/data/components/graphical-reference-evidence.json');
hydrateCatalog({ ...metadata, ...json('public/data/characters.json'), ...json('public/data/components.json'), ...json('public/data/radicals.json') },
  json('public/data/radical-identities.json'), json('public/data/radical-strokes.json'), json('public/data/strokes.json'));
const context = JSON.parse(readFileSync(process.argv[3], 'utf8'));
const parentGlyphs = new Set([
  ...Object.entries(json('public/data/character-enrichment/g-source-parents.json'))
    .filter(([glyph]) => Object.hasOwn(evidence.unihan.componentFields, glyph)).flatMap(([, s]) => [...s]),
  ...Object.values(json('public/data/character-enrichment/babelstone-parents.json')).flatMap(s => [...s]),
]);
const radicalLinks = {};
const visitedLinks = new Set();
const rememberLinks = glyph => {
  if (visitedLinks.has(glyph)) return;
  visitedLinks.add(glyph);
  const links = glyphRadicalLinks(glyph);
  if (links.length) radicalLinks[glyph] = links;
};
const howell = {};
for (const file of readdirSync(new URL('public/data/etymology/glyphs/', root)).filter(f => f.endsWith('.json')).sort()) {
  for (const character of Object.values(json(`public/data/etymology/glyphs/${file}`).characters)) {
    for (const entry of character.entries) {
      for (const glyph of entry.text.match(/\p{Script=Han}/gu) ?? []) rememberLinks(glyph);
      if (entry.sourceId !== 'howell') continue;
      // The first explicit composition preserves branch scope. Later comparisons,
      // semantic progressions and narrative references supply no named elements.
      const composition = howellPresentation(entry.text).blocks.find(b => b.kind === 'composition');
      howell[entry.id] = (composition?.parts ?? []).flatMap((part, partIndex) =>
        howellInline(part.text).filter(t => t.kind === 'glyph' && !t.reason).map(token => ({
          glyph: token.glyph, sourcePartIndex: partIndex, sourcePartText: part.text,
          sourcePhonosemanticMarker: token.phonosemantic,
          evidenceClass: 'named-in-first-source-composition', alignmentVerified: false,
        })));
    }
  }
}
const structures = {};
const leaves = (tree, path = []) => tree?.children?.length
  ? tree.children.flatMap((child, i) => leaves(child, [...path, i]))
  : tree ? [{ token: tree.glyph, path }] : [];
for (const [glyph, record] of Object.entries(evidence.babelstone.standaloneRecords)) {
  structures[glyph] = record.sourceCells.map(cell => {
    const match = /^\^(.+)\$\(([^)]*)\)$/.exec(cell);
    if (!match) return { raw: cell, parseStatus: 'unsupported', occurrences: [] };
    const [, expression, qualifiers] = match;
    const tree = parseIdsTree(expression);
    return { raw: cell, expression, qualifiers, directG: qualifiers.replace(/\[[^\]]*\]/g, '').includes('G'),
      parseStatus: tree ? 'parsed' : 'unsupported', occurrences: leaves(tree) };
  });
}
const substitutions = {};
for (const [number, definition] of Object.entries(json('src/data/babelstone-components.json').components)) {
  if (!definition.suggestedSubstitution) continue;
  const tree = parseIdsTree(definition.suggestedSubstitution);
  substitutions[number] = { expression: definition.suggestedSubstitution,
    parseStatus: tree ? 'parsed' : 'unsupported', occurrences: leaves(tree),
    identityEquivalenceVerified: false };
}
function inspect(tree, parent) {
  const nodes = [];
  const visit = (node, owner, path) => {
    const resolved = contextualRadical(node.glyph, node.position, owner);
    nodes.push({ token: node.glyph, path, position: node.position, owner,
      resolvedRadicals: resolved.radicals, ...(resolved.form ? { resolvedForm: resolved.form } : {}),
      ...(resolved.basis ? { resolutionBasis: resolved.basis } : {}) });
    node.children?.forEach((child, i) => visit(child, childOwner(node, owner), [...path, i]));
  };
  if (tree) visit(tree, parent, []);
  return nodes;
}
const parentDecompositions = {};
for (const parent of context.babelstone) {
  if (!parentGlyphs.has(parent.glyph)) continue;
  const hanziTree = metadata.trees[parent.glyph] ?? null;
  parentDecompositions[parent.glyph] = {
    glyph: parent.glyph, declaredRadicalNumber: declaredRadical(parent.glyph) ?? null,
    sourceBindings: { sidecar: parent.sidecar, sidecarCanonicalSha256: parent.sidecarCanonicalSha256,
      currentTreeChecksum: parent.currentTreeChecksum, recordedTreeChecksum: parent.recordedTreeChecksum },
    hanzi: { source: metadata.source, tree: hanziTree, nodes: inspect(hanziTree, parent.glyph),
      evidenceClass: 'recorded-Hanzi-graphical-tree' },
    babelstone: parent.status === 'current' ? parent.alternatives.map(alt => {
      const tree = alt.parseStatus === 'parsed' ? parseIdsTree(alt.expression) : null;
      return { expression: alt.expression, qualifiers: alt.qualifiers, parseStatus: alt.parseStatus,
        tree, nodes: inspect(tree, parent.glyph), evidenceClass: 'bound-direct-G-graphical-tree' };
    }) : [],
    structuralStatus: parent.status, historicalRoleVerified: false,
  };
}
writeFileSync(process.argv[2], JSON.stringify({ howell, structures, substitutions, parentDecompositions, radicalLinks }) + '\n', 'utf8');
