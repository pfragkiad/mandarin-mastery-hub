/** Complete the component-only stroke audit through the actual shared adapters.
 * Parent bindings prove data version/occurrence scope, never standalone name
 * inheritance. This script writes offline audit artifacts, not runtime names. */
import { createJiti } from 'jiti';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(resolve(root, path));
const json = path => JSON.parse(read(path));
const hash = value => createHash('sha256').update(value).digest('hex');
// Keep the historical CRLF bindings stable on LF checkouts too. This applies
// only to enrichment JSON input hashes, never to raw geometry/source bytes.
const hashEnrichment = bytes => hash(bytes.toString('utf8').replace(/\r\n/g, '\n').replace(/\n/g, '\r\n'));
const jiti = createJiti(import.meta.url, { alias: { '@': resolve(root, 'src') }, fsCache: false });
const load = name => jiti.import(resolve(root, `src/lib/${name}.ts`));
const { readCatalog } = await jiti.import(resolve(root, 'src/test/catalog-fixture.ts'));
const { hydrateCatalog } = await load('catalog-store');
const { libraryEntries, glyphDecomposition } = await load('character-library');
const { loadStrokeGeometry, validateEnrichment } = await load('character-enrichment');
const { strokeNames } = await load('stroke-names');
const { strokeLabelsForGeometry } = await load('stroke-name-fallback');
globalThis.fetch = async input => {
  const url = String(input);
  if (!url.startsWith('/data/') || url.includes('..')) throw new Error(`Nonlocal audit URL ${url}`);
  const path = resolve(root, 'public', url.slice(1));
  return existsSync(path) ? new Response(readFileSync(path)) : new Response(null, { status: 404 });
};
const catalog = readCatalog(), native = json('public/data/radical-strokes.json');
hydrateCatalog(catalog, json('public/data/radical-identities.json'), native);
const characters = new Set(libraryEntries('Characters').map(row => row.hanzi));
const radicalGlyphs = new Set(native.families.flatMap(family => family.forms.map(form => form.character)));
const nonCharacters = libraryEntries('Components').filter(row => !characters.has(row.hanzi));
const targets = nonCharacters.filter(row => !radicalGlyphs.has(row.hanzi));
const reviewPath = 'importer/data/stroke-names/component-review/review.json';
const review = json(reviewPath);
const decisions = new Map(review.entries.map(row => [row.recordId, row]));
if (decisions.size !== review.entries.length || targets.length !== decisions.size || targets.some(row => !decisions.has(row.id))) throw new Error('Component review does not cover the current exact scope');
const radicalAudit = json('reports/radical-variant-audit.json');
const prior = new Set(radicalAudit.records.filter(row => row.target).map(row => row.glyph));
const coveredByRadicals = nonCharacters.filter(row => radicalGlyphs.has(row.hanzi));
if (coveredByRadicals.some(row => !prior.has(row.hanzi))) throw new Error('A non-character radical/component record lacks an earlier review');
const glyphs = new Set(targets.map(row => row.hanzi));
const occurrences = new Map([...glyphs].map(glyph => [glyph, []]));
const parentInputs = [], rejected = [];
let scanned = 0, candidateParents = 0, namedParents = 0;
for (const name of readdirSync(resolve(root, 'public/data/character-enrichment')).filter(name => /^[a-f0-9]+\.json$/.test(name)).sort()) {
  scanned++;
  const path = `public/data/character-enrichment/${name}`, bytes = read(path), envelope = JSON.parse(bytes);
  if (envelope.format !== 'mandarin-character-enrichment' || envelope.schemaVersion !== 1 || `${envelope.character.codePointAt(0).toString(16)}.json` !== name) throw new Error(`Invalid enrichment envelope: ${path}`);
  if (!characters.has(envelope.character)) continue;
  const groups = envelope.record.mapping.groups.filter(row => glyphs.has(row.glyph));
  if (!groups.length) continue;
  candidateParents++;
  parentInputs.push([path, hashEnrichment(bytes)]);
  let geometry;
  try { geometry = await loadStrokeGeometry(envelope.character); }
  catch { rejected.push({ parent: envelope.character, reason: 'geometry-unavailable' }); continue; }
  const tree = glyphDecomposition(envelope.character).decomposition?.root;
  if (!await validateEnrichment(envelope.record, tree, geometry)) {
    rejected.push({ parent: envelope.character, reason: 'current-tree-or-geometry-binding-failed' }); continue;
  }
  const names = await strokeNames(envelope.character);
  if (!names || names.length !== geometry.data.strokes.length) {
    rejected.push({ parent: envelope.character, reason: 'missing-or-count-mismatched-name-sequence' }); continue;
  }
  namedParents++;
  for (const group of groups) {
    const selected = group.strokeIndices.map(index => names[index]);
    occurrences.get(group.glyph).push({ parent: envelope.character, path: group.path, strokeIndices: group.strokeIndices,
      names: selected.map(item => item.name), uncertain: selected.some(item => item.estimated || item.provisional || item.ambiguous),
      treeSha256: envelope.record.bindings.treeChecksum, geometrySha256: geometry.checksum,
      standaloneFit: group.standaloneFit, standaloneReuseAllowed: group.standaloneReuseAllowed });
  }
}
const manifest = json('importer/data/stroke-names/component-review/source-manifest.json');
const overlap = (a, b) => a.split(' / ').some(name => b.split(' / ').includes(name));
const records = [], pairs = new Map();
for (const row of targets) {
  const decision = decisions.get(row.id);
  const rawRow = catalog.components.find(item => item[0] === row.hanzi);
  if (JSON.stringify(rawRow) !== JSON.stringify(decision.recordedRow) || row.strokes !== decision.strokeCount) throw new Error(`Stale component tuple: ${row.id}`);
  const names = await strokeNames(row.hanzi);
  let geometry = null, fallback = null;
  try {
    const bound = await loadStrokeGeometry(row.hanzi);
    if (bound.data.strokes.length !== row.strokes) throw new Error(`Component source count differs for ${row.id}`);
    const labels = strokeLabelsForGeometry(bound.data, names), basic = strokeLabelsForGeometry(bound.data, null);
    geometry = { sha256: bound.checksum, strokeCount: bound.data.strokes.length, source: bound.source ?? { name: 'Hanzi Writer Data', recordedAs: row.hanzi } };
    fallback = { pathCount: labels.length, sourceEstimatedPaths: labels.filter(label => label.estimated).length,
      allPathsNamed: labels.every(label => label.name && label.pinyin),
      allBasicPathsNamed: basic.length === labels.length && basic.every(label => label.name && label.pinyin && label.estimated) };
  } catch (error) {
    if (error?.name !== 'StrokeDataUnavailable') throw error;
  }
  const groups = new Map();
  const all = occurrences.get(row.hanzi);
  for (const item of all) {
    const key = JSON.stringify([item.names, item.uncertain]);
    const group = groups.get(key) ?? { names: item.names, uncertain: item.uncertain, count: 0, examples: [] };
    group.count++;
    if (group.examples.length < 6) group.examples.push(item.parent);
    groups.set(key, group);
    if (names?.length === item.names.length) for (let i = 0; i < names.length; i++) {
      if (overlap(names[i].name, item.names[i])) continue;
      const key = JSON.stringify([names[i].name, item.names[i]]);
      const pair = pairs.get(key) ?? { standaloneName: names[i].name, parentName: item.names[i], positions: [], comparisonOnly: true };
      pair.positions.push({ glyph: row.hanzi, parent: item.parent, path: item.path, localStroke: i + 1, parentStroke: item.strokeIndices[i] + 1, uncertain: item.uncertain });
      pairs.set(key, pair);
    }
  }
  records.push({ id: row.id, glyph: row.hanzi, recordedRow: rawRow, strokeCount: row.strokes, decision: decision.decision, note: decision.note, countEvidence: decision.countEvidence ?? null,
    geometry, names, fallback,
    sourceCandidates: manifest.resources.filter(resource => resource.glyph === row.hanzi).map(({ path, folder, strokeCount, sha256 }) => ({ path, folder, strokeCount, sha256, countMatches: strokeCount === row.strokes })),
    parentComparison: { count: all.length, sequences: [...groups.values()].sort((a, b) => b.count - a.count), occurrences: all } });
}
const summary = { componentRecords: libraryEntries('Components').length, nonCharacterComponentRecords: nonCharacters.length,
  coveredInRadicalPhase: coveredByRadicals.length, remainingComponentRecords: targets.length, uncoveredRecords: 0,
  scannedEnrichmentFiles: scanned, candidateParents, boundNamedParents: namedParents, rejectedParents: rejected.length,
  parentOccurrences: records.reduce((n, row) => n + row.parentComparison.count, 0),
  existingOutlines: records.filter(row => row.geometry && row.decision === 'retain-existing-source').length,
  addedExactOutlines: records.filter(row => row.geometry && row.decision === 'import-exact-source').length,
  addedNameVersions: records.filter(row => row.names && row.decision === 'import-exact-source').length,
  basicFallbackOnly: records.filter(row => row.geometry && !row.names).length,
  heldCountConflicts: records.filter(row => row.decision === 'hold-source-count-conflict').length,
  heldMissingExactOutlines: records.filter(row => row.decision === 'hold-no-exact-outline').length,
  fallbackFailures: records.filter(row => row.geometry && (!row.fallback.allPathsNamed || !row.fallback.allBasicPathsNamed)).length,
  disagreementPairs: pairs.size };
if (summary.fallbackFailures) throw new Error('A recorded component path lacks a basic fallback name');
const result = { schemaVersion: 1, date: review.reviewedOn,
  scope: review.scope, policy: 'Original names first; exact bound complementary source versions second; an explicitly estimated basic name for every drawn path. No parent transfer or length-based validation.',
  summary, bindings: { reviewSha256: hash(read(reviewPath)), catalogueComponentSha256: hash(read('public/data/components.json').toString('utf8').replace(/\r\n/g, '\n')),
    namesSha256: hash(read('public/data/stroke-names/component-supplements.json')), treesSha256: hash(JSON.stringify(catalog.trees)), parentInputs },
  coveredByRadicalPhase: coveredByRadicals.map(row => row.id), rejectedParents: rejected,
  disagreementPairs: [...pairs.values()].sort((a, b) => b.positions.length - a.positions.length), records };
const table = records.map(row => `| ${row.glyph} | ${row.strokeCount} | ${row.geometry ? row.geometry.source.style ?? 'Hanzi Writer' : 'unavailable'} | ${row.names?.map(item => item.name).join(' · ') ?? (row.geometry ? 'basic estimates only' : '—')} | ${row.parentComparison.count} | ${row.decision} |`).join('\n');
const pairTable = result.disagreementPairs.map(pair => `| ${pair.standaloneName} | ${pair.parentName} | ${pair.positions.length} |`).join('\n');
const markdown = `# Non-character component stroke audit

The audit starts from all **${summary.componentRecords} Components records** and the
actual shared Characters-library filter, rather than raw character membership or
an inference about lexical status. **${summary.nonCharacterComponentRecords}** are
component-only library records. The earlier radical audit covers **${summary.coveredInRadicalPhase}**;
this phase reviews the remaining **${summary.remainingComponentRecords}**. **No scoped
record is omitted.** Independently, all 68 family-qualified radical variants remain
covered by the [radical audit](radical-variant-audit.md).

## Applied results

- **${summary.addedExactOutlines} exact-code-point outlines** added from pinned AnimCJK source SVGs:
  six Mainland forms and five Japanese forms. Paths and medians are recorded source
  data; only the SVG-to-writer coordinate orientation changes. Styles are explicit.
- **${summary.addedNameVersions} complete complementary name versions** added: four original
  C-locale radical-table recordings through exact Unicode equivalence and five
  Japanese KanjiVG stroke-type versions. All nine remain explicitly provisional.
  The Japanese versions retain their regional attribution; neither type variants
  nor compound names are claimed to be independently certified for Mandarin.
- **𠘨 and 𫜹** get their own recorded outlines and basic estimated labels. No eligible
  complete detailed naming record was established for the selected style.
- Existing **镸 and 龶** names and Hanzi Writer geometry retain priority unchanged.
- The Hanzi finder receives the same eleven exact source outlines. No look-alike
  mappings or existing finder entries are replaced.

Every drawn path in all **${summary.existingOutlines + summary.addedExactOutlines} available
component outlines** is named. The shared basic fallback was also exercised with
all source names absent: **${summary.fallbackFailures} failures**. No catalogue meanings,
readings, record IDs, script classifications, source trees, parent mappings or
existing geometry were changed. No new owner approvals were created.

## Held cases

| Exact form | Catalogue / Unicode 17 count | CNS / recorded outline count | Decision |
| --- | ---: | ---: | --- |
| 𦉫 | 5 | 4 | Keep the count/shape conflict explicit; do not attach shifted names or paths. |
| 𦥑 | 6 | 7 | Keep the count/shape conflict explicit; do not attach shifted names or paths. |
| 𩙿 | 8 | 9 | Keep the count/shape conflict explicit; do not substitute 飠. |

The original catalogue counts are confirmed by the preserved Unicode 17.0.0
Unihan kTotalStrokes rows; CNS records the different counts shown above. Thus
these are disagreements between official source conventions, not corrections
established by counting parent examples. Original-source priority keeps the
catalogue unchanged, and the mismatched outlines remain withheld.

**𡯂, 𦍋, 𨸏, 𩠐, 𱷥 and 𲋄** have no usable exact outline in the inspected Hanzi
Writer and complete pinned AnimCJK language inventories. They remain unavailable.
Names never create an outline. No heading, normalized glyph, Unicode cross-reference
or decomposition is used to invent one. CNS five-class order codes and KanjiVG
centre lines do not supply missing filled stroke outlines or every compound name.

These are supported imports plus an explicit disposition of every remaining gap,
not a claim that every source recording or contextual mapping has been certified.
The original source policy and estimated fallback apply to held naming differences.

## Existing-character occurrence review

All **${scanned} enrichment files** were scanned. ${candidateParents} candidate parents
contained exact component tokens; ${namedParents} passed current tree/raw geometry
and complete name-count gates, yielding **${summary.parentOccurrences} exact occurrences**.
${rejected.length} parents were excluded with reasons in JSON. No alias, heading or
visually similar token is counted as an exact occurrence. A checksum binds an
occurrence to its data version; it does not certify the component identification
or authorize standalone-name inheritance. New source versions are not parent votes.

| Standalone name | Mapped parent name | Comparison positions |
| --- | --- | ---: |
${pairTable || '| — | — | 0 |'}

These ${pairs.size} pairs are batch review aids only. Names and source certainty,
the actual parent/path/stroke indices and current hashes remain in JSON. Count
differences and transformed/contextual shapes stay distinct; there is no global
pair rule, longer-name validation or automatic name transfer.

## Complete component inventory

| Exact form | Catalogue count | Selected outline style | Current names | Parent occurrences | Decision |
| --- | ---: | --- | --- | ---: | --- |
${table}

## Files and reproduction

- [Reviewed exact records](../importer/data/stroke-names/component-review/review.json),
  [pinned source manifest](../importer/data/stroke-names/component-review/source-manifest.json)
  and complete regional inventories retain source identity, original SVG bytes,
  count rejections and licensing. Original native and frozen supplement inputs stay intact.
- [Detailed audit](component-stroke-name-audit.json) contains every scoped record,
  parent occurrence and batch pair. Generate/check with
  \`node scripts/audit-component-stroke-names.mjs --write\` / \`--check\`.
- \`python scripts/import-component-stroke-supplements.py --write\` / \`--check\`
  reproduces eleven public geometry files, the tiny exact-outline manifest and
  \`public/data/stroke-names/component-supplements.json\`. It works offline from
  committed inputs. Add \`--verify-raw\` to reparse the original KanjiVG archive.
- Normal lookup keeps original/native names and the original supplement first;
  only indexed exact component misses lazily request the additional name file.
  SHA/count and regional guards reject stale or mismatched bindings. The original
  basic fallback stays available while a name file is slow, missing or rejected.
- [Frontend handover](stroke-names-frontend-handover.md) ·
  [verification results](stroke-name-verification.md).
`;
for (const [path, content] of [['reports/component-stroke-name-audit.json', JSON.stringify(result, null, 2) + '\n'], ['reports/component-stroke-name-audit.md', markdown]]) {
  if (process.argv.includes('--write')) writeFileSync(resolve(root, path), content);
  else if (process.argv.includes('--check')) {
    if (read(path).toString('utf8').replace(/\r\n/g, '\n') !== content) throw new Error(`Stale component audit ${path}`);
  } else throw new Error('Use --write or --check');
}
console.log(JSON.stringify(summary));
