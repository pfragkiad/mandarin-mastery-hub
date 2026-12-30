// Guards the out-of-the-box state of the "Sound chart links on cards" switch:
// a fresh browser (and Preferences -> Reset preferences, which writes this object)
// must show the sound-wave link beside every glyph card's speaker. Only an
// explicit stored `false` hides it, so the default can never drift to hidden.
import { describe, expect, it } from 'vitest';
import { defaultPreferences, vocabularySort, practiceProgressPicture, practiceCanvasMinimum, practiceCanvasSize, handwrittenFontSource, PRACTICE_PROGRESS_PICTURE_MIN, PRACTICE_PROGRESS_PICTURE_MAX } from './learning-preferences';

describe('universal study defaults', () => {
  it('enables Glyph quick cards for first visits', () => {
    expect(defaultPreferences.gridHints).toBe(true);
  });
  it('shows Hanzi, Pinyin and English for first visits', () => {
    expect(defaultPreferences.cardReveal).toBe('all');
    expect(defaultPreferences.pinyin).toBe(true);
    expect(defaultPreferences.meaning).toBe(true);
  });
  it('keeps an explicitly saved quick-card choice', () => {
    expect({ ...defaultPreferences, gridHints: false }.gridHints).toBe(false);
  });
});

describe('handwritten font source', () => {
  it('defaults to Device Kai and accepts only an explicit App web choice', () => {
    expect(defaultPreferences.handwrittenFontSource).toBe('device');
    expect(handwrittenFontSource(undefined)).toBe('device');
    expect(handwrittenFontSource('web')).toBe('web');
    expect(handwrittenFontSource('unknown')).toBe('device');
  });
});

describe('default Vocabulary sort order', () => {
  it('opens Words by HSK index when selected in Preferences', () => {
    expect(vocabularySort(undefined, 'hsk', 'word')).toBe('hsk');
  });
  it('preserves frequency order for older saved preferences and reset defaults', () => {
    expect(vocabularySort(undefined, defaultPreferences.wordSort, 'word')).toBe('rank');
  });
  it('lets an explicit frequency selection override the HSK default', () => {
    expect(vocabularySort('rank', 'hsk', 'word')).toBe('rank');
  });
  it('lets an explicit HSK selection override the frequency default', () => {
    expect(vocabularySort('hsk', 'rank', 'word')).toBe('hsk');
  });
  it('does not change phrase and idiom defaults', () => {
    expect(vocabularySort(undefined, 'hsk', 'phrase')).toBe('rank');
    expect(vocabularySort(undefined, 'hsk', 'idiom')).toBe('rank');
  });
});

describe('sound chart links default', () => {
  it('shows the links on cards for new visitors', () => {
    expect(defaultPreferences.soundChartLinks).toBe(true);
  });
});

// Guards the out-of-the-box state of the "External search links" switch: a fresh
// browser (and Preferences -> Reset preferences, which writes this object) must
// hide the card ↗ link and the details "Search on the internet" button. Every
// consumer checks `=== true`, so only an explicit stored `true` shows them.
describe('external search links default', () => {
  it('hides external search links for new visitors', () => {
    expect(defaultPreferences.cardExamplesLinks).toBe(false);
  });
});

// The progress tiles' preview box is dragged from the grip under the row. An unsaved
// preference must stay absent so Compact, Comfortable and phones each keep their own
// smaller default, and a saved drag must never escape the usable range.
describe('practice progress preview size', () => {
  it('keeps each display size default when nothing was dragged', () => {
    expect(practiceProgressPicture(undefined)).toBeNull();
    expect(practiceProgressPicture('70')).toBeNull();
    expect(practiceProgressPicture(Number.NaN)).toBeNull();
  });
  it('clamps a dragged size to the usable range', () => {
    expect(practiceProgressPicture(12)).toBe(PRACTICE_PROGRESS_PICTURE_MIN);
    expect(practiceProgressPicture(900)).toBe(PRACTICE_PROGRESS_PICTURE_MAX);
    expect(practiceProgressPicture(84)).toBe(84);
    expect(practiceProgressPicture(84.6)).toBe(85);
  });
});

describe('practice canvas resize minimum', () => {
  it('allows shrinking to one third of a narrow container', () => {
    expect(practiceCanvasMinimum(300)).toBe(100);
    expect(practiceCanvasMinimum(390)).toBe(130);
  });
  it('allows proportionally smaller canvases in wide containers', () => {
    expect(practiceCanvasMinimum(960)).toBe(160);
    expect(practiceCanvasMinimum(1200)).toBe(160);
  });
  it('restores a resized canvas below the old 240px minimum', () => {
    expect(practiceCanvasSize(100)).toBe(100);
    expect(practiceCanvasSize(160)).toBe(160);
  });
});
