/** Complementary recorded names and explicitly provisional source versions.
 * Source alternatives stay explicit; count/hash bindings guard the actual drawn
 * glyph, without claiming independent shape review or transferring component names. */
import { z } from 'zod';
import type { RadicalForm } from './radical-strokes';
import type { StrokeName } from './stroke-names';

const nameSchema = z.object({
  name: z.string().regex(/^[\u3400-\u9fff]+(?: \/ [\u3400-\u9fff]+)*$/u),
  pinyin: z.string().min(1),
  alternatives: z.array(z.string()).min(2).optional(),
  resolution: z.enum(['fallback-source-alternatives', 'equal-complexity-alternatives', 'geometry-supported-name', 'website-supported-name']).optional(),
  ambiguous: z.boolean().optional(),
  estimated: z.boolean().optional(),
  fallbackReason: z.literal('source-name-conflict').optional(),
  websiteEvidence: z.array(z.object({
    source: z.enum(['gushiju', 'dancihu', 'hao86']), url: z.string().url(), sha256: z.string().regex(/^[a-f0-9]{64}$/), name: z.string().min(1),
  })).length(2).optional(),
}).refine(stroke => {
  const names = stroke.name.split(' / '), readings = stroke.pinyin.split(' / ');
  return names.length === readings.length && names.every((name, i) => {
    const syllables = readings[i]?.split(' ') ?? [];
    return [...name].length === syllables.length && syllables.every(syllable => /^[a-z\u00c0-\u024f\u1e00-\u1eff]+$/u.test(syllable));
  }) && (!stroke.alternatives || names.every(name => stroke.alternatives!.includes(name)))
    && (stroke.resolution === 'website-supported-name'
      ? names.length === 1 && stroke.websiteEvidence?.length === 2
        && new Set(stroke.websiteEvidence.map(item => item.source)).size === 2
        && stroke.websiteEvidence.every(item => item.name === stroke.name)
      : !stroke.websiteEvidence)
    && (stroke.resolution === 'fallback-source-alternatives'
      ? stroke.estimated === true && stroke.ambiguous === true && stroke.fallbackReason === 'source-name-conflict'
        && !!stroke.alternatives && names.length === stroke.alternatives.length
      : !stroke.estimated && !stroke.fallbackReason);
});
const recordSchema = z.object({
  character: z.string(), sourceId: z.enum(['cnchar-order', 'cnchar-trad', 'hanzilib']),
  geometrySha256: z.string().regex(/^[a-f0-9]{64}$/), strokeCount: z.number().int().positive(),
  familyFormKeys: z.array(z.string()), strokes: z.array(nameSchema).min(1), provisional: z.boolean(),
  sourceRecord: z.object({ names: z.array(z.string()).min(1), evidence: z.enum(['exact-whole-character-table', 'exact-whole-glyph-table', 'component-derived']) }).passthrough(),
  sourceCandidates: z.array(z.object({ source: z.enum(['cnchar-order', 'cnchar-trad', 'hanzilib']) }).passthrough()).optional(),
  independentlyReviewed: z.literal(false),
}).refine(record => record.strokes.length === record.strokeCount && record.sourceRecord.names.length === record.strokeCount);
const fileSchema = z.object({
  schemaVersion: z.literal(1), policy: z.literal('complementary-recorded-and-provisional-names'),
  sources: z.record(z.string(), z.object({ name: z.string().min(1), url: z.string(), license: z.string() })),
  records: z.record(z.string(), recordSchema),
});
type SupplementalNames = z.infer<typeof fileSchema>;
let pending: Promise<SupplementalNames | null> | null = null;

function loadSupplements(): Promise<SupplementalNames | null> {
  if (pending) return pending;
  const request = Promise.resolve().then(() => fetch('/data/stroke-names/supplements.json')).then(async response => {
    if (!response.ok) throw new Error('Supplementary stroke names unavailable');
    return fileSchema.parse(await response.json());
  }).catch(() => {
    if (pending === request) pending = null;
    return null;
  });
  pending = request;
  return request;
}

/** A missing family form is eligible only under its own listed key. Existing,
 * ambiguous and derived form records remain governed by their original source. */
export async function supplementalStrokeNames(character: string, form?: RadicalForm): Promise<StrokeName[] | null> {
  if ([...character].length !== 1 || (form && (form.character !== character || form.record.status !== 'unrecorded'))) return null;
  const file = await loadSupplements();
  const record = file?.records[character];
  if (!file || !record || record.character !== character) return null;
  // Attribution must point to this exact glyph, even when two websites agree.
  if (record.strokes.some(stroke => stroke.websiteEvidence?.some(item => item.url !==
    (item.source === 'dancihu' ? `https://www.dancihu.com/bishun/${character.codePointAt(0)!.toString(16)}.htm`
      : item.source === 'hao86' ? `https://www.hao86.com/bishun/${encodeURIComponent(character)}/`
        : `https://gushiju.net/zidian/${encodeURIComponent(character)}`)))) return null;
  if (form && (!record.familyFormKeys.includes(form.key) || record.strokeCount !== form.strokeCount)) return null;
  const sourceIds = [...new Set(record.sourceCandidates?.map(candidate => candidate.source) ?? [record.sourceId])];
  if (sourceIds.some(id => !file.sources[id]?.name)) return null;
  const source = sourceIds.map(id => file.sources[id]!.name).join(' + ');
  try {
    const { loadStrokeGeometry } = await import('./character-enrichment');
    const geometry = await loadStrokeGeometry(character);
    if (geometry.checksum !== record.geometrySha256 || geometry.data.strokes.length !== record.strokeCount) return null;
    return record.strokes.map(({ name, pinyin, ambiguous, websiteEvidence, estimated, fallbackReason }) => ({ name, pinyin,
      source: websiteEvidence ? `${source}; website names: ${websiteEvidence.map(item =>
        `${item.source === 'dancihu' ? '单词乎' : item.source === 'hao86' ? '好查' : '古诗句汉语字典'} (${item.url})`).join(' + ')}` : source,
      ...(record.provisional ? { provisional: true } : {}),
      ...(estimated ? { estimated: true } : {}),
      ...(fallbackReason ? { fallbackReason } : {}),
      ...((ambiguous ?? name.includes(' / ')) ? { ambiguous: true } : {}) }));
  } catch {
    return null;
  }
}
