import { z } from 'zod';
import { catalog } from './catalog-store';
import { loadRecord, loadStrokeGeometry, treeChecksum, type BoundGeometry, type CharacterEnrichment } from './character-enrichment';
import type { DecompositionNode } from './character-library';
import { parseIdsTree } from './ids-tree';

// Separate read-only evidence: never an outline source or a practice/scoring input.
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
  sequence: z.array(z.object({ name: z.string().nullable(), recordedName: z.string().nullable(), nameAlignment: z.string(),
    direction: z.string(), start: z.tuple([z.number(), z.number()]).nullable(), end: z.tuple([z.number(), z.number()]).nullable() })),
  parentOccurrences: z.array(occurrenceSchema).min(1),
}).passthrough();
const envelopeSchema = z.object({ format: z.literal('mandarin-inferred-stroke-orders'), schemaVersion: z.literal(1),
  inferredGlyphCount: z.number().int(), recordCount: z.number().int(), glyphs: z.record(z.string(), z.array(z.string())),
  consumerPolicy: z.object({ standaloneGeometry: z.literal(false), scoringAllowed: z.literal(false), validateParentBindings: z.literal(true) }),
  records: z.record(z.string(), inferredOrderSchema),
});
export type InferredStrokeOrder = z.infer<typeof inferredOrderSchema>;
export type InferredOrderQuery = { recordId: string; glyph: string; family?: number | undefined; formKey?: string | undefined };
type ParentEvidence = { tree: DecompositionNode | undefined; geometry: BoundGeometry; enrichment: CharacterEnrichment | null };
let sidecar: Promise<z.infer<typeof envelopeSchema>> | undefined;
function loadSidecar() {
  return sidecar ??= fetch('/data/inferred-stroke-orders.json').then(async response => {
    if (!response.ok) throw new Error('Derived orders unavailable');
    const data = envelopeSchema.parse(await response.json());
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
    return await validateInferredOrder(record, async glyph => {
      const [geometry, enrichment] = await Promise.all([loadStrokeGeometry(glyph), loadRecord(glyph)]);
      return { tree: catalog.trees[glyph], geometry, enrichment };
    }) ? record : null;
  })().catch(() => { validated.delete(key); return null; });
  validated.set(key, pending);
  return pending;
}
/** Presentation-only label change; provenance and generated source bytes stay intact. */
export const derivedDisplayText = (text: string) => text.replaceAll('Derived from character occurrences (unverified)', 'Derived from character occurrences');