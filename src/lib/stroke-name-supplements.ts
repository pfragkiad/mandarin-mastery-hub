/** Complementary recorded names and explicitly provisional source versions.
 * Source alternatives stay explicit; count/hash bindings guard the actual drawn
 * glyph, without claiming independent shape review or transferring component names. */
import { z } from 'zod';
import type { RadicalForm } from './radical-strokes';
import type { StrokeName } from './stroke-names';
import componentOutlines from '@/data/component-stroke-outlines.json';
import characterOutlines from '@/data/character-stroke-outlines.json';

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
  character: z.string(), sourceId: z.enum(['cnchar-order', 'cnchar-trad', 'hanzilib', 'kanjivg']),
  geometrySha256: z.string().regex(/^[a-f0-9]{64}$/), strokeCount: z.number().int().positive(),
  familyFormKeys: z.array(z.string()), strokes: z.array(nameSchema).min(1), provisional: z.boolean(),
  sourceRecord: z.object({ names: z.array(z.string()).min(1), evidence: z.enum(['exact-whole-character-table', 'exact-whole-glyph-table', 'component-derived', 'unicode-equivalent-radical-table', 'regional-stroke-type-version']), region: z.string().optional(), equivalentGlyph: z.string().optional() }).passthrough(),
  sourceCandidates: z.array(z.object({ source: z.enum(['cnchar-order', 'cnchar-trad', 'hanzilib']) }).passthrough()).optional(),
  independentlyReviewed: z.literal(false),
}).refine(record => record.strokes.length === record.strokeCount && record.sourceRecord.names.length === record.strokeCount);
const fileSchema = z.object({
  schemaVersion: z.literal(1), policy: z.literal('complementary-recorded-and-provisional-names'),
  sources: z.record(z.string(), z.object({ name: z.string().min(1), url: z.string(), license: z.string() })),
  records: z.record(z.string(), recordSchema),
});
type SupplementalNames = z.infer<typeof fileSchema>;
const pending = new Map<string, Promise<SupplementalNames | null>>();
const originalUrl = '/data/stroke-names/supplements.json';
const componentUrl = '/data/stroke-names/component-supplements.json';
const characterUrl = '/data/stroke-names/character-supplements.json';

function loadSupplements(url = originalUrl): Promise<SupplementalNames | null> {
  const hit = pending.get(url);
  if (hit) return hit;
  const request = Promise.resolve().then(() => fetch(url)).then(async response => {
    if (!response.ok) throw new Error('Supplementary stroke names unavailable');
    return fileSchema.parse(await response.json());
  }).catch(() => {
    if (pending.get(url) === request) pending.delete(url);
    return null;
  });
  pending.set(url, request);
  return request;
}

/** A missing family form is eligible only under its own listed key. Existing,
 * ambiguous and derived form records remain governed by their original source. */
export async function supplementalStrokeNames(character: string, form?: RadicalForm): Promise<StrokeName[] | null> {
  if ([...character].length !== 1 || (form && (form.character !== character || form.record.status !== 'unrecorded'))) return null;
  let file = await loadSupplements();
  let record = file?.records[character];
  // The separate component and character source versions are lazy and exact-indexed.
  // Original records retain priority; no family selection can acquire these names.
  const component = (componentOutlines as Record<string, { recordedAs: string; style: string } | undefined>)[character];
  const addedCharacter = (characterOutlines as Record<string, { recordedAs: string; style: string } | undefined>)[character];
  const extraOutline = !record && !form
    ? (component?.recordedAs === character ? { url: componentUrl, outline: component, isComponent: true }
      : addedCharacter?.recordedAs === character ? { url: characterUrl, outline: addedCharacter, isComponent: false } : null)
    : null;
  if (extraOutline) {
    file = await loadSupplements(extraOutline.url);
    record = file?.records[character];
  }
  if (!file || !record || record.character !== character) return null;
  if (record.sourceId === 'kanjivg' && (!extraOutline?.isComponent || extraOutline.outline.style !== 'Japan (Ja)' || record.sourceRecord.region !== 'Japan (Ja)')) return null;
  if (record.sourceRecord.evidence === 'unicode-equivalent-radical-table' && (!extraOutline?.isComponent || record.sourceRecord.equivalentGlyph !== character)) return null;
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
    if (extraOutline && (geometry.source?.recordedAs !== character || geometry.source.style !== extraOutline.outline.style)) return null;
    if (geometry.checksum !== record.geometrySha256 || geometry.data.strokes.length !== record.strokeCount) return null;
    return record.strokes.map(({ name, pinyin, alternatives, ambiguous, websiteEvidence, estimated, fallbackReason }) => ({ name, pinyin,
      source: websiteEvidence ? `${source}; website names: ${websiteEvidence.map(item =>
        `${item.source === 'dancihu' ? '单词乎' : item.source === 'hao86' ? '好查' : '古诗句汉语字典'} (${item.url})`).join(' + ')}` : source,
      ...(alternatives?.length ? { alternatives } : {}),
      ...(record.provisional ? { provisional: true } : {}),
      ...(estimated ? { estimated: true } : {}),
      ...(fallbackReason ? { fallbackReason } : {}),
      ...((ambiguous ?? name.includes(' / ')) ? { ambiguous: true } : {}) }));
  } catch {
    return null;
  }
}
