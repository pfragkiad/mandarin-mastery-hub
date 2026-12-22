import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { useDetailSheetResize } from './detail-sheet';

afterEach(() => { cleanup(); localStorage.clear(); });

it('leaves the search window on its automatic height until a height is remembered', () => {
  const hook = renderHook(() => useDetailSheetResize('tutor-search-width', 'tutor-search-height', false));
  // No remembered height means no inline --detail-sheet-height, so the window's auto
  // height (grow with the results, capped by the screen) applies.
  expect(hook.result.current.height).toBeNull();
  expect(hook.result.current.style).toBeUndefined();
  act(() => { hook.result.current.reset(); });
  expect(hook.result.current.height).toBeNull();
});

it('ignores remembered compact dimensions in Show all and restores them in Compact', () => {
  localStorage.setItem('tutor-search-width', '610');
  localStorage.setItem('tutor-search-height', '700');
  const hook = renderHook(({ expanded }) => useDetailSheetResize('tutor-search-width', 'tutor-search-height', expanded), { initialProps: { expanded: false } });
  expect(hook.result.current.width).toBe(610);
  expect(hook.result.current.height).toBe(700);
  hook.rerender({ expanded: true });
  expect(hook.result.current.width).toBeNull();
  expect(hook.result.current.height).toBeNull();
  act(() => { hook.result.current.reset(); });
  hook.rerender({ expanded: false });
  expect(hook.result.current.width).toBe(610);
  expect(hook.result.current.height).toBe(700);
});