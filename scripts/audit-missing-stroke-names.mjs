#!/usr/bin/env node
/** Snapshot exact raw/library/family identities and the real current name adapter.
 * Geometry and occurrence mappings are read-only and use the shared validator.
 * This is offline audit input, never a new source of runtime names or approvals. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

const root = new URL('../', import.meta.url);
const output = 'reports/missing-stroke-names-baseline.json';
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path).toString('utf8'));
const hash = data => createHash('sha256').update(data).digest('hex');

export async function buildBaseline() {
  const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
  const load = name => jiti.import(fileURLToPath(new URL(`src/lib/${name}.ts`, root)));
  const { hydrateCatalog } = await load('catalog-store');
  const { hydrateCharacterVariants } = await load('character-variants');
  const { libraryEntries } = await load('character-library');
  const { strokeNames } = await load('stroke-names');
  const { radicalStrokes, practiceStrokeNames } = await load('radical-strokes');
  const { validateEnrichment } = await load('character-enrichment');
  const inputs = ['public/data/catalog.json', 'public/data/characters.json', 'public/data/components.json',
    'public/data/radicals.json', 'public/data/strokes.json', 'public/data/radical-identities.json',
    'public/data/radical-strokes.json', 'public/data/character-variants-v1.4.0.json',
    'public/data/character-meaning-normalizations.json', 'src/data/supplementary-outlines.json',
    'src/lib/catalog-store.ts', 'src/lib/character-library.ts', 'src/lib/glyph-presentation.ts',
    'src/lib/character-enrichment.ts', 'src/lib/radical-identities.ts', 'src/lib/character-variants.ts',
    'src/lib/stroke-names.ts', 'src/lib/radical-strokes.ts', 'src/lib/radical-stroke-supplements.ts',
    'src/components/tutor/writing-practice.tsx'];
  const metadata = json('public/data/catalog.json');
  const sections = Object.fromEntries(['Characters', 'Components', 'Radicals'].map(kind =>
    [kind, json(`public/data/${kind.toLowerCase()}.json`)[kind.toLowerCase()]]));
  const radicalData = json('public/data/radical-strokes.json');
  const supplementary = json('src/data/supplementary-outlines.json');
  hydrateCharacterVariants(json('public/data/character-variants-v1.4.0.json'));
  hydrateCatalog({ ...metadata, ...Object.fromEntries(Object.entries(sections).map(([k, v]) => [k.toLowerCase(), structuredClone(v)])),
    meaningNormalizations: json('public/data/character-meaning-normalizations.json').pairs },
  json('public/data/radical-identities.json'), radicalData, json('public/data/strokes.json'));
  const visible = new Set(Object.keys(sections).flatMap(kind => libraryEntries(kind).map(entry => entry.id)));
  const glyphs = [...new Set([...Object.values(sections).flat().map(row => row[0]),
    ...radicalData.families.flatMap(family => family.forms.map(form => form.character))])].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
  const geometryByGlyph = new Map();
  const results = await Promise.allSettled(glyphs.map(async glyph => {
    const point = glyph.codePointAt(0).toString(16);
    const path = supplementary[glyph]?.file ? `public${supplementary[glyph].file}` : `public/data/hanzi-writer-data/${point}.json`;
    const available = existsSync(new URL(path, root));
    const bytes = available ? read(path) : null;
    const data = available ? JSON.parse(bytes.toString('utf8')) : null;
    const geometry = data ? { path, sha256: hash(bytes), strokeCount: data.strokes.length,
      source: data.source ?? { name: 'Hanzi Writer Data', version: '2.0.1', recordedAs: glyph } } : null;
    if (geometry) geometryByGlyph.set(glyph, { data, checksum: geometry.sha256 });
    const exact = radicalStrokes(glyph);
    const shared = await strokeNames(glyph);
    const names = exact && geometry ? practiceStrokeNames(exact, geometry.strokeCount)?.strokes ?? null : shared;
    const complete = Boolean(names?.length && (!geometry || names.length === geometry.strokeCount));
    const sourceCountMismatch = geometry && exact?.strokes?.length && exact.strokes.length !== geometry.strokeCount;
    const status = sourceCountMismatch || exact?.status === 'count-mismatch' ? 'count-mismatch' : !names?.length ? 'unrecorded' : !complete ? 'count-mismatch'
      : exact?.status === 'derived' ? 'derived-unverified' : exact?.status === 'ambiguous' ? 'recorded-alternatives' : 'recorded';
    const nameRecord = { status, source: exact?.source ?? (shared ? 'cnchar-order 3.2.6 / exact supplement' : null),
      exactFormStatus: exact?.status ?? null, sequence: names?.map(({ name }) => name) ?? null,
      ...(sourceCountMismatch ? { rejectedSourceSequence: exact.strokes.map(stroke => stroke.name) } : {}),
      sharedLookupCount: shared?.length ?? 0 };
    return { glyph, codePoint: `U+${glyph.codePointAt(0).toString(16).toUpperCase()}`, geometry, current: nameRecord };
  }));
  const failures = results.filter(result => result.status === 'rejected');
  if (failures.length) throw new AggregateError(failures.map(result => result.reason), 'Exact glyph baseline failed');
  const findings = results.map(result => result.value);
  const byGlyph = new Map(findings.map(row => [row.glyph, row]));
  const records = Object.entries(sections).flatMap(([kind, rows]) => rows.map((row, rawIndex) => ({
    id: `${kind}:${row[0]}`, kind, rawIndex, recordedRow: row, visible: visible.has(`${kind}:${row[0]}`),
    glyph: row[0], currentStatus: byGlyph.get(row[0]).current.status,
  })));
  const familySelections = radicalData.families.flatMap(family => family.forms.map(form => {
    const geometry = byGlyph.get(form.character)?.geometry;
    const names = geometry ? practiceStrokeNames(form.record, geometry.strokeCount)?.strokes ?? null : form.record.strokes;
    return { auditKey: `family:${family.id}:${form.key}`, family: family.id, heading: family.kangxiHeading, formKey: form.key,
      glyph: form.character, strokeCount: form.strokeCount, sourceStatus: form.record.status, source: form.record.source,
      names: names?.map(({ name }) => name) ?? null, geometryAvailable: Boolean(geometry),
      countMatches: geometry ? Boolean(names?.length === geometry.strokeCount) : null };
  }));
  const targets = findings.filter(row => row.current.status !== 'recorded' || !row.geometry);
  const mappings = await Promise.allSettled(targets.map(async target => {
    const bound = geometryByGlyph.get(target.glyph);
    const path = `public/data/character-enrichment/${target.glyph.codePointAt(0).toString(16)}.json`;
    let occurrenceEvidence = null;
    if (bound && existsSync(new URL(path, root))) {
      const bytes = read(path), envelope = JSON.parse(bytes.toString('utf8'));
      const valid = await validateEnrichment(envelope.record, metadata.trees[target.glyph], bound);
      occurrenceEvidence = { path, sha256: hash(bytes), validated: valid, reviewStatus: envelope.reviewStatus,
        mappingStatus: envelope.record.mapping.status, bindings: envelope.record.bindings,
        groups: valid ? envelope.record.mapping.groups : [],
        unknownStrokeIndices: valid ? envelope.record.mapping.unknownStrokeIndices : null };
    }
    target.occurrenceEvidence = occurrenceEvidence;
    target.recordIds = records.filter(record => record.glyph === target.glyph).map(record => record.id);
    target.familySelections = familySelections.filter(record => record.glyph === target.glyph).map(record => record.auditKey);
  }));
  const mappingFailures = mappings.filter(result => result.status === 'rejected');
  if (mappingFailures.length) throw new AggregateError(mappingFailures.map(result => result.reason), 'Occurrence validation failed');
  const countBy = (rows, key) => Object.fromEntries([...new Set(rows.map(row => row[key]))].sort().map(value =>
    [value, rows.filter(row => row[key] === value).length]));
  assert.equal(records.length, Object.values(sections).reduce((sum, rows) => sum + rows.length, 0));
  return { format: 'missing-stroke-names-baseline', scope: 'Every exact raw Characters/Components/Radicals tuple plus family-qualified form selections; no script or shape substitution.',
    inputs: inputs.map(path => ({ path, sha256: hash(read(path)) })),
    counts: { rawRecords: records.length, kinds: countBy(records, 'kind'), uniqueGlyphs: findings.length,
      currentNameStatus: countBy(findings.map(row => row.current), 'status'),
      geometryAvailable: findings.filter(row => row.geometry).length, targets: targets.length,
      rawRecordsInTargets: records.filter(record => targets.some(row => row.glyph === record.glyph)).length,
      familySelections: familySelections.length },
    records, familySelections, glyphs: findings, targets: targets.map(row => row.glyph) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = await buildBaseline();
  const text = JSON.stringify(result) + '\n';
  if (process.argv.includes('--write')) writeFileSync(new URL(output, root), text);
  else if (process.argv.includes('--check')) assert.equal(read(output).toString('utf8'), text, 'Missing-name baseline is stale');
  else throw new Error('Use --write or --check');
  console.log(JSON.stringify(result.counts, null, 2));
}
