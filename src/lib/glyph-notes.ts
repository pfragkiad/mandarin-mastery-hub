/** Independent lazy source layers. These envelopes never enter catalogue bundles or the
 * Howell/Shuowen historical-evidence resolver. Family-qualified identities win; review
 * candidates never become display entries. Only pinned response bytes reach the caller. */
import { z } from 'zod';
import type { EtymologyRequest } from './etymology';

const source = z.enum(['makemeahanzi', 'wiktionary']);
export type GlyphNoteSource = z.infer<typeof source>;
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const status = z.enum(['exact-headword', 'context-review-required', 'blocked-contextual-identity', 'no-exact-headword']);
const metadata = z.object({ source_id: source, source_name: z.string(), label: z.string(),
  intended_ui_section: z.enum(['Facts', 'Etymology']), content_kind: z.string(), version: z.literal('1.0.0'),
  import_date: z.string(), disclaimer: z.string(), attribution: z.string(), changes: z.string(), license: z.string(), license_url: z.string().url(),
  license_notices: z.array(z.object({ sourceId: source, text: z.string().min(1), sha256: hash, url: z.string().url(), path: z.string() })).min(1),
}).passthrough();
const target = z.object({ id: z.string(), kind: z.enum(['Characters', 'Components', 'Radicals', 'RadicalVariant']),
  glyph: z.string(), status, entryIds: z.array(z.string()), candidateEntryIds: z.array(z.string()),
  historicalRoleVerified: z.literal(false), familyId: z.number().int().optional(), formKey: z.string().optional(), headingId: z.string().optional(),
}).passthrough();
export const glyphNotesIndexSchema = z.object({ format: z.literal('mandarin-glyph-notes-index'), schemaVersion: z.literal(1),
  sourceId: source, dataset_metadata: metadata, shards: z.record(z.string(), z.object({ bytes: z.number().int().positive(), sha256: hash })),
  records: z.record(z.string(), target.extend({ file: z.string() })), radicalForms: z.record(z.string(), target.extend({ file: z.string() })),
  sourceHeadwords: z.record(z.string(), z.string()),
});
export type GlyphNotesIndex = z.infer<typeof glyphNotesIndexSchema>;
const template = z.object({ name: z.string(), args: z.record(z.string(), z.unknown()), expansion: z.string() });
const commonEntry = z.object({ id: z.string(), headword: z.string(), language: z.literal('en'), text: z.string(),
  reviewStatus: z.literal('unreviewed-source-material'), historicalRoleVerified: z.literal(false), sourceUrl: z.string().url(),
  sourceRecord: z.object({ file: z.string(), sha256: hash, revision: z.string(), locator: z.object({ rawLineSha256: hash }).passthrough() }),
});
const entry = z.discriminatedUnion('sourceId', [
  commonEntry.extend({ sourceId: z.literal('makemeahanzi'), contentKind: z.literal('pedagogical-mnemonic'),
    mnemonic: z.object({ type: z.string(), hint: z.string().optional(), phonetic: z.string().optional(), semantic: z.string().optional() }).passthrough() }),
  commonEntry.extend({ sourceId: z.literal('wiktionary'), contentKind: z.literal('glyph-origin-explanation'),
    textSha256: hash, textScope: z.enum(['glyph-origin-only', 'origin-section-with-additional-context', 'chinese-etymology-without-glyph-template', 'chinese-soft-redirect-to-etymology']),
    sourceLanguage: z.literal('zh'), sourcePos: z.enum(['character', 'soft-redirect']), etymologyNumber: z.union([z.string(), z.number(), z.null()]),
    etymologyTemplates: z.array(template), glyphOriginEvidence: z.array(template), redirectTargets: z.array(z.string().min(1)).min(1).optional(), historyUrl: z.string().url() })
    .refine(value => {
      if (value.textScope === 'chinese-soft-redirect-to-etymology') {
        return value.sourcePos === 'soft-redirect' && value.glyphOriginEvidence.length === 0 && (value.redirectTargets?.length ?? 0) >= 1;
      }
      if (value.textScope === 'chinese-etymology-without-glyph-template') {
        return value.sourcePos === 'character' && value.glyphOriginEvidence.length === 0;
      }
      return value.sourcePos === 'character' && value.glyphOriginEvidence.length >= 1;
    }, { message: 'Invalid Wiktionary textScope/sourcePos/glyphOriginEvidence combination' }),
]);
export type GlyphNoteEntry = z.infer<typeof entry>;
const character = z.object({ glyph: z.string(), entries: z.array(entry), associations: z.array(target), radicalForms: z.array(target) });
const shardSchema = z.object({ format: z.literal('mandarin-glyph-notes-shard'), schemaVersion: z.literal(1), sourceId: source,
  dataset_metadata: metadata, characters: z.record(z.string(), z.unknown()) });
export type GlyphNotesView = { glyph: string; status: z.infer<typeof status>; entries: GlyphNoteEntry[]; metadata: z.infer<typeof metadata> };
const BASE: Record<GlyphNoteSource, string> = { makemeahanzi: '/data/character-mnemonics/', wiktionary: '/data/etymology/wiktionary/' };
const indexes = new Map<GlyphNoteSource, Promise<GlyphNotesIndex>>();
const shards = new Map<string, Promise<z.infer<typeof shardSchema>>>();
const options = { priority: 'high' } as RequestInit;
export async function glyphNoteHash(bytes: ArrayBuffer): Promise<string> {
  return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
}
function validSource(value: { sourceId: GlyphNoteSource; dataset_metadata: z.infer<typeof metadata> }, expected: GlyphNoteSource) {
  const m = value.dataset_metadata;
  return value.sourceId === expected && m.source_id === expected && m.intended_ui_section === (expected === 'makemeahanzi' ? 'Facts' : 'Etymology')
    && m.content_kind === (expected === 'makemeahanzi' ? 'pedagogical-mnemonic' : 'glyph-origin-explanation')
    && m.license_notices.every(notice => notice.sourceId === expected);
}
export function loadGlyphNotesIndex(expected: GlyphNoteSource): Promise<GlyphNotesIndex> {
  const hit = indexes.get(expected);
  if (hit) return hit;
  const pending = fetch(`${BASE[expected]}index.json`, options).then(async response => {
    if (!response.ok) throw new Error('Glyph notes index unavailable');
    const index = glyphNotesIndexSchema.parse(await response.json());
    if (!validSource(index, expected)) throw new Error('Wrong glyph notes source');
    return index;
  }).catch(error => { indexes.delete(expected); throw error; });
  indexes.set(expected, pending);
  return pending;
}
/** A supplied family/form must match, never fall back to the ordinary heading record. */
export function glyphNotesTarget(index: GlyphNotesIndex, request: EtymologyRequest) {
  const family = request.familyId !== undefined && request.formKey !== undefined;
  const found = family ? index.radicalForms[`${request.familyId}/${request.formKey}`] : index.records[request.recordId];
  return found && found.id === request.recordId && found.glyph === request.glyph
    && (!family || (found.familyId === request.familyId && found.formKey === request.formKey)) ? found : null;
}
export function hasGlyphNotes(index: GlyphNotesIndex, request: EtymologyRequest): boolean {
  const found = glyphNotesTarget(index, request);
  return found?.kind === 'Characters' && found.status === 'exact-headword' && found.entryIds.length > 0;
}
async function loadShard(index: GlyphNotesIndex, file: string) {
  const pin = index.shards[file];
  if (!pin || !/^glyphs\/[a-f0-9]{4,6}\.json$/.test(file)) throw new Error('Unpinned glyph notes shard');
  const key = `${index.sourceId}/${file}/${pin.sha256}`;
  const hit = shards.get(key);
  if (hit) return hit;
  const pending = fetch(`${BASE[index.sourceId]}${file}`, options).then(async response => {
    if (!response.ok) throw new Error('Glyph notes shard unavailable');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== pin.bytes || await glyphNoteHash(bytes) !== pin.sha256) throw new Error('Glyph notes checksum mismatch');
    const shard = shardSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
    if (!validSource(shard, index.sourceId) || JSON.stringify(shard.dataset_metadata) !== JSON.stringify(index.dataset_metadata)) throw new Error('Glyph notes metadata mismatch');
    return shard;
  }).catch(error => { shards.delete(key); throw error; });
  shards.set(key, pending);
  return pending;
}
/** Index/shard identity and status must agree. Every referenced source row stays separate. */
export async function glyphNotesView(index: GlyphNotesIndex, request: EtymologyRequest, raw: unknown): Promise<GlyphNotesView | null> {
  const found = glyphNotesTarget(index, request);
  const parsed = character.safeParse(raw);
  if (!found || !parsed.success || parsed.data.glyph !== request.glyph) return null;
  const c = parsed.data;
  const qualified = request.familyId !== undefined && request.formKey !== undefined;
  const association = (qualified ? c.radicalForms : c.associations).find(a => a.id === request.recordId && a.glyph === request.glyph
    && (!qualified || (a.familyId === request.familyId && a.formKey === request.formKey && a.headingId === found.headingId)));
  if (!association || association.status !== found.status || association.kind !== found.kind
    || JSON.stringify(association.entryIds) !== JSON.stringify(found.entryIds)
    || JSON.stringify(association.candidateEntryIds) !== JSON.stringify(found.candidateEntryIds)) return null;
  const base = { glyph: request.glyph, status: found.status, metadata: index.dataset_metadata, entries: [] as GlyphNoteEntry[] };
  if (found.status !== 'exact-headword') return found.entryIds.length === 0 ? base : null;
  if (qualified || found.kind !== 'Characters' || !found.entryIds.length || found.candidateEntryIds.length) return null;
  const entries: GlyphNoteEntry[] = [];
  for (const id of found.entryIds) {
    const matches = c.entries.filter(e => e.id === id && e.headword === request.glyph && e.sourceId === index.sourceId);
    if (matches.length !== 1) return null;
    const e = matches[0]!;
    if (e.sourceId === 'makemeahanzi' ? e.text !== (e.mnemonic.hint ?? '') : await glyphNoteHash(new TextEncoder().encode(e.text).buffer) !== e.textSha256) return null;
    entries.push(e);
  }
  return { ...base, entries };
}
/** The one form a view's Wiktionary soft-redirect notes point to (丢 → 丟), or null. Generic
 * rule, no per-character list: every displayed entry must be a recorded soft redirect and
 * together they must name exactly one target; "see 突 or 育" stays a pair of links because
 * the source does not say which form's history applies. */
export function softRedirectTarget(view: GlyphNotesView | null | undefined): string | null {
  if (!view || view.status !== 'exact-headword' || !view.entries.length) return null;
  const targets = new Set<string>();
  for (const item of view.entries) {
    if (item.sourceId !== 'wiktionary' || item.textScope !== 'chinese-soft-redirect-to-etymology') return null;
    for (const glyph of item.redirectTargets ?? []) targets.add(glyph);
  }
  const [only] = targets;
  return targets.size === 1 && only && only !== view.glyph ? only : null;
}
export async function resolveGlyphNotes(expected: GlyphNoteSource, request: EtymologyRequest): Promise<GlyphNotesView | null> {
  try {
    const index = await loadGlyphNotesIndex(expected);
    const found = glyphNotesTarget(index, request);
    if (!found) return null;
    const shard = await loadShard(index, found.file);
    return await glyphNotesView(index, request, shard.characters[request.glyph]);
  } catch { return null; }
}
