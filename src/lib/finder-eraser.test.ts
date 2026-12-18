import { describe, expect, it } from 'vitest';
import { eraseFinderStrokes } from './finder-eraser';
import type { FinderStroke } from './hanzi-finder';

describe('Finder whole-stroke eraser', () => {
  const top: FinderStroke = [[0.1, 0.2], [0.9, 0.2]];
  const bottom: FinderStroke = [[0.1, 0.8], [0.9, 0.8]];
  it('erases the touched stroke, retaining the other stroke and its outline identity', () => {
    const kept = eraseFinderStrokes([top, bottom], [0.5, 0.21], [0.5, 0.21], 0.04);
    expect(kept).toEqual([bottom]);
    expect(kept[0]).toBe(bottom);
  });
  it('does not erase or create strokes on empty space', () => {
    expect(eraseFinderStrokes([top, bottom], [0.5, 0.5], [0.6, 0.5], 0.04)).toEqual([top, bottom]);
    expect(eraseFinderStrokes([], [0.5, 0.5], [0.6, 0.5], 0.04)).toEqual([]);
  });
  it('catches strokes crossed between fast drag events', () => {
    expect(eraseFinderStrokes([top, bottom], [0.5, 0], [0.5, 1], 0.04)).toEqual([]);
  });
  it('erases single-point strokes without touching distant collinear strokes', () => {
    const dot: FinderStroke = [[0.5, 0.5]];
    expect(eraseFinderStrokes([dot, top], [0.5, 0.5], [0.5, 0.5], 0.04)).toEqual([top]);
    expect(eraseFinderStrokes([top], [0.95, 0.2], [1, 0.2], 0.04)).toEqual([top]);
  });
});