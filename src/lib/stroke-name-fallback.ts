/** Display labels for exact, recorded Hanzi Writer paths. Existing/source names
 * retain priority; every other path receives an explicitly estimated basic name.
 * Names never create geometry or promote a source version to an approved record. */
import type { StrokeName } from './stroke-names';

export type StrokeLabel = StrokeName & { path: string; direction: string; estimated: boolean };

export function basicStrokeName(median: Array<[number, number]>): { name: string; pinyin: string; direction: string } {
  // Owner policy: every drawn stroke has at least a basic name. Geometry labels
  // remain explicitly estimated, including when exact-form names are unavailable.
  if (median.length < 2) return { name: '点', pinyin: 'diǎn', direction: 'A short dot stroke.' };
  const [sx, sy] = median[0] ?? [0, 0];
  const [ex, ey] = median[median.length - 1] ?? [0, 0];
  const dx = ex - sx;
  const down = sy - ey; // median coordinates: y grows upward, so positive = moving down
  let length = 0;
  for (let i = 1; i < median.length; i++) { const a = median[i]; const b = median[i - 1]; if (a && b) length += Math.hypot(a[0] - b[0], a[1] - b[1]); }
  if (length < 200) return { name: '点', pinyin: 'diǎn', direction: 'A short dot stroke.' };
  // Compound stroke: the dominant direction changes partway through.
  const mid = median[Math.floor(median.length / 2)] ?? [0, 0];
  const h1 = mid[0] - sx, v1 = mid[1] - sy;
  const h2 = ex - mid[0], v2 = ey - mid[1];
  const dom1 = Math.abs(h1) > Math.abs(v1) * 1.6 ? 'h' : Math.abs(v1) > Math.abs(h1) * 1.6 ? 'v' : 'd';
  const dom2 = Math.abs(h2) > Math.abs(v2) * 1.6 ? 'h' : Math.abs(v2) > Math.abs(h2) * 1.6 ? 'v' : 'd';
  if (dom1 !== 'd' && dom2 !== 'd' && dom1 !== dom2 && Math.min(Math.hypot(h1, v1), Math.hypot(h2, v2)) > 220) {
    return { name: '折', pinyin: 'zhé', direction: 'A compound stroke with a turn — one continuous movement.' };
  }
  if (down < -dx * 0.25 && dx > 40) return { name: '提', pinyin: 'tí', direction: 'Rising from lower left to upper right.' };
  if (Math.abs(down) < 120 && dx > 0) return { name: '横', pinyin: 'héng', direction: 'Horizontal, left to right.' };
  if (Math.abs(dx) < 90 && down > 0) return { name: '竖', pinyin: 'shù', direction: 'Vertical, top to bottom.' };
  if (dx < -40 && down > 0) return { name: '撇', pinyin: 'piě', direction: 'Falling to the left.' };
  if (dx > 40 && down > 0) return { name: '捺', pinyin: 'nà', direction: 'Falling to the right.' };
  if (dx < 0) return { name: '撇', pinyin: 'piě', direction: 'Falling to the left.' };
  if (down > 0) return { name: '竖', pinyin: 'shù', direction: 'Top to bottom.' };
  return { name: '点', pinyin: 'diǎn', direction: 'A short dot stroke.' };
}

/** A count mismatch rejects the whole foreign sequence, preventing shifted labels.
 * Even an absent/failed source or empty median leaves a basic visible label. */
export function strokeLabelsForGeometry(data: { strokes: string[]; medians: Array<Array<[number, number]>> }, names: StrokeName[] | null): StrokeLabel[] {
  const complete = names?.length === data.strokes.length ? names : null;
  return data.strokes.map((path, i) => {
    const fallback = basicStrokeName(data.medians[i] ?? []);
    const source = complete?.[i];
    const recorded = source?.name.trim() && source?.pinyin.trim() ? source : null;
    return recorded ? { ...recorded, path, direction: fallback.direction, estimated: recorded.estimated === true,
      ambiguous: recorded.ambiguous ?? recorded.name.includes(' / ') }
      : { ...fallback, path, estimated: true };
  });
}
