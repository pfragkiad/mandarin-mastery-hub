import { existsSync, readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { catalog } from './catalog-store';
import * as evidence from './character-enrichment';
import { sha256, type BoundGeometry, type CharacterEnrichment } from './character-enrichment';
import { inferredEnvelopeSchema, inferredOrderSchema, loadPracticeGeometry, matchesInferredIdentity, validateInferredGeometry, validateInferredOrder, type InferredStrokeOrder } from './inferred-stroke-orders';
import { glyphNotesIndexSchema, glyphNotesView } from './glyph-notes';

beforeAll(() => vi.stubGlobal('crypto', webcrypto));
const exported = JSON.parse(readFileSync('public/data/inferred-stroke-orders.json', 'utf8'));
const order = (): InferredStrokeOrder => inferredOrderSchema.parse(exported.records['Characters:𠂆']);
async function parent(glyph: string) {
  const hex = glyph.codePointAt(0)?.toString(16);
  const bytes = readFileSync(`public/data/hanzi-writer-data/${hex}.json`);
  const geometry: BoundGeometry = { data: JSON.parse(bytes.toString()), checksum: await sha256(new Uint8Array(bytes)) };
  const enrichment: CharacterEnrichment = JSON.parse(readFileSync(`public/data/character-enrichment/${hex}.json`, 'utf8')).record;
  return { tree: catalog.trees[glyph], geometry, enrichment };
}
const parsedConstructionOrders = Object.values(exported.records).map(raw => inferredOrderSchema.parse(raw)).filter(row => row.sourceDerivation);
const constructionOrders = () => parsedConstructionOrders;
const notesIndex = glyphNotesIndexSchema.parse(JSON.parse(readFileSync('public/data/etymology/wiktionary/index.json', 'utf8')));
async function constructionNotes(record: InferredStrokeOrder) {
  const index = notesIndex;
  const file = index.records[record.recordId]!.file;
  const shard = JSON.parse(readFileSync(`public/data/etymology/wiktionary/${file}`, 'utf8'));
  return glyphNotesView(index, { recordId: record.recordId, glyph: record.glyph }, shard.characters[record.glyph]);
}
async function constructionParent(glyph: string) {
  const part = constructionOrders().flatMap(row => row.sourceParts ?? []).find(part => part.parent === glyph)!;
  const bytes = readFileSync(part.geometryFile);
  return { tree: catalog.trees[glyph], geometry: { data: JSON.parse(bytes.toString()), checksum: await sha256(new Uint8Array(bytes)) }, enrichment: null };
}
describe('validated inferred practice geometry', () => {
  it('accepts the schema-v2 native practice policy, not the obsolete read-only policy', () => {
    expect(inferredEnvelopeSchema.safeParse(exported).success).toBe(true);
    expect(inferredEnvelopeSchema.safeParse({ ...exported, schemaVersion: 1 }).success).toBe(false);
    expect(inferredEnvelopeSchema.safeParse({ ...exported, consumerPolicy: { ...exported.consumerPolicy, scoringAllowed: false } }).success).toBe(false);
  });
  it('validates every extracted asset and preserves its supplied paths and medians', async () => {
    for (const raw of Object.values(exported.records)) {
      const record = inferredOrderSchema.parse(raw);
      const bytes = new Uint8Array(readFileSync(`public${record.geometry.file}`));
      const bound = await validateInferredGeometry(record, bytes.buffer);
      const asset = JSON.parse(new TextDecoder().decode(bytes));
      expect(bound.data.strokes).toEqual(asset.strokes);
      expect(bound.data.medians).toEqual(asset.medians);
      expect(bound.data.strokes.length).toBe(record.strokeCount);
    }
  });
  it('rejects changed raw bytes', async () => {
    const record = order();
    const bytes = new TextEncoder().encode(readFileSync(`public${record.geometry.file}`, 'utf8') + ' ');
    await expect(validateInferredGeometry(record, bytes.buffer)).rejects.toThrow('Changed derived geometry');
  });
  it('rejects a wrong source occurrence even when the asset checksum matches', async () => {
    const record = order();
    const asset = JSON.parse(readFileSync(`public${record.geometry.file}`, 'utf8'));
    asset.source.strokeIndices = [1, 2];
    const bytes = new TextEncoder().encode(JSON.stringify(asset));
    record.geometry.sha256 = await sha256(bytes);
    await expect(validateInferredGeometry(record, bytes.buffer)).rejects.toThrow('Invalid derived geometry');
  });
  it('rejects a foreign record identity', async () => {
    const record = order();
    record.recordId = 'Components:𠂆';
    const bytes = new Uint8Array(readFileSync(`public${record.geometry.file}`));
    await expect(validateInferredGeometry(record, bytes.buffer)).rejects.toThrow('Invalid derived geometry');
  });
  it('keeps recorded geometry ahead of the inferred fallback', async () => {
    const geometry = (await parent('反')).geometry;
    const spy = vi.spyOn(evidence, 'loadStrokeGeometry').mockResolvedValueOnce(geometry);
    try { expect(await loadPracticeGeometry('𠂆', { recordId: 'Characters:𠂆', glyph: '𠂆' })).toBe(geometry); }
    finally { spy.mockRestore(); }
  });
  it('never substitutes derived data after a network failure', async () => {
    const spy = vi.spyOn(evidence, 'loadStrokeGeometry').mockRejectedValueOnce(new Error('Network failure'));
    try { await expect(loadPracticeGeometry('𠂆', { recordId: 'Characters:𠂆', glyph: '𠂆' })).rejects.toThrow('Network failure'); }
    finally { spy.mockRestore(); }
  });
  it('parses all exported orders without losing null names or exceptions', () => {
    for (const record of Object.values(exported.records)) expect(inferredOrderSchema.safeParse(record).success).toBe(true);
  });
  it('accepts the complete bound 𠂆 evidence and keeps its two recorded names', async () => {
    const record = order();
    expect(await validateInferredOrder(record, parent)).toBe(true);
    expect(record.sequence.map(stroke => stroke.name)).toEqual(['撇', '撇']);
    expect(record.parentOccurrences.filter(row => row.agreesWithCandidate !== true).map(row => row.parent)).toEqual(['㐆', '戶', '虒']);
  });
  it('never borrows a Characters order for Components or another family', () => {
    expect(matchesInferredIdentity(order(), { recordId: 'Components:𠂆', glyph: '𠂆' })).toBe(false);
    expect(matchesInferredIdentity(order(), { recordId: 'Characters:𠂆', glyph: '𠂆', family: 27, formKey: '27-0' })).toBe(false);
  });
  it('invalidates the whole record when even a conflicting parent geometry changes', async () => {
    expect(await validateInferredOrder(order(), async glyph => { const data = await parent(glyph); return glyph === '戶' ? { ...data, geometry: { ...data.geometry, checksum: '0'.repeat(64) } } : data; })).toBe(false);
  });
  it('rejects a changed tree', async () => {
    expect(await validateInferredOrder(order(), async glyph => ({ ...await parent(glyph), tree: catalog.trees['林'] }))).toBe(false);
  });
  it('rejects unavailable parent enrichment rather than showing a partial inference', async () => {
    expect(await validateInferredOrder(order(), async glyph => ({ ...await parent(glyph), enrichment: null }))).toBe(false);
  });
  it('rejects a changed parent stroke count', async () => {
    expect(await validateInferredOrder(order(), async glyph => { const data = await parent(glyph); return { ...data, geometry: { ...data.geometry, data: { ...data.geometry.data, strokes: [] } } }; })).toBe(false);
  });
  it('rejects missing exact direct-G qualifiers instead of using another region', async () => {
    expect(await validateInferredOrder(order(), async glyph => { const data = await parent(glyph); return { ...data, enrichment: { ...data.enrichment, comparison: { ...data.enrichment.comparison, alternatives: data.enrichment.comparison.alternatives.map(row => ({ ...row, qualifiers: 'changed' })) } } }; })).toBe(false);
  });
  it('rejects a changed target occurrence path', async () => {
    const record = order();
    record.parentOccurrences[0]!.occurrencePath = [99];
    expect(await validateInferredOrder(record, parent)).toBe(false);
  });
  it('does not create names for null source names', () => {
    const record = order();
    record.sequence[0]!.name = null;
    expect(inferredOrderSchema.parse(record).sequence[0]?.name).toBeNull();
  });
  it('validates all source-attested constructions against their exact local entries and original outlines', async () => {
    const records = constructionOrders();
    expect(records).toHaveLength(70);
    for (const record of records) {
      expect(await validateInferredOrder(record, constructionParent, () => constructionNotes(record)), record.glyph).toBe(true);
    }
  });
  it('keeps 冇 removal separate from a direct-G occurrence claim', async () => {
    const record = inferredOrderSchema.parse(exported.records['Characters:冇']);
    expect(record.sourceParts?.[0]?.strokeIndices).toEqual([0, 1, 2, 3]);
    expect(record.parentOccurrences[0]?.directG).toBe(false);
    expect(record.sequence.map(stroke => stroke.name)).toEqual(['横', '撇', '竖', '横折钩']);
    record.parentOccurrences[0]!.directG = true;
    expect(await validateInferredOrder(record, constructionParent, () => constructionNotes(record))).toBe(false);
  });
  it('rejects stale source text, foreign source headwords and unavailable notes', async () => {
    const record = inferredOrderSchema.parse(exported.records['Characters:囍']);
    const notes = (await constructionNotes(record))!;
    expect(await validateInferredOrder(record, constructionParent, async () => null)).toBe(false);
    expect(await validateInferredOrder(record, constructionParent, async () => ({ ...notes, glyph: '喜' }))).toBe(false);
    record.sourceDerivation!.textSha256 = '0'.repeat(64);
    expect(await validateInferredOrder(record, constructionParent, async () => notes)).toBe(false);
  });
  it('rejects changed source indices and original geometry in a repetition', async () => {
    const record = inferredOrderSchema.parse(exported.records['Characters:驫']);
    expect(await validateInferredOrder(record, async glyph => {
      const source = await constructionParent(glyph);
      return { ...source, geometry: { ...source.geometry, checksum: '0'.repeat(64) } };
    }, () => constructionNotes(record))).toBe(false);
    record.sourceParts![0]!.strokeIndices = [0];
    expect(await validateInferredOrder(record, constructionParent, () => constructionNotes(record))).toBe(false);
  });
  it('rejects a changed composition source even with a refreshed asset checksum', async () => {
    const record = inferredOrderSchema.parse(exported.records['Characters:囍']);
    const asset = JSON.parse(readFileSync(`public${record.geometry.file}`, 'utf8'));
    asset.parts[0].parent = '吉';
    const bytes = new TextEncoder().encode(JSON.stringify(asset));
    record.geometry.sha256 = await sha256(bytes);
    await expect(validateInferredGeometry(record, bytes.buffer)).rejects.toThrow('Invalid derived geometry');
  });
  it('loads real source-composed data through the complete missing-outline practice fallback', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      const file = `public${String(input)}`;
      return existsSync(file) ? new Response(new Uint8Array(readFileSync(file)).buffer) : new Response(null, { status: 404 });
    });
    try {
      for (const [glyph, count] of [['冇', 4], ['囍', 24], ['𠆧', 4]] as const) {
        const geometry = await loadPracticeGeometry(glyph, { recordId: `Characters:${glyph}`, glyph });
        expect(geometry.data.strokes).toHaveLength(count);
        expect(geometry.inferredOrder?.sourceDerivation?.sourceId).toBe('wiktionary');
        expect(geometry.inferredOrder?.practice.recallAllowed).toBe(true);
      }
    } finally { fetcher.mockRestore(); }
  });
});
