import { describe, expect, it } from 'vitest';
import { practiceMode, practiceModeOptions } from './practice-mode';

describe('practice modes', () => {
  it('defaults to Trace (Watch merged into Trace) and accepts Recall', () => {
    expect(practiceMode(undefined)).toBe('trace');
    expect(practiceMode('trace')).toBe('trace');
    expect(practiceMode('recall')).toBe('recall');
    expect(practiceMode('other')).toBe('trace');
    expect(practiceMode('watch')).toBe('trace');
  });
  it('Recall hides the outline and shows a hint after 3 failed attempts', () => {
    expect(practiceModeOptions('recall')).toEqual({ showOutline: false, showHintAfterMisses: 3, highlightOnComplete: false });
  });
});