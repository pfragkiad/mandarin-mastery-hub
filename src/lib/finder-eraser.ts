import type { FinderPoint, FinderStroke } from './hanzi-finder';

/** Whole-stroke eraser in normalized board coordinates. Swept segments catch fast
 * mouse/touch drags; untouched stroke objects stay intact for reference outlines. */
export function eraseFinderStrokes(strokes: readonly FinderStroke[], from: FinderPoint, to: FinderPoint, radius: number): FinderStroke[] {
  const distance = (p: FinderPoint, a: FinderPoint, b: FinderPoint) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const length = dx * dx + dy * dy;
    const t = length ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  const cross = (a: FinderPoint, b: FinderPoint, p: FinderPoint) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const touches = (a: FinderPoint, b: FinderPoint) => {
    // Strict crossings plus endpoint distances also cover collinear/dot strokes.
    if (cross(from, to, a) * cross(from, to, b) < 0 && cross(a, b, from) * cross(a, b, to) < 0) return true;
    return Math.min(distance(a, from, to), distance(b, from, to), distance(from, a, b), distance(to, a, b)) <= radius;
  };
  return strokes.filter(stroke => !stroke.some((p, i) => touches(stroke[i - 1] ?? p, p)));
}