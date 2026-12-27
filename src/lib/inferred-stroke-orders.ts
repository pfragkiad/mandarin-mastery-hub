import { z } from 'zod';
import { catalog } from './catalog-store';
import { loadRecord, loadStrokeGeometry, sha256, StrokeDataUnavailable, treeChecksum, type BoundGeometry, type CharacterEnrichment } from './character-enrichment';
import type { DecompositionNode } from './character-library';
import { parseIdsTree } from './ids-tree';

// Exact parent-extracted practice forms, kept separate from recorded standalone outlines.
const checksum = z.string().regex(/^[a-f0-9]{64}$/);
const familySchema = z.object({ family: z.number().int(), formKey: z.string() });
const occurrenceSchema = z.object({ parent: z.string(), expression: z.string(), qualifiers: z.string(),
  occurrencePath: z.array(z.number().int().nonnegative()), directG: z.literal(true),
  treeChecksum: checksum, geometryChecksum: checksum, strokeCount: z.number().int().positive(),
  strokeIndices: z.array(z.number().int().nonnegative()).nullable(), boundaryStatus: z.string(),
  agreesWithCandidate: z.union([z.boolean(), z.literal('unclear')]),
  strokeNames: z.array(z.string().nullable()).nullable(), notes: z.array(z.string()),
}).passthrough();
export const inferredOrderSchema = z.object({ recordId: z.string(), recordKind: z.enum(['Characters', 'Components', 'Radicals']),
  glyph: z.string(), familyForms: z.array(familySchema), inferred: z.literal(true),
  status: z.enum(['derived-candidate-single-parent', 'derived-candidate-unanimous', 'derived-candidate-with-exceptions']),
  strokeCount: z.number().int().positive(), inferenceNote: z.string(), limitations: z.array(z.string()),
  geometry: z.object({ file: z.string().regex(/^\/data\/inferred-stroke-outlines\/[a-z0-9-]+\.json$/), sha256: checksum, derived: z.literal(true), checksumMode: z.literal('source-bytes') }),
  practice: z.object({ drawAllowed: z.literal(true), traceAllowed: z.literal(true), recallAllowed: z.literal(true), scoringAllowed: z.literal(true) }),
  sequence: z.array(z.object({ name: z.string().nullable(), recordedName: z.string().nullable(), nameAlignment: z.string(),
    direction: z.string(), start: z.tuple([z.number(), z.number()]).nullable(), end: z.tuple([z.number(), z.number()]).nullable() })),
  parentOccurrences: z.array(occurrenceSchema).min(1),
}).passthrough();
export const inferredEnvelopeSchema = z.object({ format: z.literal('mandarin-inferred-stroke-orders'), schemaVersion: z.literal(2),
  inferredGlyphCount: z.number().int(), recordCount: z.number().int(), glyphs: z.record(z.string(), z.array(z.string())),
  consumerPolicy: z.object({ standaloneGeometry: z.literal(false), parentExtractedGeometry: z.literal(true), traceAllowed: z.literal(true), recallAllowed: z.literal(true), scoringAllowed: z.literal(true), validateParentBindings: z.literal(true) }),
  records: z.record(z.string(), inferredOrderSchema),
});
export type InferredStrokeOrder = z.infer<typeof inferredOrderSchema>;
export type InferredOrderQuery = { recordId: string; glyph: string; family?: number | undefined; formKey?: string | undefined };
type ParentEvidence = { tree: DecompositionNode | undefined; geometry: BoundGeometry; enrichment: CharacterEnrichment | null };
let sidecar: Promise<z.infer<typeof inferredEnvelopeSchema>> | undefined;
function loadSidecar() {
  return sidecar ??= fetch('/data/inferred-stroke-orders.json').then(async response => {
    if (!response.ok) throw new Error('Derived orders unavailable');
    const data = inferredEnvelopeSchema.parse(await response.json());
    if (Object.keys(data.records).length !== data.recordCount || Object.keys(data.glyphs).length !== data.inferredGlyphCount) throw new Error('Invalid derived order counts');
    return data;
  }).catch(error => { sidecar = undefined; throw error; });
}
/** Exact kind and family/form only: the glyph index is not an identity alias. */
export function matchesInferredIdentity(record: InferredStrokeOrder, query: InferredOrderQuery) {
  return record.recordId === query.recordId && record.glyph === query.glyph
    && record.recordId.startsWith(`${record.recordKind}:`)
    && (query.family === undefined && query.formKey === undefined
      ? true : record.familyForms.some(form => form.family === query.family && form.formKey === query.formKey));
}
/** Every included occurrence, including conflicting evidence, must still match. Never
 * drop a changed parent and recompute agreement from the remaining occurrences. */
export async function validateInferredOrder(record: InferredStrokeOrder, getParent: (glyph: string) => Promise<ParentEvidence>): Promise<boolean> {
  if (record.sequence.length !== record.strokeCount || !record.parentOccurrences.length) return false;
  for (const occurrence of record.parentOccurrences) {
    const { tree, geometry, enrichment } = await getParent(occurrence.parent);
    if (!tree || !enrichment || geometry.source?.exact === false
      || geometry.checksum !== occurrence.geometryChecksum || geometry.data.strokes.length !== occurrence.strokeCount
      || await treeChecksum(tree) !== occurrence.treeChecksum
      || enrichment.bindings.treeChecksum !== occurrence.treeChecksum
      || enrichment.bindings.geometryChecksum !== occurrence.geometryChecksum
      || enrichment.bindings.strokeCount !== occurrence.strokeCount) return false;
    const alternative = enrichment.comparison.alternatives.find(item => item.directG && item.expression === occurrence.expression && item.qualifiers === occurrence.qualifiers);
    if (!alternative) return false;
    let node: DecompositionNode | null | undefined = parseIdsTree(alternative.expression);
    for (const index of occurrence.occurrencePath) node = node?.children?.[index];
    if (node?.glyph !== record.glyph || occurrence.strokeIndices?.some((index, i, indices) => index >= occurrence.strokeCount || (i > 0 && index <= (indices[i - 1] ?? -1)))) return false;
  }
  return true;
}
const validated = new Map<string, Promise<InferredStrokeOrder | null>>();
/** Shared browser-safe lazy lookup, invalidated by catalogue hydration/version changes. */
export function loadInferredOrder(query: InferredOrderQuery): Promise<InferredStrokeOrder | null> {
  const key = JSON.stringify([catalog.version, query]);
  const cached = validated.get(key);
  if (cached) return cached;
  const pending = (async () => {
    const data = await loadSidecar();
    const record = data.records[query.recordId];
    if (!record || !data.glyphs[query.glyph]?.includes(query.recordId) || !matchesInferredIdentity(record, query)) return null;
    if (!await validateInferredOrder(record, async glyph => {
      const [geometry, enrichment] = await Promise.all([loadStrokeGeometry(glyph), loadRecord(glyph)]);
      return { tree: catalog.trees[glyph], geometry, enrichment };
    })) return null;
    await loadInferredGeometry(record);
    return record;
  })().catch(() => { validated.delete(key); return null; });
  validated.set(key, pending);
  return pending;
}
const extractedSchema = z.object({ format: z.literal('mandarin-parent-extracted-strokes'), schemaVersion: z.literal(1),
  recordId: z.string(), character: z.string(), derived: z.literal(true),
  strokes: z.array(z.string().min(1)).min(1), medians: z.array(z.array(z.tuple([z.number(), z.number()])).min(2)),
  source: z.object({ parent: z.string(), expression: z.string(), qualifiers: z.string(), occurrencePath: z.array(z.number().int().nonnegative()),
    strokeIndices: z.array(z.number().int().nonnegative()), strokeCount: z.number().int().positive(), treeChecksum: checksum, geometryChecksum: checksum,
    name: z.string(), license: z.string() }),
  transform: z.object({ kind: z.literal('uniform-scale-and-translate'), scale: z.number().positive(), translate: z.tuple([z.number(), z.number()]) }),
});
/** Raw-byte binding and exact selected occurrence are checked before handing real paths to
 * Hanzi Writer. Direction summaries never produce outlines or quiz acceptance. */
export async function validateInferredGeometry(record: InferredStrokeOrder, bytes: ArrayBuffer): Promise<BoundGeometry> {
  if (await sha256(bytes) !== record.geometry.sha256) throw new Error('Changed derived geometry');
  const asset = extractedSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
  const source = asset.source;
  const same = (a: number[], b: number[]) => JSON.stringify(a) === JSON.stringify(b);
  if (asset.recordId !== record.recordId || asset.character !== record.glyph || asset.strokes.length !== record.strokeCount
    || asset.medians.length !== record.strokeCount || source.strokeIndices.length !== record.strokeCount
    || !record.parentOccurrences.some(parent => parent.directG && parent.agreesWithCandidate === true
      && parent.parent === source.parent && parent.expression === source.expression && parent.qualifiers === source.qualifiers
      && parent.treeChecksum === source.treeChecksum && parent.geometryChecksum === source.geometryChecksum
      && parent.strokeCount === source.strokeCount && same(parent.occurrencePath, source.occurrencePath)
      && parent.strokeIndices !== null && same(parent.strokeIndices, source.strokeIndices))) throw new Error('Invalid derived geometry identity or source');
  return { data: { strokes: asset.strokes, medians: asset.medians }, checksum: record.geometry.sha256,
    source: { name: source.name, recordedAs: record.glyph, style: 'Parent-extracted derived practice form', license: source.license, exact: true } };
}
const extracted = new Map<string, Promise<BoundGeometry>>();
export function loadInferredGeometry(record: InferredStrokeOrder): Promise<BoundGeometry> {
  const key = JSON.stringify([record.recordId, record.geometry]);
  const cached = extracted.get(key);
  if (cached) return cached;
  const pending = fetch(record.geometry.file).then(async response => {
    if (!response.ok) throw new Error('Derived geometry unavailable');
    return validateInferredGeometry(record, await response.arrayBuffer());
  }).catch(error => { extracted.delete(key); throw error; });
  extracted.set(key, pending);
  return pending;
}
/** Recorded data wins. Only confirmed missing geometry can activate the exact-record
 * fallback; failed requests and invalid parent evidence never authorize substitution. */
export async function loadPracticeGeometry(character: string, query?: InferredOrderQuery): Promise<BoundGeometry & { inferredOrder?: InferredStrokeOrder }> {
  try { return await loadStrokeGeometry(character); }
  catch (error) {
    if (!(error instanceof StrokeDataUnavailable) || !query || query.glyph !== character) throw error;
    const order = await loadInferredOrder(query);
    if (!order) throw error;
    return { ...await loadInferredGeometry(order), inferredOrder: order };
  }
}
/** Presentation-only label change; provenance and generated source bytes stay intact. */
export const derivedDisplayText = (text: string) => text.replaceAll('Derived from character occurrences (unverified)', 'Derived from character occurrences');