import { act, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FormSwitchThumb } from './form-switch-thumb';

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('matches the selected tile after its width changes during a view-switch glide', () => {
  vi.useFakeTimers();
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { callback(0); return 1; });
  let width = 340;
  let resize = () => {};
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { resize = callback; }
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const tile = this.classList.contains('radical-form-choice');
    return { x: tile ? 7 : 0, y: tile ? 7 : 0, left: tile ? 7 : 0, top: tile ? 7 : 0, width: tile ? width : width * 2 + 20, height: tile ? 60 : 74, right: 0, bottom: 0, toJSON() {} };
  });
  const selector = <div className="radical-form-list"><FormSwitchThumb/><a className="radical-form-choice is-selected">Simplified</a></div>;
  const first = render(selector);
  act(() => vi.advanceTimersByTime(150));
  first.unmount();
  width = 240;
  const second = render(selector);
  width = 208;
  act(() => resize());
  act(() => vi.advanceTimersByTime(400));
  expect(second.container.querySelector<HTMLElement>('.form-switch-thumb')?.style.width).toBe('208px');
});