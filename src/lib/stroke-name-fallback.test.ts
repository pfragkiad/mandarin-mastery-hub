import { describe, expect, it } from 'vitest';
import { strokeLabelsForGeometry } from './stroke-name-fallback';

const geometry = { strokes: ['horizontal path', 'vertical path', 'short path'],
  medians: [[[0, 0], [400, 0]], [[0, 0], [0, -400]], []] as Array<Array<[number, number]>> };

describe('every drawn stroke has a visible name', () => {
  it('keeps a basic estimate for every path after missing or failed name lookup', () => {
    const strokes = strokeLabelsForGeometry(geometry, null);
    expect(strokes.map(stroke => stroke.name)).toEqual(['横', '竖', '点']);
    expect(strokes.map(stroke => stroke.pinyin)).toEqual(['héng', 'shù', 'diǎn']);
    expect(strokes.every(stroke => stroke.estimated)).toBe(true);
    expect(strokes.map(stroke => stroke.path)).toEqual(geometry.strokes);
  });

  it('rejects a count-mismatched sequence instead of misaligning its first label', () => {
    const strokes = strokeLabelsForGeometry(geometry, [{ name: '捺', pinyin: 'nà' }]);
    expect(strokes[0]).toMatchObject({ name: '横', estimated: true });
    expect(strokes.every(stroke => stroke.name && stroke.pinyin && stroke.estimated)).toBe(true);
  });

  it('preserves slash alternatives and the provisional flag without changing paths', () => {
    const strokes = strokeLabelsForGeometry({ strokes: ['exact path'], medians: [[[0, 0], [400, 0]]] },
      [{ name: '横 / 提', pinyin: 'héng / tí', provisional: true, source: 'source comparison' }]);
    expect(strokes[0]).toMatchObject({ name: '横 / 提', pinyin: 'héng / tí', ambiguous: true,
      provisional: true, estimated: false, path: 'exact path' });
  });

  it('uses a basic estimate for a blank entry even within an otherwise complete sequence', () => {
    expect(strokeLabelsForGeometry({ strokes: ['path'], medians: [] }, [{ name: '', pinyin: '' }])[0])
      .toMatchObject({ name: '点', pinyin: 'diǎn', estimated: true, path: 'path' });
  });

  it('keeps mixed-length source alternatives explicitly estimated instead of promoting them to recorded names', () => {
    const strokes = strokeLabelsForGeometry({ strokes: ['exact path'], medians: [[[0, 0], [400, 0]]] },
      [{ name: '横提 / 横', pinyin: 'héng tí / héng', estimated: true, ambiguous: true, fallbackReason: 'source-name-conflict' }]);
    expect(strokes[0]).toMatchObject({ name: '横提 / 横', estimated: true, ambiguous: true, fallbackReason: 'source-name-conflict' });
  });
});
