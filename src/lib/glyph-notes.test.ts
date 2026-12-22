import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { glyphNotesIndexSchema, glyphNotesTarget, glyphNotesView, hasGlyphNotes, resolveGlyphNotes, softRedirectTarget, type GlyphNoteSource, type GlyphNotesIndex } from './glyph-notes';
import { resolveDisplayEtymology, resolveEtymology } from './etymology';
const base = (source: GlyphNoteSource) => `public/data/${source === 'wiktionary' ? 'etymology/wiktionary' : 'character-mnemonics'}/`;
const indexFor = (source: GlyphNoteSource) => glyphNotesIndexSchema.parse(JSON.parse(readFileSync(`${base(source)}index.json`, 'utf8')));
function rawFor(index: GlyphNotesIndex, glyph: string) {
  const file = index.records[`Characters:${glyph}`]!.file;
  return JSON.parse(readFileSync(`${base(index.sourceId)}${file}`, 'utf8')).characters[glyph];
}
beforeEach(() => { vi.stubGlobal('crypto', webcrypto); });
afterEach(() => { vi.unstubAllGlobals(); });
describe('independent exact glyph notes', () => {
  it('preserves the recorded mnemonic object and unchanged hint for 休', async () => {
    const index = indexFor('makemeahanzi'); const raw = rawFor(index, '休');
    const view = await glyphNotesView(index, { recordId: 'Characters:休', glyph: '休' }, raw);
    expect(view?.entries[0]?.text).toBe('A person\u00a0亻 leaning against a tree\u00a0木');
    expect(view?.entries[0]).toEqual(raw.entries[0]);
  });
  it('keeps 齉 Wiktionary content available without claiming a mnemonic', async () => {
    const wiki = indexFor('wiktionary'); const mnemonic = indexFor('makemeahanzi');
    const request = { recordId: 'Characters:齉', glyph: '齉' };
    expect(hasGlyphNotes(wiki, request)).toBe(true);
    expect(hasGlyphNotes(mnemonic, request)).toBe(false);
    const view = await glyphNotesView(wiki, request, rawFor(wiki, '齉'));
    expect(view?.entries).toHaveLength(1);
    expect(view?.entries[0]?.text).toContain('鼻');
    expect(view?.entries[0]?.text).toContain('囊');
  });
  it('preserves 嗎 etymology 1 and all additional context, never held dialect rows', async () => {
    const index = indexFor('wiktionary'); const raw = rawFor(index, '嗎');
    const view = await glyphNotesView(index, { recordId: 'Characters:嗎', glyph: '嗎' }, raw);
    expect(view?.entries).toHaveLength(1);
    expect(view?.entries[0]).toEqual(raw.entries[0]);
    expect(view?.entries[0]).toMatchObject({ etymologyNumber: '1', textScope: 'origin-section-with-additional-context' });
  });
  it.each(['makemeahanzi', 'wiktionary'] as const)('blocks the jade 王 family and never falls through to Characters:王 (%s)', async source => {
    const index = indexFor(source);
    const form = Object.values(index.radicalForms).find(f => f.familyId === 96 && f.glyph === '王')!;
    const request = { recordId: form.id, glyph: form.glyph, familyId: 96, formKey: form.formKey };
    expect(glyphNotesTarget(index, request)?.status).toBe('blocked-contextual-identity');
    expect((await glyphNotesView(index, request, rawFor(index, '王')))?.entries).toEqual([]);
    expect(hasGlyphNotes(index, { recordId: 'Characters:王', glyph: '王' })).toBe(true);
    expect(glyphNotesTarget(index, { ...request, formKey: 'not-recorded' })).toBeNull();
  });
  it('never promotes Components:休 candidates to mnemonic entries', async () => {
    const index = indexFor('makemeahanzi');
    const view = await glyphNotesView(index, { recordId: 'Components:休', glyph: '休' }, rawFor(index, '休'));
    expect(view?.status).toBe('context-review-required'); expect(view?.entries).toEqual([]);
  });
  it('rejects wrong glyphs, missing referenced rows, changed status and source mismatch', async () => {
    const index = indexFor('wiktionary'); const raw = rawFor(index, '齉'); const request = { recordId: 'Characters:齉', glyph: '齉' };
    expect(await glyphNotesView(index, request, { ...raw, glyph: '鼻' })).toBeNull();
    expect(await glyphNotesView(index, request, { ...raw, entries: [] })).toBeNull();
    const changed = structuredClone(raw); changed.associations[0].status = 'no-exact-headword';
    expect(await glyphNotesView(index, request, changed)).toBeNull();
    const wrongSource = structuredClone(raw); wrongSource.entries[0].sourceId = 'makemeahanzi';
    expect(await glyphNotesView(index, request, wrongSource)).toBeNull();
  });
  it('rejects modified Wiktionary text instead of displaying a stale hash', async () => {
    const index = indexFor('wiktionary'); const raw = rawFor(index, '齉'); raw.entries[0].text += 'changed';
    expect(await glyphNotesView(index, { recordId: 'Characters:齉', glyph: '齉' }, raw)).toBeNull();
  });
  it('resolves fallback Chinese etymology notes without glyphOriginEvidence (做)', async () => {
    const index = indexFor('wiktionary'); const raw = rawFor(index, '做');
    const view = await glyphNotesView(index, { recordId: 'Characters:做', glyph: '做' }, raw);
    expect(view?.status).toBe('exact-headword');
    expect(view?.entries).toHaveLength(1);
    expect(view?.entries[0]).toMatchObject({ textScope: 'chinese-etymology-without-glyph-template', glyphOriginEvidence: [] });
  });
  it('resolves soft-redirect Chinese notes to covered targets (丢 -> 丟)', async () => {
    const index = indexFor('wiktionary'); const raw = rawFor(index, '丢');
    const view = await glyphNotesView(index, { recordId: 'Characters:丢', glyph: '丢' }, raw);
    expect(view?.status).toBe('exact-headword');
    expect(view?.entries[0]).toMatchObject({ textScope: 'chinese-soft-redirect-to-etymology', sourcePos: 'soft-redirect', redirectTargets: ['丟'], glyphOriginEvidence: [] });
  });
  it('names a soft-redirect target only when the notes point to exactly one form', async () => {
    const index = indexFor('wiktionary');
    const viewOf = (glyph: string) => glyphNotesView(index, { recordId: `Characters:${glyph}`, glyph }, rawFor(index, glyph));
    expect(softRedirectTarget(await viewOf('丢'))).toBe('丟');
    expect(softRedirectTarget(await viewOf('㐬'))).toBeNull(); // "see 突 or 育"
    expect(softRedirectTarget(await viewOf('㝉'))).toBeNull(); // two redirect rows, two forms
    expect(softRedirectTarget(await viewOf('做'))).toBeNull(); // ordinary fallback note
    expect(softRedirectTarget(null)).toBeNull();
  });
  it('rejects mismatched glyphOriginEvidence or sourcePos for primary, fallback, and soft-redirect scopes', () => {
    const index = indexFor('wiktionary');
    const primary = structuredClone(rawFor(index, '齉'));
    primary.entries[0].glyphOriginEvidence = [];
    expect(() => glyphNotesIndexSchema.parse(index)).not.toThrow();
    const wrongFallback = structuredClone(rawFor(index, '做'));
    wrongFallback.entries[0].glyphOriginEvidence = [{ name: 'Han compound', expansion: 'x' }];
    const wrongRedirect = structuredClone(rawFor(index, '丢'));
    wrongRedirect.entries[0].sourcePos = 'character';
    return Promise.all([
      glyphNotesView(index, { recordId: 'Characters:齉', glyph: '齉' }, primary),
      glyphNotesView(index, { recordId: 'Characters:做', glyph: '做' }, wrongFallback),
      glyphNotesView(index, { recordId: 'Characters:丢', glyph: '丢' }, wrongRedirect),
    ]).then(([a, b, c]) => { expect(a).toBeNull(); expect(b).toBeNull(); expect(c).toBeNull(); });
  });
  it('keeps type-only mnemonic entries without manufacturing a hint', async () => {
    const index = indexFor('makemeahanzi');
    const record = Object.values(index.records).find(r => r.status === 'exact-headword' && rawFor(index, r.glyph).entries.some((e: { text: string }) => e.text === ''))!;
    const view = await glyphNotesView(index, { recordId: record.id, glyph: record.glyph }, rawFor(index, record.glyph));
    expect(view?.entries.some(e => e.sourceId === 'makemeahanzi' && e.text === '' && !e.mnemonic.hint)).toBe(true);
  });
  it('fetches only selected shards, validates bytes, and leaves historical evidence untouched', async () => {
    const paths: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      paths.push(url); return new Response(readFileSync(`public${url}`));
    }));
    const request = { recordId: 'Characters:齉', glyph: '齉' };
    const original = await resolveEtymology(request);
    const display = await resolveDisplayEtymology(request);
    expect(display?.wiktionary?.entries).toHaveLength(1);
    expect(display?.entries).toEqual(original?.entries);
    expect(display?.coverage).toBe(original?.coverage);
    expect(paths.filter(path => path.includes('/wiktionary/'))).toEqual(['/data/etymology/wiktionary/index.json', '/data/etymology/wiktionary/glyphs/009f.json']);
    expect(paths.some(path => path.includes('character-mnemonics'))).toBe(false);
    expect(await resolveGlyphNotes('wiktionary', request)).not.toBeNull();
    expect(paths.filter(path => path.includes('/wiktionary/'))).toHaveLength(2);
  });
});

describe('pinned fetch rejection', () => {
  it.each(['wrong-source', 'wrong-version', 'traversal', 'byte-length', 'checksum', 'shard-version'])('fails closed on %s', async fault => {
    vi.resetModules();
    const fresh = await import('./glyph-notes');
    const idx = JSON.parse(readFileSync(`${base('wiktionary')}index.json`, 'utf8'));
    const file = idx.records['Characters:齉'].file;
    const raw = readFileSync(`${base('wiktionary')}${file}`);
    if (fault === 'wrong-source') idx.sourceId = 'makemeahanzi';
    if (fault === 'wrong-version') idx.schemaVersion = 2;
    if (fault === 'traversal') idx.records['Characters:齉'].file = '../characters.json';
    if (fault === 'byte-length') idx.shards[file].bytes++;
    if (fault === 'checksum') idx.shards[file].sha256 = '0'.repeat(64);
    let bytes = raw;
    if (fault === 'shard-version') {
      const shard = JSON.parse(raw.toString('utf8')); shard.schemaVersion = 2;
      bytes = Buffer.from(JSON.stringify(shard));
      idx.shards[file].bytes = bytes.byteLength;
      idx.shards[file].sha256 = await fresh.glyphNoteHash(new Uint8Array(bytes).buffer);
    }
    const fetcher = vi.fn(async (url: string) => new Response(url.endsWith('index.json') ? JSON.stringify(idx) : bytes));
    vi.stubGlobal('fetch', fetcher);
    expect(await fresh.resolveGlyphNotes('wiktionary', { recordId: 'Characters:齉', glyph: '齉' })).toBeNull();
    if (fault === 'traversal') expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
