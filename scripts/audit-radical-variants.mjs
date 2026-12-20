/** Audit every exact radical selection against current, bound character occurrences.
 * Uses the browser's identity, name, enrichment and fallback adapters. Comparisons
 * are review leads only: neither frequency nor geometry approves a new name. */
import { createJiti } from 'jiti';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { '@': resolve(root, 'src') }, fsCache: false });
const read = path => readFileSync(resolve(root, path));
const json = path => JSON.parse(read(path));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
// Enrichment JSON may be checked out with LF or CRLF. Preserve the audit's
// historical CRLF input bindings; raw geometry hashes below remain byte-exact.
const hashEnrichment = bytes => hash(bytes.toString('utf8').replace(/\r\n/g, '\n').replace(/\n/g, '\r\n'));
// Only local public assets are allowed; an audit never depends on a live CDN.
globalThis.fetch = async input => {
  const url = String(input);
  if (!url.startsWith('/data/') || url.includes('..')) throw new Error(`Nonlocal audit URL: ${url}`);
  const path = resolve(root, 'public', url.slice(1));
  return existsSync(path) ? new Response(readFileSync(path)) : new Response(null, { status: 404 });
};
const { readCatalog } = await jiti.import(resolve(root, 'src/test/catalog-fixture.ts'));
const { hydrateCatalog } = await jiti.import(resolve(root, 'src/lib/catalog-store.ts'));
const { libraryEntries, glyphDecomposition } = await jiti.import(resolve(root, 'src/lib/character-library.ts'));
const { validateEnrichment, loadStrokeGeometry } = await jiti.import(resolve(root, 'src/lib/character-enrichment.ts'));
const { strokeNames, cncharStrokeNames } = await jiti.import(resolve(root, 'src/lib/stroke-names.ts'));
const { radicalStrokes, practiceStrokeNames } = await jiti.import(resolve(root, 'src/lib/radical-strokes.ts'));
const { strokeLabelsForGeometry } = await jiti.import(resolve(root, 'src/lib/stroke-name-fallback.ts'));
const { occurrenceContext, contextualRadical } = await jiti.import(resolve(root, 'src/lib/radical-context.ts'));
const native = json('public/data/radical-strokes.json');
const decisions = json('importer/data/stroke-names/radical-form-review/variant-decisions.json');
const decisionByKey = new Map(decisions.entries.map(entry => [entry.formKey, entry]));
if (decisionByKey.size !== decisions.entries.length) throw new Error('Duplicate variant review identity');
const currentCatalog = readCatalog();
hydrateCatalog(currentCatalog, json('public/data/radical-identities.json'), native);
console.error('Loaded catalogue and shared audit adapters.');
const visibleCharacters = new Set(libraryEntries('Characters').map(row => row.hanzi));
const forms = native.families.flatMap(family => family.forms.map(form => ({ family: family.id, form })));
const isTarget = form => form.formKind === 'variant' || !visibleCharacters.has(form.character);
const targetedForms = forms.filter(({ form }) => isTarget(form));
if (targetedForms.length !== decisionByKey.size) throw new Error('Variant review coverage differs from current targets');
// Exact exported aliases remain separate comparison evidence. No IDS, lexical
// equivalent, Unicode cross-reference or shape-derived alias is introduced.
const glyphs = new Set(targetedForms.flatMap(({ form }) => [form.character, ...form.aliases]));
const occurrences = new Map([...glyphs].map(glyph => [glyph, []]));
const rejected = [];
const inputs = [];
let scanned = 0, candidates = 0, validParents = 0;
for (const name of readdirSync(resolve(root, 'public/data/character-enrichment')).filter(name => /^[0-9a-f]+\.json$/.test(name)).sort()) {
  scanned++;
  if (scanned % 1000 === 0) console.error(`Scanned ${scanned} enrichment files; ${validParents} bound, named parents.`);
  const path = `public/data/character-enrichment/${name}`;
  const bytes = read(path), envelope = JSON.parse(bytes);
  if (envelope.format !== 'mandarin-character-enrichment' || envelope.schemaVersion !== 1 ||
    [...envelope.character].length !== 1 || `${envelope.character.codePointAt(0).toString(16)}.json` !== name) throw new Error(`Invalid enrichment envelope: ${path}`);
  if (!visibleCharacters.has(envelope.character)) continue;
  const groups = envelope.record.mapping.groups.filter(group => glyphs.has(group.glyph));
  if (!groups.length) continue;
  candidates++;
  inputs.push([path, hashEnrichment(bytes)]);
  let geometry;
  try { geometry = await loadStrokeGeometry(envelope.character); }
  catch { rejected.push({ parent: envelope.character, reason: 'geometry-unavailable' }); continue; }
  const tree = glyphDecomposition(envelope.character).decomposition?.root;
  if (!await validateEnrichment(envelope.record, tree, geometry)) {
    rejected.push({ parent: envelope.character, reason: 'current-tree-or-geometry-binding-failed' }); continue;
  }
  const names = await strokeNames(envelope.character);
  if (!names || names.length !== geometry.data.strokes.length) {
    rejected.push({ parent: envelope.character, reason: 'source-name-sequence-absent-or-count-mismatched' }); continue;
  }
  const own = radicalStrokes(envelope.character);
  const cnchar = own ? null : await cncharStrokeNames(envelope.character);
  const source = own?.source ?? (cnchar ? 'cnchar-order (shared exact-name adapter)' : 'stroke-name supplement');
  validParents++;
  for (const group of groups) {
    const selected = group.strokeIndices.map(index => names[index]);
    const context = occurrenceContext(tree, envelope.character, group.path);
    const radical = context ? contextualRadical(group.glyph, context.position, context.owner) : null;
    occurrences.get(group.glyph).push({ parent: envelope.character, path: group.path,
      strokeIndices: group.strokeIndices, names: selected.map(item => item.name), source,
      uncertain: selected.some(item => item.estimated || item.provisional || item.ambiguous),
      geometrySha256: geometry.checksum, treeSha256: envelope.record.bindings.treeChecksum,
      standaloneFit: group.standaloneFit, standaloneReuseAllowed: group.standaloneReuseAllowed,
      context: radical?.form ? { ...radical.form, basis: radical.basis } : null });
  }
}
const options = name => name.split(/\s*[\/|]\s*/).filter(Boolean);
const agrees = (a, b) => a.length === b.length && a.every((name, i) => options(name).some(option => options(b[i]).includes(option)));
const records = [];
for (const { family, form } of forms) {
  const scoped = isTarget(form);
  const expected = form.record.strokes.map(stroke => stroke.name);
  let geometry = null, labels = [], basicLabels = [], directNames = null;
  try {
    const loaded = await loadStrokeGeometry(form.character);
    geometry = { sha256: loaded.checksum, strokeCount: loaded.data.strokes.length };
    const practice = practiceStrokeNames(form.record, geometry.strokeCount);
    directNames = practice?.strokes ?? await strokeNames(form.character, form);
    labels = strokeLabelsForGeometry(loaded.data, directNames);
    basicLabels = strokeLabelsForGeometry(loaded.data, null);
  } catch { /* Missing outlines remain unavailable, never synthesized. */ }
  const decision = decisionByKey.get(form.key);
  if (scoped && (!decision || decision.family !== family || decision.glyph !== form.character || decision.expectedSource !== form.record.source || decision.expectedStatus !== form.record.status ||
    JSON.stringify(decision.expectedNames) !== JSON.stringify(expected))) throw new Error(`Stale variant decision: ${form.key}`);
  const candidates = occurrences.get(form.character) ?? [];
  const familyExcluded = candidates.filter(item => item.context && item.context.family !== family);
  const all = candidates.filter(item => !item.context || item.context.family === family);
  const aliasComparisons = [...new Set(form.aliases)].filter(glyph => glyph !== form.character)
    .flatMap(mappedGlyph => (occurrences.get(mappedGlyph) ?? []).map(item => ({ mappedGlyph, ...item })));
  const sameCount = all.filter(item => item.names.length === expected.length && expected.length > 0);
  const groups = new Map();
  for (const occurrence of all) {
    const key = JSON.stringify([occurrence.names, occurrence.source, occurrence.uncertain]);
    const group = groups.get(key) ?? { names: occurrence.names, source: occurrence.source,
      uncertain: occurrence.uncertain, count: 0, agrees: agrees(expected, occurrence.names), examples: [] };
    group.count++;
    if (group.examples.length < 6) group.examples.push(occurrence.parent);
    groups.set(key, group);
  }
  const matching = sameCount.filter(item => agrees(expected, item.names));
  const disposition = !scoped ? 'inventory-control' : !expected.length ? 'no-recorded-sequence' : !geometry ? 'outline-unavailable'
    : geometry.strokeCount !== expected.length ? 'outline-count-mismatch'
    : !sameCount.length ? 'no-exact-mapped-comparison' : matching.length === sameCount.length ? 'all-comparable-occurrences-agree'
    : matching.length ? 'contextual-or-source-differences' : 'no-comparable-occurrence-agrees';
  records.push({ family, formKey: form.key, glyph: form.character, formKind: form.formKind, target: scoped,
    characterTabEntry: visibleCharacters.has(form.character), status: form.record.status, source: form.record.source,
    names: expected, declaredStrokeCount: form.strokeCount, geometry, disposition,
    review: scoped ? { decision: decision.decision, note: decision.note, references: decision.references ?? [] } : null,
    fallback: { pathCount: labels.length, estimatedCount: labels.filter(label => label.estimated).length,
      allPathsNamed: geometry ? labels.length === geometry.strokeCount && labels.every(label => label.name && label.pinyin) : null,
      basicFallbackAllPathsNamed: geometry ? basicLabels.length === geometry.strokeCount && basicLabels.every(label => label.name && label.pinyin && label.estimated) : null },
    comparison: { occurrenceCount: all.length, countMatched: sameCount.length, agreeing: matching.length,
      countMismatched: all.length - sameCount.length, uncertain: all.filter(item => item.uncertain).length,
      sequences: [...groups.values()].sort((a, b) => b.count - a.count), occurrences: all,
      excludedOtherFamily: familyExcluded, recordedAliasComparisons: aliasComparisons } });
}
const counts = items => Object.fromEntries([...new Set(items)].sort().map(key => [key, items.filter(value => value === key).length]));
const targets = records.filter(record => record.target);
const audit = { schemaVersion: 1,
  scope: 'All family-qualified radical forms inventoried; variants and forms absent from the Characters tab are the active review targets. Ordinary component-only records are not included.',
  policy: 'Exact identity, current tree/raw geometry and complete parent name count are required. Occurrences are comparison evidence only; no parent-name transfer, majority approval or longer-name validation.',
  inputBindings: { nativeSha256: hash(read('public/data/radical-strokes.json').toString('utf8').replace(/\r\n/g, '\n')),
    reviewSha256: hash(read('importer/data/stroke-names/radical-form-review/review.json')),
    decisionsSha256: hash(read('importer/data/stroke-names/radical-form-review/variant-decisions.json')),
    treesSha256: hash(JSON.stringify(currentCatalog.trees)),
    supplementsSha256: hash(read('public/data/stroke-names/supplements.json')), enrichment: inputs },
  statistics: { families: native.families.length, forms: records.length, variants: records.filter(row => row.formKind === 'variant').length,
    targets: targets.length, targetedNonCharacterForms: targets.filter(row => !row.characterTabEntry).length,
    scannedEnrichmentFiles: scanned, candidateParents: candidates, validNamedParents: validParents, rejectedParents: rejected.length,
    dispositions: counts(targets.map(row => row.disposition)), statuses: counts(targets.map(row => row.status)),
    decisions: counts(targets.map(row => row.review.decision)),
    targetOccurrences: targets.reduce((n, row) => n + row.comparison.occurrences.length, 0),
    variantsWithOutlines: targets.filter(row => row.geometry).length,
    fallbackFailures: targets.filter(row => row.geometry && (!row.fallback.allPathsNamed || !row.fallback.basicFallbackAllPathsNamed)).length },
  rejectedParents: rejected, records };
if (audit.statistics.fallbackFailures) throw new Error('A drawn radical stroke has no fallback name');
const rows = targets.map(row => `| ${row.glyph} | ${row.formKey} | ${row.status} | ${row.names.join(' · ') || '—'} | ${row.comparison.agreeing}/${row.comparison.countMatched} | ${row.review.decision} |`);
const held = targets.filter(row => row.review.decision !== 'retain-recorded-source').map(row => `- **${row.glyph} (${row.formKey})**: ${row.review.note}`);
const differences = targets.filter(row => row.disposition === 'contextual-or-source-differences' && row.review.decision === 'retain-recorded-source')
  .map(row => `- **${row.glyph} (${row.formKey})**: ${row.review.note}`);
const markdown = `# Radical-variant stroke audit

All **68 radical variants** were reviewed, including **50 forms absent from the
Characters tab**. All **303 exact family selections / 214 families** are inventoried;
the other selections are inventory controls, not newly certified records. Ordinary
component-only records remain outside this phase.

The audit scanned **${scanned} enrichment files**, finding ${candidates} candidate
character parents. **${validParents}** passed the current tree/raw geometry binding
and complete name-count gates; **${rejected.length}** were excluded. It retains
**${audit.statistics.targetOccurrences} exact-glyph occurrences** for comparison,
with accepted source alternatives and uncertainty flags preserved. A valid checksum
binds a mapping to a data version; it does not prove that the mapped indices identify
the intended component. No parent names or mappings are changed by this audit.

## Applied results

- **⻗ (173-1)**: strokes 5–8 are now **点**, replacing four 横 labels. Its full
  sequence is **横 · 点 · 横钩 · 竖 · 点 · 点 · 点 · 点**. Handwriting references
  explicitly name the inner marks as dots, independently of parent-character votes.
- **歺 (78-1), 牜 (93-2), 訁 (149-2)**: explicit exact-form references validate
  their existing names. Their labels are unchanged; status is now source-reviewed
  rather than derived. These are source reviews, not official certifications or
  new owner approvals.
- Previous **丬, 馬, 冖** corrections and the separately owner-reviewed **辶** remain.
  Across both radical passes this is **4 source-corrected forms / 10 changed name
  positions**, plus the earlier owner correction of **辶 / 2 positions**.

The **${audit.statistics.variantsWithOutlines} variants with installed outlines** all keep names for every drawn path.
The shared basic fallback was also exercised with all source names absent for
each of those ${audit.statistics.variantsWithOutlines}: **${audit.statistics.fallbackFailures} failures**. Three forms have
no installed exact outline: **⺁, ⺧, 𧢲**. No substitute paths were introduced.

## Remaining source gaps and retained differences

**Three derived sequences remain unverified: 尣, 罓, ⺳.** 孑 keeps its recorded
slash alternatives. 𧢲 has no recorded sequence; exact references report eight
strokes against the supplied family input's seven. Its count/identity conflict is
held explicitly ([Ministry exact variant](https://dict.variants.moe.edu.tw/dictView.jsp?ID=41296),
[Han Dian](https://zdic.net/hans/%F0%A7%A2%B2)), with no transfer from 角. The two other missing outlines retain
their already recorded names but cannot be animated without exact geometry.

Retained labels are not counted as newly source-validated names. Agreement counts
in the inventory are compatibility evidence, never a majority rule. Different
regional orders, component transformations and fine/broad stroke terminology do
not establish a universal replacement. Name length is never validation.

${held.join('\n\n')}

Other contextual/mapping findings:

${differences.join('\n\n')}

In particular, the shared resolver assigns **${records.find(row => row.formKey === '170-1').comparison.excludedOtherFamily.length}
阝 occurrences to another family**; they are excluded from the #170 comparison.
Recorded alias occurrences are kept separately in JSON and never treated as exact
code-point matches. No new shape, IDS or Unicode-cross-reference identity is inferred.

## Full variant inventory

“Agree/compared” counts exact-code-point occurrences with the same stroke count;
it allows an explicitly recorded slash alternative. Uncertain parent versions are
flagged separately in JSON. No mapped comparison is not a missing recorded name.

| Form | Family/form key | Native status | Current names | Agree/compared | Review decision |
| --- | --- | --- | --- | --- | --- |
${rows.join('\n')}

## Evidence, consumers and reproduction

The [source reviews](../importer/data/stroke-names/radical-form-review/review.json)
retain published naming facts, URLs, previous sequences and exact raw geometry
checksums. [All 68 decisions](../importer/data/stroke-names/radical-form-review/variant-decisions.json)
are separately identity/name-bound. The [JSON audit](radical-variant-audit.json)
contains current bindings, every comparison and every excluded parent.

The rain-top teaching reference is archived locally with a raw checksum in
[additional materials](../importer/data/stroke-names/radical-form-review/additional-materials.json).
The association draft's download returned HTTP 504; indexed naming facts are
retained, without claiming archived bytes or official national-standard status.
The [previous radical review](radical-stroke-name-review.md) and
[frontend handover](stroke-names-frontend-handover.md) document runtime priority.

Generate with \`node scripts/audit-radical-variants.mjs --write\`; use \`--check\`
to compare both audit outputs. Add \`--verify-raw\` to require the additional
downloaded PDF and verify its original bytes. Normal checks use committed naming
facts and exact local geometry. The audit never writes runtime names; use
\`node scripts/run-radical-strokes.mjs\` for the separately guarded native import.
No frontend workflow or ordinary component record was changed.
`;
if (process.argv.includes('--verify-raw')) for (const resource of json('importer/data/stroke-names/radical-form-review/additional-materials.json').resources) {
  if (resource.status !== 'downloaded') continue;
  const bytes = read(resource.path);
  if (bytes.length !== resource.bytes || hash(bytes) !== resource.sha256) throw new Error(`Changed review archive: ${resource.path}`);
}
for (const [output, encoded] of [['reports/radical-variant-audit.json', JSON.stringify(audit, null, 2) + '\n'], ['reports/radical-variant-audit.md', markdown]]) {
  if (process.argv.includes('--check')) {
    if (read(output).toString('utf8').replace(/\r\n/g, '\n') !== encoded) throw new Error(`${output} is stale`);
  } else if (process.argv.includes('--write')) writeFileSync(resolve(root, output), encoded);
  else throw new Error('Use --write or --check');
}
console.log(JSON.stringify(audit.statistics));
