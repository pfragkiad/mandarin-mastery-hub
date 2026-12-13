import { describe, expect, it } from 'vitest';
import { progressPictureSize, strokeStatusMayWrap } from './stroke-progress-layout';

describe('progress preview fitting', () => {
  it('keeps one-, two- and three-word names on one line, allowing longer names to wrap', () => {
    expect(strokeStatusMayWrap('piě')).toBe(false);
    expect(strokeStatusMayWrap('héng zhé')).toBe(false);
    expect(strokeStatusMayWrap('héng zhé gōu')).toBe(false);
    expect(strokeStatusMayWrap('héng zhé wān gōu')).toBe(true);
  });
  it('shrinks the preview to leave room for the measured status', () => {
    expect(progressPictureSize(280, 202, 104, 64)).toBe(78);
  });
  it('never shrinks below the decomposition tile or exceeds the normal preview', () => {
    expect(progressPictureSize(280, 250, 104, 64)).toBe(64);
    expect(progressPictureSize(500, 200, 104, 64)).toBe(104);
  });
});