import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { comparableCounts, decodeFinderIndex, findMatches, findSubStrokeMatches, prepareDrawing, subStrokeSimilarity, FINDER_CAP_OPTIONS, FINDER_MIN_SCORE, referenceDrawing, type FinderIndexFile, type FinderStroke } from './hanzi-finder';
import { finderCoversGlyph, finderDestination, finderRecord } from './hanzi-finder-records';
import finderMissing from '@/data/finder-missing.json';

const file = JSON.parse(readFileSync('public/data/finder-medians.json', 'utf8')) as FinderIndexFile;
const index = decodeFinderIndex(file);

/** A learner-like drawing of `glyph`: its recorded strokes, shrunk, shifted and wobbled. */
function drawingOf(glyph: string, { swapFirstTwo = false, reverseFirst = false } = {}): FinderStroke[] {
  const packed = file.glyphs[glyph]!;
  const per = file.points * 2;
  let seed = 11;
  const jitter = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 0.04; };
  const strokes: [number, number][][] = [];
  for (let s = 0; s < packed.length; s += per) {
    const stroke: [number, number][] = [];
    for (let p = 0; p < per; p += 2) stroke.push([0.15 + file.alphabet.indexOf(packed[s + p]!) / 63 * 0.7 + jitter(), 0.1 + file.alphabet.indexOf(packed[s + p + 1]!) / 63 * 0.75 + jitter()]);
    strokes.push(stroke);
  }
  if (reverseFirst) strokes[0]!.reverse();
  if (swapFirstTwo && strokes.length > 1) [strokes[0], strokes[1]] = [strokes[1]!, strokes[0]!];
  return strokes;
}

describe('Hanzi finder matching', () => {
  it('ranks the drawn character first with a high similarity', () => {
    for (const glyph of ['永', '我', '国', '木', '氵', '门']) {
      const [best] = findMatches(drawingOf(glyph), index);
      expect(best?.glyph).toBe(glyph);
      expect(best!.score).toBeGreaterThanOrEqual(80);
    }
  });

  it('still finds a character drawn in a slightly wrong order or direction', () => {
    expect(findMatches(drawingOf('字', { swapFirstTwo: true }), index)[0]?.glyph).toBe('字');
    expect(findMatches(drawingOf('大', { reverseFirst: true }), index)[0]?.glyph).toBe('大');
  });

  it('lists only matches at the minimum score or more, best first', () => {
    const results = findMatches(drawingOf('林'), index);
    expect(results.every(r => r.score >= FINDER_MIN_SCORE && r.score <= 100)).toBe(true);
    expect(results.map(r => r.score)).toEqual([...results.map(r => r.score)].sort((a, b) => b - a));
  });

  it('offers 30% and starts the page at 40%', () => {
    expect(FINDER_CAP_OPTIONS).toEqual([30, 40, 50, 60]);
    expect(FINDER_MIN_SCORE).toBe(40);
  });

  it('only compares glyphs with a nearby stroke count', () => {
    expect(comparableCounts(1)).toEqual([1, 2, 3]);
    expect(comparableCounts(12)).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16]);
  });

  it('returns nothing for an empty board', () => {
    expect(findMatches([], index)).toEqual([]);
  });

  it('holds recorded geometry for one entry per exact glyph only', () => {
    expect(Object.keys(file.glyphs).length).toBe(new Set(Object.keys(file.glyphs)).size);
    expect(file.source.name).toBe('hanzi-writer-data');
  });
});

describe('Sub-stroke matching', () => {
  it.each(['whole', 'sub-stroke'])('returns only the best 100 matches in %s mode', async mode => {
    const drawing = referenceDrawing(index, '木');
    const recorded = index.byGlyph.get('木');
    if (!drawing || !recorded) throw new Error('Missing recorded 木');
    // 120 lower-scoring shapes precede the exact shape: cutting before sorting
    // would incorrectly omit the best result.
    const worse = prepareDrawing(Array.from({ length: 4 }, (_, i) => [[0, i / 4], [1, i / 4]] as FinderStroke), index.points);
    const candidates = [...Array.from({ length: 120 }, (_, i) => ({ glyph: `fixture-${i}`, strokes: worse })), recorded];
    const byCount = new Map<number, typeof candidates>();
    for (const candidate of candidates) {
      const group = byCount.get(candidate.strokes.length) ?? [];
      group.push(candidate);
      byCount.set(candidate.strokes.length, group);
    }
    const fixture = { ...index, candidates, byCount };
    const matches = mode === 'whole' ? findMatches(drawing, fixture, () => true, 0) : await findSubStrokeMatches(drawing, fixture, () => true, 0);
    expect(matches).toHaveLength(100);
    expect(matches[0]?.glyph).toBe('木');
    expect(matches.map(match => match.score)).toEqual(matches.map(match => match.score).sort((a, b) => b - a));
  });
  // Synthetic groups test geometry only, never a guessed linguistic identity.
  const part: FinderStroke[] = [[[0.1, 0.1], [0.3, 0.1]], [[0.1, 0.15], [0.1, 0.35]]];
  const extra: FinderStroke[] = Array.from({ length: 8 }, (_, i) => [[0.7, i / 10], [0.95, i / 10]]);
  it.each([[0.05, 0.05], [0.6, 0.05], [0.05, 0.6], [0.6, 0.6]])('finds a smaller subset at offset %s, %s', (x, y) => {
    const shifted = part.map(stroke => stroke.map(([px, py]) => [px * 0.2 + x, py * 0.2 + y] as const));
    const target = prepareDrawing([...extra, ...shifted], 8);
    expect(subStrokeSimilarity(prepareDrawing(part, 8), target)).toBe(100);
  });
  it('also compares spatially grouped strokes interrupted in writing order', () => {
    const first = part[0], second = part[1];
    if (!first || !second) throw new Error('Missing test strokes');
    const target = prepareDrawing([first, ...extra, second], 8);
    expect(subStrokeSimilarity(prepareDrawing(part, 8), target)).toBe(100);
  });
  it('leaves the default search whole-glyph only and enables a larger recorded glyph explicitly', async () => {
    const candidate = index.byGlyph.get('江');
    if (!candidate) throw new Error('Missing recorded 江');
    const partDrawing: FinderStroke[] = candidate.strokes.slice(0, 3).map(stroke => {
      const points: [number, number][] = [];
      for (let i = 0; i < stroke.length; i += 2) {
        const x = stroke[i], y = stroke[i + 1];
        if (x !== undefined && y !== undefined) points.push([x * 0.4 + 0.3, y * 0.4 + 0.4]);
      }
      return points;
    });
    expect(findMatches(partDrawing, index, glyph => glyph === '江', 95)).toEqual([]);
    const matches = await findSubStrokeMatches(partDrawing, index, glyph => glyph === '江', 95);
    expect(matches.map(match => match.glyph)).toEqual(['江']);
    // The drawing is resampled again, so a curved recorded median can lose a point.
    expect(matches[0]?.score).toBeGreaterThanOrEqual(95);
  });
  it('keeps scope restrictions and the 40% cutoff in the wider search', async () => {
    const drawing = referenceDrawing(index, '木');
    if (!drawing) throw new Error('Missing recorded 木');
    const matches = await findSubStrokeMatches(drawing, index, glyph => glyph === '江' || glyph === '木');
    expect(matches.map(match => match.glyph)).toContain('木');
    expect(matches.every(match => ['江', '木'].includes(match.glyph) && match.score >= 40)).toBe(true);
    expect(await findSubStrokeMatches(part, index, () => false)).toEqual([]);
  });
  it('returns nothing for an empty or cancelled sub-stroke search', async () => {
    expect(await findSubStrokeMatches([], index, () => true)).toEqual([]);
    expect(await findSubStrokeMatches(part, index, () => true, 40, () => true)).toEqual([]);
  });
});

describe('Hanzi finder records', () => {
  it('opens a glyph recorded in several libraries once, on its radical card', () => {
    expect(finderRecord('木', 'all', false)?.kind).toBe('Radicals');
    expect(finderRecord('木', 'Characters', false)?.kind).toBe('Characters');
  });

  it('keeps a single-library scope to that library\'s own records', () => {
    expect(finderRecord('你', 'Radicals', false)).toBeNull();
    expect(finderRecord('你', 'all', false)?.kind).toBe('Characters');
  });

  it('labels a gold radical form by its library and as a radical (阝 Component · Radical)', () => {
    expect(finderRecord('阝', 'all', false)?.kindLabel).toBe('Component · Radical');
    expect(finderRecord('口', 'Characters', false)?.kindLabel).toBe('Character · Radical');
    expect(finderRecord('木', 'all', false)?.kindLabel).toBe('Radical');
    expect(finderRecord('你', 'all', false)?.kindLabel).toBe('Character');
  });

  it('the Radicals filter shows every gold match: radical cards, component-radicals and character-radicals', () => {
    expect(finderRecord('木', 'Radicals', false)?.kindLabel).toBe('Radical');
    expect(finderRecord('阝', 'Radicals', false)?.kindLabel).toBe('Component · Radical');
    expect(finderRecord('⺊', 'Radicals', false)?.kindLabel).toBe('Component · Radical');
    expect(finderRecord('门', 'Radicals', false)?.kindLabel).toBe('Character · Radical');
    expect(finderRecord('你', 'Radicals', false)).toBeNull();
  });

  it('leaves Traditional records out unless the preference includes them', () => {
    expect(finderRecord('國', 'Characters', false)).toBeNull();
    expect(finderRecord('國', 'Characters', true)?.kind).toBe('Characters');
  });
});

describe('Find similar', () => {
  it('compares a glyph\'s own recorded strokes with the same metric, the glyph scoring itself highest', () => {
    const drawing = referenceDrawing(index, '木')!;
    expect(drawing).toHaveLength(4);
    expect(drawing.flat().every(([x, y]) => x >= 0.099 && x <= 0.901 && y >= 0.099 && y <= 0.901)).toBe(true);
    const [best] = findMatches(drawing, index);
    expect(best?.glyph).toBe('木');
    expect(best!.score).toBeGreaterThanOrEqual(95);
    // Excluding the source glyph leaves its look-alikes, best first.
    const similar = findMatches(drawing, index, glyph => glyph !== '木').map(r => r.glyph);
    expect(similar).not.toContain('木');
    expect(similar.slice(0, 5)).toContain('术');
  });

  it('never substitutes strokes for a glyph without recorded geometry', () => {
    expect(referenceDrawing(index, '䜙')).toBeNull();
    expect(finderCoversGlyph('䜙')).toBe(false);
    expect(finderCoversGlyph('齉')).toBe(true);
    expect(finderCoversGlyph('鸛')).toBe(true);
  });

  it('offers Find similar exactly for glyphs the index holds', () => {
    expect(finderMissing.missing).toEqual((file as FinderIndexFile & { missing: string[] }).missing);
    expect(finderCoversGlyph('木')).toBe(true);
    expect(finderCoversGlyph('肀')).toBe(Boolean(file.glyphs['肀']));
  });
});

describe('Radical variant forms in the finder', () => {
  it('⻏ (family #163 right-side form) has its own recorded strokes, so Find similar is offered', () => {
    expect(referenceDrawing(index, '⻏')).toHaveLength(2);
    expect(finderCoversGlyph('⻏')).toBe(true);
  });

  it('a ⻏ match opens the #163 card with exactly that form selected', () => {
    const hit = finderRecord('⻏', 'all', false);
    expect(hit?.kind).toBe('Radicals');
    expect(hit?.entry.radicalVariant).toBe('163-1');
    expect(finderDestination(hit!.kind, hit!.entry)).toEqual({ tab: 'Radicals', id: 'Radicals:邑', variant: '163-1' });
    expect(finderRecord('⻏', 'Characters', false)).toBeNull();
  });

  it('a form outlined only through a look-alike (⺿ via 艹) offers no Find similar', () => {
    expect(referenceDrawing(index, '⺿')).toBeNull();
    expect(finderCoversGlyph('⺿')).toBe(false);
  });
});
