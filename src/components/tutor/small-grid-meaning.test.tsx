import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SmallGridMeaning } from './small-grid-meaning';
import { MeaningHanziHidden } from './meaning-text';

const measurement = vi.hoisted(() => ({ lines: vi.fn<(element: HTMLElement) => number>() }));
vi.mock('./use-side-fit', () => ({ lineCount: measurement.lines }));

describe('Small-grid translation limits', () => {
  it('masks Hanzi in the progress translation and its hover title in Recall', () => {
    measurement.lines.mockReturnValue(1);
    const { container } = render(<MeaningHanziHidden.Provider value><SmallGridMeaning text="variant of 九; nine"/></MeaningHanziHidden.Provider>);
    expect(container.textContent).not.toContain('九');
    expect(container.querySelector('[title]')?.getAttribute('title')).toBe('variant of …; nine');
  });
  it('drops trailing translations when they occupy more than three lines', () => {
    measurement.lines.mockImplementation(element => element.textContent?.includes('last meaning') ? 4 : 3);
    const { container } = render(<SmallGridMeaning text="first meaning; second meaning; last meaning"/>);
    expect(container.textContent).toBe('first meaning; second meaning');
  });

  it('keeps all translations when they occupy exactly three lines', () => {
    measurement.lines.mockReturnValue(3);
    const { container } = render(<SmallGridMeaning text="first meaning; second meaning; last meaning"/>);
    expect(container.textContent).toBe('first meaning; second meaning; last meaning');
  });

  it('keeps a sole translation even when it occupies more than three lines', () => {
    measurement.lines.mockReturnValue(5);
    const { container } = render(<SmallGridMeaning text="one complete translation (with an internal; explanation)"/>);
    expect(container.textContent).toBe('one complete translation (with an internal; explanation)');
  });
});