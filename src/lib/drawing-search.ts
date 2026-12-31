/** Route search validation stays independent of deck/lesson data so the root router
 * can restore exact filters without loading lesson-character reference tables. */
import { parseGameUsageFilter, type RankSource } from './usage-frequency';
import { isValidStrokeFilter } from './stroke-range';
import { parseWordUsageFilter } from './word-frequency';

export const drawingKinds = ['Characters', 'Components', 'Radicals', 'Words'] as const;
export type DrawingKind = typeof drawingKinds[number];
export type DrawingSearch = { kind?: DrawingKind | undefined; strokes?: string | undefined; usage?: string | undefined; collection?: string | undefined; subtopic?: string | undefined; level?: string | undefined; pos?: string | undefined; course?: string | undefined; lesson?: string | undefined; saved?: boolean | undefined; /** '1' widens the rank group to rank 1..group end ("include lower ranks"). */ usageUpTo?: '1' | undefined; /** '1' widens the stroke count to 1..count ("include fewer strokes"). */ strokesUpTo?: '1' | undefined; /** Characters only: the frequency source the Rank filter uses (absent = the Preferences default). */ rank?: RankSource | undefined };
export function drawingSearch(search: Record<string, unknown>): DrawingSearch {
  const kind = drawingKinds.find(value => value === search['kind']);
  const usage = kind === 'Words' ? parseWordUsageFilter(search['usage']) : parseGameUsageFilter(kind ?? 'Characters', search['usage']);
  const strokes = String(search['strokes'] ?? '');
  const filtered = kind !== 'Words';
  const validStrokes = filtered && isValidStrokeFilter(strokes);
  const hasLessons = kind === undefined || kind === 'Characters' || kind === 'Words';
  return { ...(kind ? { kind } : {}), ...(validStrokes ? { strokes } : {}),
    ...(kind === 'Words' && typeof search['collection'] === 'string' && search['collection'].trim() ? { collection: search['collection'] } : {}),
    ...(kind === 'Words' && typeof search['subtopic'] === 'string' && search['subtopic'].trim() ? { subtopic: search['subtopic'] } : {}),
    ...(kind === 'Words' && typeof search['level'] === 'string' && search['level'].trim() ? { level: search['level'] } : {}),
    ...(kind === 'Words' && typeof search['pos'] === 'string' && search['pos'].trim() ? { pos: search['pos'] } : {}),
    ...(hasLessons && typeof search['course'] === 'string' && search['course'].trim() ? { course: search['course'] } : {}),
    ...(hasLessons && typeof search['lesson'] === 'string' && search['lesson'].trim() ? { lesson: search['lesson'] } : {}),
    ...(usage ? { usage } : {}),
    ...(usage && (search['usageUpTo'] === '1' || search['usageUpTo'] === true) ? { usageUpTo: '1' as const } : {}),
    ...(validStrokes && (search['strokesUpTo'] === '1' || search['strokesUpTo'] === true) ? { strokesUpTo: '1' as const } : {}),
    ...((kind === undefined || kind === 'Characters') && (search['rank'] === 'written' || search['rank'] === 'subtlex' || search['rank'] === 'chipola') ? { rank: search['rank'] } : {}),
    ...(kind === 'Words' && (search['rank'] === 'subtlex' || search['rank'] === 'chipola') ? { rank: search['rank'] } : {}),
    ...(search['saved'] === true || search['saved'] === '1' ? { saved: true } : {}) };
}

