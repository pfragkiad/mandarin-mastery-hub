import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const navigate = vi.fn();
let search: Record<string, unknown> = {};
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate, useSearch: () => search }));

import { useCardView } from './card-view';

/** Owner rule: Details, Practice, Trace, Recall and a word's characters are one card, so
 *  switching between them must never add a history entry. */
describe('unified record card URL state', () => {
  beforeEach(() => { navigate.mockClear(); search = {}; });

  it('opens on Details in Trace unless the URL says otherwise', () => {
    expect(renderHook(() => useCardView()).result.current).toMatchObject({ view: 'details', mode: 'trace', focus: 0 });
    search = { card: 'practice', mode: 'recall', focus: 2 };
    expect(renderHook(() => useCardView()).result.current).toMatchObject({ view: 'practice', mode: 'recall', focus: 2 });
  });

  it.each([
    ['Details → Practice', (card: ReturnType<typeof useCardView>) => card.setView('practice'), { word: 'w1', card: 'practice' }],
    ['Trace → Recall', (card: ReturnType<typeof useCardView>) => card.setMode('recall'), { word: 'w1', mode: 'recall' }],
    ['next character of a word', (card: ReturnType<typeof useCardView>) => card.setFocus(1), { word: 'w1', focus: 1 }],
  ])('replaces the history entry for %s', (_name, act, expected) => {
    search = { word: 'w1' };
    act(renderHook(() => useCardView()).result.current);
    expect(navigate).toHaveBeenCalledTimes(1);
    const call = navigate.mock.calls[0]![0] as { replace: boolean; search: (previous: Record<string, unknown>) => Record<string, unknown> };
    expect(call.replace).toBe(true);
    expect(call.search({ word: 'w1' })).toEqual(expected);
  });

  it('returning to Details keeps the record and character position and drops the Practice face', () => {
    search = { id: 'Characters:好', card: 'practice', focus: 1 };
    renderHook(() => useCardView()).result.current.setView('details');
    const call = navigate.mock.calls[0]![0] as { replace: boolean; search: (previous: Record<string, unknown>) => Record<string, unknown> };
    expect(call.replace).toBe(true);
    expect(call.search(search)).toEqual({ id: 'Characters:好', focus: 1 });
  });
});

/** Owner rule: a card whose Usage tab has nothing to show opens Learn & Practice directly. */
describe('empty Usage face', () => {
  it.each([
    ['nothing recorded', false, true],
    ['recorded content', true, false],
  ])('reports %s', async (_name, filled, expected) => {
    const { render, screen, act } = await import('@testing-library/react');
    const { useEmptyUsage } = await import('./card-view');
    vi.useFakeTimers();
    function Probe() {
      const usage = useEmptyUsage('record-1');
      return <div><div ref={usage.ref}>{filled ? <p>In a phrase</p> : null}</div><output>{String(usage.empty)}</output></div>;
    }
    render(<Probe/>);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByRole('status').textContent).toBe(String(expected));
    vi.useRealTimers();
  });
});
