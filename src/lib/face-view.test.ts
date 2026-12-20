import { describe, expect, it } from 'vitest';
import type { CardReveal } from './learning-preferences';
import { faceViewToReveal, nextFaceView, restoredFaceView, revealToFaceView } from './face-view';

describe('face view (Hanzi · Pinyin · EN switches)', () => {
  it('maps every grid reveal mode to three switches and back', () => {
    const modes: CardReveal[] = ['all', 'meaning', 'hanzi', 'pinyin', 'pinyin-meaning', 'hanzi-pinyin'];
    for (const mode of modes) expect(faceViewToReveal(revealToFaceView(mode))).toBe(mode);
  });

  it('"Show only Hanzi" is hanzi on, pinyin and translation off', () => {
    expect(revealToFaceView('pinyin-meaning')).toEqual({ hanzi: true, pinyin: false, translations: false });
  });

  it('refuses pinyin as the only prompt', () => {
    expect(faceViewToReveal({ hanzi: false, pinyin: true, translations: false })).toBeNull();
  });

  it('restores legacy pinyin-only choices with Hanzi', () => {
    expect(revealToFaceView('hanzi-meaning')).toEqual({ hanzi: true, pinyin: true, translations: false });
    expect(restoredFaceView({ hanzi: false, pinyin: true, translations: false })).toEqual({ hanzi: true, pinyin: true, translations: true });
  });

  it('pinyin never prevents the last identifying prompt from being locked', () => {
    const view = { hanzi: true, pinyin: true, translations: false };
    expect(nextFaceView(view, 'hanzi')).toBe(view);
    expect(nextFaceView(view, 'pinyin')).toEqual({ hanzi: true, pinyin: false, translations: false });
    const english = { hanzi: false, pinyin: true, translations: true };
    expect(nextFaceView(english, 'translations')).toBe(english);
  });

  it('hiding all three has no grid mode', () => {
    expect(faceViewToReveal({ hanzi: false, pinyin: false, translations: false })).toBeNull();
  });

  it('a saved lesson choice with nothing shown restores everything shown', () => {
    expect(restoredFaceView({ hanzi: false, pinyin: false, translations: false })).toEqual({ hanzi: true, pinyin: true, translations: true });
    expect(restoredFaceView({ hanzi: false, pinyin: true, translations: true })).toEqual({ hanzi: false, pinyin: true, translations: true });
  });

  it('the last shown face cannot be switched off', () => {
    const onlyHanzi = { hanzi: true, pinyin: false, translations: false };
    expect(nextFaceView(onlyHanzi, 'hanzi')).toEqual(onlyHanzi);
    expect(nextFaceView(onlyHanzi, 'pinyin')).toEqual({ hanzi: true, pinyin: true, translations: false });
  });
});
