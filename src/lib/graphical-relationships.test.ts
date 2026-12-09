import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { catalog } from './catalog-store';
import { graphicalRelationships, loadGraphicalRelationships, resetGraphicalRelationships, type GraphicalRelationship } from './graphical-relationships';

/** Fixture approval for 𠂇 in 有 → 又, bound to the real current data so the test fails
 *  whenever those bindings move. It is a test fixture only: nothing is approved in the app. */
const sidecar = JSON.parse(readFileSync('public/data/character-enrichment/6709.json', 'utf8'));
const index = JSON.parse(readFileSync('public/data/etymology/index.json', 'utf8'));
const shardFile = index.records['Characters:有'].file as string;
const shard = JSON.parse(readFileSync(`public/data/etymology/${shardFile}`, 'utf8'));
const howell = shard.characters['有'].entries.find((entry: { id: string }) => entry.id === 'howell:6709');
const alternative = sidecar.record.comparison.alternatives.find((item: { directG: boolean; expression: string }) => item.directG && item.expression === '⿸𠂇⺝');
const approved = (): GraphicalRelationship => ({
  id: 'Unicode:20087@有/0>又', partId: 'Unicode:20087', token: '𠂇',
  parent: { glyph: '有', recordId: 'Characters:有' },
  expression: '⿸𠂇⺝', qualifiers: alternative.qualifiers, path: [0], treeChecksum: sidecar.record.bindings.treeChecksum,
  target: { glyph: '又', recordId: 'Characters:又', row: [...catalog.characters.find(row => row[0] === '又')!] as string[] },
  source: { entryId: 'howell:6709', sourceId: 'howell', headword: '有',
    sourceTextSha256: createHash('sha256').update(howell.text).digest('hex'), sourceUrl: howell.sourceUrl },
});
const envelope = (relationships: unknown[], extra: Record<string, unknown> = {}) => ({ format: 'mandarin-graphical-relationships', schemaVersion: 1,
  reviewStatus: 'approved-runtime-export', lexicalInheritanceAllowed: false, approvedRuntimeRelationships: relationships.length, relationships, ...extra });

function serve(payload: unknown) {
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === '/data/graphical-relationships.json') return new Response(JSON.stringify(payload));
    const path = url.startsWith('/data/') ? `public${url}` : null;
    try { return new Response(path ? readFileSync(path) : null, { status: path ? 200 : 404 }); } catch { return new Response(null, { status: 404 }); }
  }));
}
beforeEach(() => resetGraphicalRelationships());
afterEach(() => vi.unstubAllGlobals());

describe('approved graphical relationships', () => {
  it('every shipped approval still matches the live data, and excluded parents stay empty', async () => {
    const shipped = JSON.parse(readFileSync('public/data/graphical-relationships.json', 'utf8'));
    expect(shipped.approvedRuntimeRelationships).toBe(shipped.relationships.length);
    serve(shipped);
    const parts = [...new Set(shipped.relationships.map((row: GraphicalRelationship) => row.partId))] as string[];
    const verified = (await Promise.all(parts.map(partId => graphicalRelationships({ partId })))).flat();
    expect(verified.map(row => row.id).sort()).toEqual(shipped.relationships.map((row: GraphicalRelationship) => row.id).sort());
    // 聽 (𤣩) and 农 (𧘇) were excluded from the owner's first batch.
    expect(verified.some(row => row.parent.glyph === '聽' || row.parent.glyph === '农')).toBe(false);
  });

  it('never reads rows from a file that is not an approved export', async () => {
    serve(envelope([approved()], { reviewStatus: 'no-approved-relationships' }));
    expect(await loadGraphicalRelationships()).toEqual([]);
    resetGraphicalRelationships();
    serve({ reviewStatus: 'unapproved-candidates', candidates: [approved()] });
    expect(await graphicalRelationships({ partId: 'Unicode:20087' })).toEqual([]);
  });

  it('rejects stale approvals when the current catalogue tree changes but the sidecar does not', async () => {
    const original = catalog.trees['有'];
    serve(envelope([approved()]));
    try {
      catalog.trees['有'] = { glyph: '有', position: 'root' };
      expect(await graphicalRelationships({ partId: 'Unicode:20087' })).toEqual([]);
    } finally { catalog.trees['有'] = original!; }
  });

  it('shows an approved link only for its exact part and occurrence, with the target’s own reading', async () => {
    serve(envelope([approved()]));
    const [link] = await graphicalRelationships({ partId: 'Unicode:20087' });
    expect(link?.target.recordId).toBe('Characters:又');
    expect(link?.targetReading).toBe('yòu');
    expect(link?.entry.id).toBe('howell:6709');
    const occurrence = { parent: '有', token: '𠂇', expression: '⿸𠂇⺝', qualifiers: alternative.qualifiers };
    expect(await graphicalRelationships({ ...occurrence, path: [0] })).toHaveLength(1);
    expect(await graphicalRelationships({ ...occurrence, path: [1] })).toEqual([]);
    expect(await graphicalRelationships({ ...occurrence, parent: '右', path: [0] })).toEqual([]);
    expect(await graphicalRelationships({ partId: 'Unicode:2E9D' })).toEqual([]);
  });

  for (const [name, change] of [
    ['tree checksum', (row: GraphicalRelationship) => { row.treeChecksum = '0'.repeat(64); }],
    ['source text hash', (row: GraphicalRelationship) => { row.source.sourceTextSha256 = '0'.repeat(64); }],
    ['qualifiers', (row: GraphicalRelationship) => { row.qualifiers = 'G'; }],
    ['expression', (row: GraphicalRelationship) => { row.expression = '⿸𠂇月'; }],
    ['path', (row: GraphicalRelationship) => { row.path = [1]; }],
    ['token', (row: GraphicalRelationship) => { row.token = '又'; }],
    ['target row', (row: GraphicalRelationship) => { row.target.row = ['又', 'yòu', 'changed']; }],
    ['source entry', (row: GraphicalRelationship) => { row.source.entryId = 'howell:0000'; }],
  ] as const) {
    it(`fails closed when the ${name} no longer matches`, async () => {
      const row = approved();
      change(row);
      serve(envelope([row]));
      expect(await graphicalRelationships({ partId: 'Unicode:20087' })).toEqual([]);
    });
  }
});
