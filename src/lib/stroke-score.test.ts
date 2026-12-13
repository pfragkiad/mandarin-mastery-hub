import { describe, expect, it } from 'vitest';
import { characterScore, completionWord, finishedResult, mistakeNote, strokeColor, strokeScore, strokeAccuracyGrade, resultHasSuccessTick } from './stroke-score';

describe('stroke accuracy', () => {
  it('uses the yellow middle band for an overall 78% result', () => {
    expect(strokeAccuracyGrade(78)).toBe('medium');
  });
  it('shows an overall success tick from 90% but not at 78% or below the threshold', () => {
    expect(resultHasSuccessTick({ kind: 'score', percent: 90, mistakes: 1 })).toBe(true);
    expect(resultHasSuccessTick({ kind: 'score', percent: 100, mistakes: 0 })).toBe(true);
    for (const percent of [0, 78, 89]) expect(resultHasSuccessTick({ kind: 'score', percent, mistakes: 7 })).toBe(false);
    expect(resultHasSuccessTick({ kind: 'shown' })).toBe(false);
    expect(resultHasSuccessTick(null)).toBe(false);
  });
  it('grades individual strokes green from 90% upward', () => {
    expect(strokeAccuracyGrade(90)).toBe('high');
    expect(strokeAccuracyGrade(100)).toBe('high');
    expect(strokeAccuracyGrade(89)).not.toBe('high');
  });
  it('grades individual strokes amber from 50% to 89%', () => {
    for (const score of [50, 75, 89]) expect(strokeAccuracyGrade(score)).toBe('medium');
    expect(strokeAccuracyGrade(49)).not.toBe('medium');
  });
  it('grades individual strokes red below 50%, including 0%', () => {
    for (const score of [0, 25, 49]) expect(strokeAccuracyGrade(score)).toBe('low');
    expect(strokeAccuracyGrade(50)).not.toBe('low');
  });
  it('keeps unscored strokes neutral instead of inventing accuracy', () => {
    expect(strokeAccuracyGrade(null)).toBeNull();
    expect(strokeAccuracyGrade(undefined)).toBeNull();
  });
  it('a stroke with no mistakes scores 100%', () => expect(strokeScore(0)).toBe(100));
  it('each mistake costs 25% and never goes below 0%', () => { expect(strokeScore(1)).toBe(75); expect(strokeScore(5)).toBe(0); });
  it('Recall scores 0% once 3 failed attempts trigger the stroke hint, while Trace keeps 25% at 3 mistakes', () => {
    expect(strokeScore(2, 'recall')).toBe(50);
    expect(strokeScore(3, 'recall')).toBe(0);
    expect(strokeScore(4, 'recall')).toBe(0);
    expect(strokeScore(3, 'trace')).toBe(25);
  });
  it('character score averages stroke scores', () => expect(characterScore([100, 75, 50])).toBe(75));
  it('a finished character with drawn strokes reports its total accuracy', () => expect(finishedResult([100, null, 50], [0, null, 2])).toEqual({ kind: 'score', percent: 75, mistakes: 2 }));
  it('mistakes on strokes that were not hand-drawn are not counted', () => expect(finishedResult([100, null], [1, 3])).toEqual({ kind: 'score', percent: 100, mistakes: 1 }));
  it('the tile reads "(1 mistake)", "(3 mistakes)", or nothing when there were none', () => { expect(mistakeNote(1)).toBe(' (1 mistake)'); expect(mistakeNote(3)).toBe(' (3 mistakes)'); expect(mistakeNote(0)).toBe(''); });
  it('a round that was not wholly hand-drawn completes with "Complete.", never "Perfect!"', () => expect(completionWord(null)).toBe('Complete.'));
  it('a finished character with no drawn strokes reads "shown"', () => expect(finishedResult([null, null])).toEqual({ kind: 'shown' }));
  it('100% completes with "Perfect!", anything lower with "Complete."', () => { expect(completionWord(100)).toBe('Perfect!'); expect(completionWord(99)).toBe('Complete.'); });
  it('neighbouring strokes get different colours', () => expect(strokeColor(0, 'dark')).not.toBe(strokeColor(1, 'dark')));
});
