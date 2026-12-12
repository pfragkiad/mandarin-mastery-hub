/** Validate every current graphical part/parent case through the actual browser adapters.
 *
 * Inputs: current catalogue, indexes, approved export, source shards and a temporary
 * checksum-pinned Hanzi Writer 2.0.1 cache. Outputs are audit reports only. No source,
 * approval, runtime sidecar, lexical field or geometry is changed. Counts describe
 * current software classifications, not scholarly verification of historical claims.
 *
 * node scripts/validate-graphical-variants.mjs --geometry-dir <cache> --write|--check
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createJiti } from 'jiti';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const geometryAt = args.indexOf('--geometry-dir');
const mode = args.includes('--write') ? 'write' : args.includes('--check') ? 'check' : null;
if (geometryAt < 0 || !args[geometryAt + 1] || !mode || args.includes('--write') && args.includes('--check')) {
  throw new Error('Usage: node scripts/validate-graphical-variants.mjs --geometry-dir <cache> --write|--check');
}
const geometryDir = path.resolve(args[geometryAt + 1]);
const read = file => readFileSync(path.join(root, file));
const json = file => JSON.parse(read(file).toString('utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const canonicalBinding = file => ({ file, sha256: sha(Buffer.from(read(file).toString('utf8').replaceAll('\r\n', '\n'), 'utf8')), checksumPolicy: 'LF-normalized-UTF8' });
const geometryManifest = JSON.parse(readFileSync(path.join(geometryDir, 'manifest.json'), 'utf8'));
const geometryArchiveSha = '72baf3d82b114e60d6e40ea05f24d2262a05cd39d544e2f322ba2fceb7beff15';
if (geometryManifest.archiveSha256 !== geometryArchiveSha || geometryManifest.version !== '2.0.1') throw new Error('Unpinned Hanzi Writer cache');
const requested = new Set();
const fetchFailures = [];
// Serve the original public bytes so all real schema, translation, shard, geometry
// and occurrence checks run. Unexpected requests fail; no fabricated data is served.
globalThis.fetch = async input => {
  const url = String(input);
  requested.add(url);
  let bytes;
  const geometryMatch = /^\/data\/hanzi-writer-data\/([a-f0-9]+)\.json$/.exec(url);
  if (geometryMatch) {
    const glyph = String.fromCodePoint(parseInt(geometryMatch[1], 16));
    const entry = geometryManifest.files[glyph];
    if (!entry) {
      if (!geometryManifest.missingFromPackage.includes(glyph)) throw new Error(`Geometry cache did not audit ${glyph}`);
      fetchFailures.push({ url, status: 404 }); return new Response(null, { status: 404 });
    }
    bytes = readFileSync(path.join(geometryDir, entry.file));
    if (sha(bytes) !== entry.sha256) throw new Error(`Stale cached geometry for ${glyph}`);
  } else if (url.startsWith('/data/')) {
    const file = path.resolve(root, `public${url}`);
    if (!file.startsWith(path.join(root, 'public', 'data') + path.sep)) throw new Error('Outside public data');
    try { bytes = readFileSync(file); }
    catch { fetchFailures.push({ url, status: 404 }); return new Response(null, { status: 404 }); }
  } else {
    throw new Error(`Unexpected external request: ${url}`);
  }
  return new Response(bytes);
};
const jiti = createJiti(import.meta.url, { alias: { '@': path.join(root, 'src') }, fsCache: false });
const load = file => jiti.import(path.join(root, 'src/lib', file));
const { hydrateCatalog, catalog } = await load('catalog-store.ts');
const metadata = json('public/data/catalog.json');
hydrateCatalog({ ...metadata, ...json('public/data/characters.json'), ...json('public/data/components.json'), ...json('public/data/radicals.json') },
  json('public/data/radical-identities.json'), json('public/data/radical-strokes.json'), json('public/data/strokes.json'));
const { libraryEntries, glyphScript } = await load('character-library.ts');
const { isExcludedGraphicalCodePoint } = await load('babelstone-components.ts');
const { loadRecord, resolveEnrichment, treeChecksum, visibleGSourceDecompositions } = await load('character-enrichment.ts');
const { graphicalRelationships, loadGraphicalRelationships } = await load('graphical-relationships.ts');
const { structuralRadicalAt, occurrenceForm, combinedReasonParent, standInOccurrence, approvedForms, etymologyEvidence } = await load('graphical-combined-forms.ts');
const { resolveEtymology, inheritableCounterpart } = await load('etymology.ts');
const { contextualRadical, occurrenceContext, declaredRadicalHeading } = await load('radical-context.ts');
const known = new Set(['Characters', 'Components', 'Radicals', 'Strokes'].flatMap(kind => libraryEntries(kind).map(e => e.hanzi)));
for (const family of catalog.radicalStrokes.families) for (const form of family.forms) known.add(form.character);
const characterIds = new Set(libraryEntries('Characters').map(e => e.hanzi));
const numbered = json('src/data/babelstone-components.json').components;
const parts = [];
for (const [number, chars] of Object.entries(json('public/data/character-enrichment/babelstone-parents.json'))) {
  if (chars && numbered[number]) parts.push({ id: `BabelStone:${number}`, token: `{${number}}`, kind: 'babelstone', parents: [...chars] });
}
for (const [glyph, chars] of Object.entries(json('public/data/character-enrichment/g-source-parents.json'))) {
  if (chars && [...glyph].length === 1 && !known.has(glyph) && !isExcludedGraphicalCodePoint(glyph.codePointAt(0))) {
    parts.push({ id: `Unicode:${glyph.codePointAt(0).toString(16).toUpperCase()}`, token: glyph, kind: 'unicode', parents: [...chars] });
  }
}
parts.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
const runtimeRows = await loadGraphicalRelationships();
const approvals = new Map();
const invalidApprovals = [];
for (const part of parts) {
  const verified = await graphicalRelationships({ partId: part.id });
  const current = [];
  for (const row of verified) {
    const liveChecksum = await treeChecksum(catalog.trees[row.parent.glyph]);
    if (liveChecksum !== row.treeChecksum) invalidApprovals.push({ id: row.id, reason: 'live-catalogue-tree-checksum-mismatch', recorded: row.treeChecksum, current: liveChecksum });
    else current.push(row);
  }
  approvals.set(part.id, current);
}
const verifiedIds = new Set([...approvals.values()].flat().map(r => r.id));
for (const row of runtimeRows) if (!verifiedIds.has(row.id) && !invalidApprovals.some(i => i.id === row.id)) invalidApprovals.push({ id: row.id, reason: 'runtime-validation-rejected' });
const parentCache = new Map();
async function parentContext(parent) {
  if (!parentCache.has(parent)) parentCache.set(parent, (async () => {
    const tree = catalog.trees[parent];
    const record = await loadRecord(parent);
    const liveChecksum = await treeChecksum(tree);
    const bindingCurrent = !!record && liveChecksum === record.bindings.treeChecksum;
    const validated = tree ? await resolveEnrichment(parent, tree) : null;
    const own = await resolveEtymology({ recordId: `Characters:${parent}`, glyph: parent });
    const traditional = inheritableCounterpart(own, glyph => glyphScript(glyph) === 'Traditional');
    const notes = own?.entries.length ? own : traditional ? await resolveEtymology({ recordId: traditional.recordId, glyph: traditional.glyph }) : null;
    return { tree, record, liveChecksum, bindingCurrent, validated, notes, ownStatus: own?.status ?? null };
  })());
  return parentCache.get(parent);
}
function leafPaths(node, token, at = []) {
  return node.children?.length ? node.children.flatMap((child, i) => leafPaths(child, token, [...at, i])) : node.glyph === token ? [at] : [];
}
function atPath(node, at) { for (const step of at) node = node?.children?.[step]; return node; }
function docStructureLeg(parent, hanzi, g, at) {
  let h = hanzi, b = g;
  for (const step of at) {
    if (!h || !b || h.glyph !== b.glyph || h.children?.length !== b.children?.length) return null;
    h = h.children?.[step]; b = b.children?.[step];
  }
  if (!h || !b || h.children?.length || b.children?.length) return null;
  const place = occurrenceContext(hanzi, parent, at);
  if (!place) return null;
  const context = contextualRadical(h.glyph, place.position, place.owner);
  const declared = declaredRadicalHeading(parent);
  return declared && context.basis !== 'position' && context.radicals.length === 1 && context.radicals[0].glyph === declared ? declared : null;
}
const count = values => Object.fromEntries([...new Set(values)].sort().map(v => [v, values.filter(x => x === v).length]));
const output = [];
const violations = [];
for (let index = 0; index < parts.length; index++) {
  const part = parts[index];
  const seeds = await approvedForms(part.token);
  const approvedRows = approvals.get(part.id);
  const cases = [];
  for (const parent of part.parents) {
    const context = await parentContext(parent);
    const exactRows = approvedRows.filter(row => row.parent.glyph === parent);
    const derived = await combinedReasonParent(part.token, parent, context.tree);
    const standIn = !exactRows.length && !derived ? await standInOccurrence(part.token, parent) : null;
    const status = exactRows.length ? 'approved' : derived ? derived.basis : standIn ? 'visual-stand-in' : 'unresolved';
    const occurrences = [];
    for (const alternative of visibleGSourceDecompositions(context.validated)) {
      if (!alternative.tree) continue;
      for (const at of leafPaths(alternative.tree, part.token)) {
        const exact = exactRows.filter(row => row.expression === alternative.expression && row.qualifiers === alternative.qualifiers && JSON.stringify(row.path) === JSON.stringify(at));
        const currentLeg = structuralRadicalAt(parent, context.tree, alternative.tree, at);
        const requiredLeg = docStructureLeg(parent, context.tree, alternative.tree, at);
        const result = await occurrenceForm(part.token, parent, currentLeg, alternative.tree);
        const eligibleByDocumentedStrongest = requiredLeg ? await etymologyEvidence(parent, requiredLeg) : null;
        const differences = [];
        if (currentLeg && currentLeg !== declaredRadicalHeading(parent)) differences.push('structure-leg-uses-nested-owner-radical');
        if (!currentLeg && requiredLeg && eligibleByDocumentedStrongest) differences.push('canonical-radical-not-accepted-by-current-combined-gate');
        if (differences.length) violations.push({ partId: part.id, parent, path: at, expression: alternative.expression, qualifiers: alternative.qualifiers,
          currentLeg, requiredLeg, eligibleByDocumentedStrongest, differences });
        occurrences.push({ path: at, expression: alternative.expression, qualifiers: alternative.qualifiers,
          treeChecksum: context.liveChecksum, approvedIds: exact.map(r => r.id), currentRuleResult: result,
          currentStructureLeg: currentLeg, documentedStructureLeg: requiredLeg,
          documentedStrongestEvidence: eligibleByDocumentedStrongest, ruleDifferences: differences });
      }
    }
    const applicable = context.notes?.entries ?? [];
    const targetMentions = [];
    for (const form of seeds) targetMentions.push({ form, evidence: await etymologyEvidence(parent, form) });
    const reason = status !== 'unresolved' ? null : !context.tree ? 'no-recorded-hanzi-tree'
      : !context.bindingCurrent ? 'no-current-tree-bound-source'
      : !context.validated ? 'geometry-or-occurrence-binding-not-validated'
        : !occurrences.length ? 'indexed-token-not-a-parsed-visible-direct-G-leaf'
          : !seeds.length ? 'no-approved-target-seed-and-combined-rule-did-not-identify'
            : targetMentions.filter(t => t.evidence).length > 1 ? 'ambiguous-eligible-etymology-forms'
              : applicable.length ? 'notes-exist-but-no-eligible-unique-identification'
                : context.ownStatus === null ? 'etymology-lookup-not-available-or-record-not-routed'
                  : 'no-applicable-notes-and-no-supported-radical-slot';
    cases.push({ parent, visibleCharactersRecord: characterIds.has(parent), status, unresolvedReason: reason,
      approvedIds: exactRows.map(r => r.id), derived, standIn,
      dictionaryRadical: declaredRadicalHeading(parent) ?? null,
      sourceBinding: { recordedHanziTreePresent: !!context.tree, treeCurrent: context.bindingCurrent, geometryAndOccurrenceMappingValid: !!context.validated,
        liveTreeChecksum: context.liveChecksum, recordedTreeChecksum: context.record?.bindings.treeChecksum ?? null },
      applicableEtymology: { ownStatus: context.ownStatus, headword: context.notes?.glyph ?? null,
        preferredSource: applicable.some(e => e.sourceId === 'howell') ? 'howell' : applicable.some(e => e.sourceId === 'shuowen') ? 'shuowen' : null,
        entries: applicable.map(e => ({ id: e.id, sourceId: e.sourceId, sourceTextSha256: sha(Buffer.from(e.text, 'utf8')) })) },
      seedTargetEvidence: targetMentions, occurrences });
  }
  const statuses = cases.map(c => c.status);
  output.push({ ...part, approvedTargetSeeds: seeds, explicitlyApproved: !!approvedRows.length,
    hasIdentifiedParent: cases.some(c => ['approved', 'combined', 'etymology', 'radical'].includes(c.status)),
    allVisibleParentsClassified: cases.filter(c => c.visibleCharactersRecord).length > 0 && cases.filter(c => c.visibleCharactersRecord).every(c => c.status !== 'unresolved'),
    caseCounts: count(statuses), cases });
  if ((index + 1) % 50 === 0) process.stdout.write(`Validated ${index + 1}/${parts.length} components\n`);
}
const cases = output.flatMap(part => part.cases.map(c => ({ partId: part.id, ...c })));
const visibleCases = cases.filter(c => c.visibleCharactersRecord);
const evaluatedParents = await Promise.all(parentCache.values());
const summary = {
  components: parts.length, byKind: count(parts.map(p => p.kind)), indexedPartParentCases: cases.length,
  visibleCharacterPartParentCases: visibleCases.length, approvedOccurrenceRows: runtimeRows.length,
  verifiedApprovedOccurrenceRows: verifiedIds.size, invalidApprovalRows: invalidApprovals.length,
  componentsWithExplicitApprovals: output.filter(p => p.explicitlyApproved).length,
  componentsWithAnyIdentifiedParent: output.filter(p => p.hasIdentifiedParent).length,
  identifiedComponentsByKind: count(output.filter(p => p.hasIdentifiedParent).map(p => p.kind)),
  componentsWithOnlyUnresolvedCases: output.filter(p => p.cases.every(c => c.status === 'unresolved')).length,
  componentsWithAnyStandIn: output.filter(p => p.cases.some(c => c.status === 'visual-stand-in')).length,
  componentsWithNoExplicitApprovals: output.filter(p => !p.explicitlyApproved).length,
  fullyClassifiedComponentsWithVisibleParents: output.filter(p => p.allVisibleParentsClassified).length,
  currentRuntimeCaseCounts: count(cases.map(c => c.status)), visibleRuntimeCaseCounts: count(visibleCases.map(c => c.status)),
  unresolvedReasons: count(cases.filter(c => c.status === 'unresolved').map(c => c.unresolvedReason)),
  documentedRuleDifferenceOccurrences: violations.length,
  documentedRuleDifferenceComponents: new Set(violations.map(v => v.partId)).size,
  geometryParentFilesPresent: Object.keys(geometryManifest.files).filter(g => parentCache.has(g)).length,
  parentsWithValidatedEnrichment: evaluatedParents.filter(c => c.validated).length,
  parentsWithoutRecordedHanziTree: evaluatedParents.filter(c => !c.tree).length,
  fetchedSourceUrls: requested.size, missingSourceResponses: fetchFailures.length,
};
const inputs = ['importer/data/components/STRUCTURAL_VARIANTS.md', 'public/data/catalog.json', 'public/data/characters.json',
  'public/data/components.json', 'public/data/radicals.json', 'public/data/strokes.json', 'public/data/radical-identities.json',
  'public/data/radical-strokes.json', 'public/data/graphical-relationships.json', 'public/data/etymology/index.json',
  'public/data/character-enrichment/g-source-parents.json', 'public/data/character-enrichment/babelstone-parents.json',
  'src/lib/graphical-combined-forms.ts', 'src/lib/graphical-relationships.ts', 'src/lib/etymology.ts',
  'src/lib/radical-context.ts', 'src/lib/character-library.ts', 'scripts/validate-graphical-variants.mjs'].map(canonicalBinding);
const report = { schemaVersion: 1, scope: 'Every current browser-index component and parent, evaluated using actual runtime adapters against local pinned source bytes.',
  policy: 'Audit only; no approvals or runtime records written. Counts are current software outcomes. Rule discrepancies remain unapproved findings; not verified modern etymology.',
  geometrySource: { version: '2.0.1', archiveSha256: geometryArchiveSha, sourceUrl: geometryManifest.sourceUrl },
  inputs, summary, invalidApprovals, ruleDifferences: violations, fetchFailures, components: output };
const lines = ['# Structural variant validation across the full catalogue', '',
  'Generated by `node scripts/validate-graphical-variants.mjs --geometry-dir <pinned-cache> --write`; verify with `--check`.', '',
  `Evaluated all **${summary.components} components** (${summary.byKind.babelstone} numbered, ${summary.byKind.unicode} Unicode) across **${cases.length} indexed part/parent cases**. Both current tree and geometry/occurrence bindings were checked using the repository-pinned Hanzi Writer Data 2.0.1 bytes.`, '',
  'These are classifications produced by the current implementation, not scholarly validation of historical interpretations. The original source-screening queue is separate and never supplies runtime approvals.', '',
  '| Coverage | Components |', '| --- | ---: |',
  `| Explicit owner approvals | ${summary.componentsWithExplicitApprovals} |`,
  `| At least one approved or rule-identified parent | ${summary.componentsWithAnyIdentifiedParent} |`,
  `| No explicit owner approval | ${summary.componentsWithNoExplicitApprovals} |`,
  `| Every indexed case unresolved | ${summary.componentsWithOnlyUnresolvedCases} |`,
  `| At least one visual stand-in case | ${summary.componentsWithAnyStandIn} |`, '',
  `The ${runtimeRows.length} exported approval occurrences cover ${summary.componentsWithExplicitApprovals} distinct parts. ${verifiedIds.size} pass runtime checks and the independent live-tree checksum check; ${invalidApprovals.length} fail.`, '',
  `All ${parts.length} parts have been evaluated under STRUCTURAL_VARIANTS.md. Source-screening entries in the older offline review are separate from occurrence identification. Rule-based evidence identifies ${summary.componentsWithAnyIdentifiedParent - summary.componentsWithExplicitApprovals} additional components beyond the approval batch, without creating approvals.`, '',
  '## Current runtime classifications', '', '| Classification | All indexed cases | Visible Characters cases |', '| --- | ---: | ---: |'];
for (const status of [...new Set(cases.map(c => c.status))].sort()) lines.push(`| ${status} | ${summary.currentRuntimeCaseCounts[status] ?? 0} | ${summary.visibleRuntimeCaseCounts[status] ?? 0} |`);
lines.push('', 'Categories above are mutually exclusive per part/parent case, taking approval first, then the current rule result, then stand-in, then unresolved. Exact expression/qualifier/path occurrences are retained separately in the JSON; no evidence or identity is collapsed into a global alias.', '',
  '## Unresolved cases', '', '| Reason | Cases |', '| --- | ---: |');
for (const [reason, n] of Object.entries(summary.unresolvedReasons)) lines.push(`| ${reason} | ${n} |`);
lines.push('', '## Differences from the documented combined rule', '',
  `The independent structure-leg comparison found **${violations.length} occurrence discrepancies across ${summary.documentedRuleDifferenceComponents} parts**. It accepts a canonical radical at an exactly aligned slot and requires the selected form to match the parent character’s declared radical, rather than a nested component owner’s. Etymology is still read through the current Howell-first shared adapter; these results are review findings, never added approvals.`, '',
  'Regression tests cover canonical radical acceptance, the parent radical requirement, current-tree approval binding, failed versus absent etymology lookup, and exact-path Hanzi pointers/stand-in suppression. This full-data run independently compares the structure leg; it does not simulate transient source failures or replace source-bound historical review. Missing Hanzi trees remain absent data, not geometry errors.', '',
  '| Part | Parent | Path | Current structure leg | Documented structure leg | Difference |', '| --- | --- | --- | --- | --- | --- |');
for (const row of violations) lines.push(`| ${row.partId} | ${row.parent} | ${row.path.join('.')} | ${row.currentLeg ?? '—'} | ${row.requiredLeg ?? '—'} | ${row.differences.join(', ')} |`);
lines.push('', '## All components', '', '| Part | Explicit approval | Approved | Combined | Etymology only | Radical only | Stand-in | Unresolved |', '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const p of output) lines.push(`| ${p.id} ${p.token} | ${p.explicitlyApproved ? 'yes' : 'no'} | ${p.caseCounts.approved ?? 0} | ${p.caseCounts.combined ?? 0} | ${p.caseCounts.etymology ?? 0} | ${p.caseCounts.radical ?? 0} | ${p.caseCounts['visual-stand-in'] ?? 0} | ${p.caseCounts.unresolved ?? 0} |`);
lines.push('', 'Full exact cases, source hashes, tree/geometry validity, traditional inheritance, approved target seeds and unresolved reasons are in [the JSON audit](graphical-variant-validation.json). Missing external/source responses remain explicit. No network request is made by this validator; the pinned geometry cache must be supplied. Prepare it with `python scripts/prepare-graphical-validation-cache.py --package <hanzi-writer-data-2.0.1.tgz> --out <temporary-cache> --write`, then supply that directory as `--geometry-dir`.', '');
const outputs = { 'reports/graphical-variant-validation.json': JSON.stringify(report, null, 2) + '\n', 'reports/graphical-variant-validation.md': lines.join('\n') };
for (const [file, text] of Object.entries(outputs)) {
  if (mode === 'write') writeFileSync(path.join(root, file), text, 'utf8');
  else if (!existsSync(path.join(root, file)) || read(file).toString('utf8').replaceAll('\r\n', '\n') !== text) throw new Error(`Out of date: ${file}`);
}
process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
