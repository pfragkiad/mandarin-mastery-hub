import { z } from 'zod';
import { catalog } from './catalog-store';
import { loadRecord, sha256, treeChecksum } from './character-enrichment';
import { parseIdsTree } from './ids-tree';
import { loadEtymologyEntry, type EtymologyEntry } from './etymology';
import type { DecompositionNode } from './character-library';

/** Owner-approved "related historical form" links for graphical components.
 *
 * The app reads only the approved runtime export (scripts/export-graphical-relationships.py);
 * the offline candidate queue is never loaded. A link belongs to one exact occurrence of a
 * part inside one parent character, so it is re-verified in the browser against the current
 * data before it is shown: the parent's recorded tree checksum, the exact direct-G expression
 * and qualifiers, the token at the recorded path, the source passage's original-text hash and
 * the target's unchanged Characters row. Any mismatch hides that link (fail closed).
 *
 * A relationship never lends the target's reading, meaning, radical identity or strokes to
 * the graphical part: callers only render a link to the target record beside the part. */
const checksum = z.string().regex(/^[a-f0-9]{64}$/);
const relationshipSchema = z.object({
  id: z.string().min(1), partId: z.string().regex(/^(?:Unicode:[0-9A-F]{4,6}|BabelStone:\d+)$/), token: z.string().min(1),
  parent: z.object({ glyph: z.string().min(1), recordId: z.string().min(1) }),
  expression: z.string().min(1), qualifiers: z.string(), path: z.array(z.number().int().nonnegative()), treeChecksum: checksum,
  target: z.object({ glyph: z.string().min(1), recordId: z.string().min(1), row: z.array(z.string()).min(3) }),
  source: z.object({ entryId: z.string().min(1), sourceId: z.enum(['howell', 'shuowen']), headword: z.string().min(1),
    sourceTextSha256: checksum, sourceUrl: z.string() }),
}).passthrough();
const exportSchema = z.object({ format: z.literal('mandarin-graphical-relationships'), schemaVersion: z.literal(1),
  reviewStatus: z.enum(['approved-runtime-export', 'no-approved-relationships']), lexicalInheritanceAllowed: z.literal(false),
  approvedRuntimeRelationships: z.number().int().nonnegative(), relationships: z.array(relationshipSchema) });
export type GraphicalRelationship = z.infer<typeof relationshipSchema>;
/** A link that passed every binding check, with the live source entry for attribution.
 *  `targetReading` is the target record's own reading, shown only beside the target link. */
export type VerifiedGraphicalRelationship = GraphicalRelationship & { entry: EtymologyEntry; targetReading: string };
/** Either every approved link of one part (cards, details) or one exact occurrence (breakdown tiles). */
export type GraphicalRelationshipQuery =
  | { partId: string }
  | { parent: string; token: string; expression: string; qualifiers: string; path: readonly number[] };

let exportPromise: Promise<GraphicalRelationship[]> | undefined;
/** Approved rows as exported; an unavailable, unapproved or inconsistent file yields none. */
export function loadGraphicalRelationships(): Promise<GraphicalRelationship[]> {
  return exportPromise ??= fetch('/data/graphical-relationships.json').then(async response => {
    if (!response.ok) return [];
    const parsed = exportSchema.safeParse(await response.json());
    if (!parsed.success || parsed.data.reviewStatus !== 'approved-runtime-export'
      || parsed.data.approvedRuntimeRelationships !== parsed.data.relationships.length) return [];
    return parsed.data.relationships;
  }).catch(() => { exportPromise = undefined; return []; });
}

function nodeAt(root: DecompositionNode | null, path: readonly number[]) {
  let node: DecompositionNode | undefined = root ?? undefined;
  for (const step of path) node = node?.children?.[step];
  return node;
}
const sameRow = (left: readonly (string | undefined)[] | undefined, right: readonly string[]) => JSON.stringify(left) === JSON.stringify(right);

/** Re-check one approved row against the data the browser is showing now. */
export async function verifyGraphicalRelationship(relationship: GraphicalRelationship): Promise<VerifiedGraphicalRelationship | null> {
  const { parent, target, source } = relationship;
  if (parent.recordId !== `Characters:${parent.glyph}` || target.recordId !== `Characters:${target.glyph}` || source.headword !== parent.glyph) return null;
  if (!catalog.characters.some(row => row[0] === parent.glyph)) return null;
  const targetRow = catalog.characters.find(row => row[0] === target.glyph);
  if (!targetRow || !sameRow(targetRow, target.row)) return null;
  const record = await loadRecord(parent.glyph);
  if (!record || record.bindings.treeChecksum !== relationship.treeChecksum) return null;
  if (await treeChecksum(catalog.trees[parent.glyph]) !== relationship.treeChecksum) return null;
  const alternative = record.comparison.alternatives.find(item => item.directG && item.expression === relationship.expression && item.qualifiers === relationship.qualifiers);
  if (!alternative || nodeAt(parseIdsTree(relationship.expression), relationship.path)?.glyph !== relationship.token) return null;
  const entry = await loadEtymologyEntry(source.headword, source.entryId);
  if (!entry || entry.sourceId !== source.sourceId
    || await sha256(new TextEncoder().encode(entry.text).buffer) !== source.sourceTextSha256) return null;
  return { ...relationship, entry, targetReading: targetRow[1] ?? '' };
}

const verified = new Map<string, Promise<VerifiedGraphicalRelationship | null>>();
function verifiedOnce(relationship: GraphicalRelationship) {
  const key = `${catalog.version}|${relationship.id}`;
  let hit = verified.get(key);
  if (!hit) { hit = verifyGraphicalRelationship(relationship).catch(() => null); verified.set(key, hit); }
  return hit;
}
const samePath = (left: readonly number[], right: readonly number[]) => left.length === right.length && left.every((step, index) => step === right[index]);

/** Verified links for a part or an exact occurrence, in export order. Never throws. */
export async function graphicalRelationships(query: GraphicalRelationshipQuery): Promise<VerifiedGraphicalRelationship[]> {
  const rows = (await loadGraphicalRelationships()).filter(row => 'partId' in query
    ? row.partId === query.partId
    : row.parent.glyph === query.parent && row.token === query.token && row.expression === query.expression
      && row.qualifiers === query.qualifiers && samePath(row.path, query.path));
  return (await Promise.all(rows.map(verifiedOnce))).filter((row): row is VerifiedGraphicalRelationship => row !== null);
}

/** Stable key for effect dependencies. */
export function graphicalRelationshipQueryKey(query: GraphicalRelationshipQuery | null): string {
  if (!query) return '';
  return 'partId' in query ? query.partId : [query.parent, query.token, query.expression, query.qualifiers, query.path.join('.')].join('|');
}

/** Test seam: forget cached export/verification results. */
export function resetGraphicalRelationships() { exportPromise = undefined; verified.clear(); }
