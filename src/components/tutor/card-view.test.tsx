import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const navigate = vi.fn();
let search: Record<string, unknown> = {};
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate, useSearch: () => search }));

import { parseCardView, resolveCardView, useCardView } from './card-view';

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
    ['Usage → Decomposition', (card: ReturnType<typeof useCardView>) => card.setView('decomposition'), { word: 'w1', card: 'decomposition' }],
    ['Usage → Etymology', (card: ReturnType<typeof useCardView>) => card.setView('etymology'), { word: 'w1', card: 'etymology' }],
    ['Trace → Recall', (card: ReturnType<typeof useCardView>) => card.setMode('recall'), { word: 'w1', mode: 'recall' }],
    ['Usage → Draw Recall atomically', (card: ReturnType<typeof useCardView>) => card.openPractice('recall'), { word: 'w1', card: 'practice', mode: 'recall' }],
    ['Usage → Draw Trace atomically', (card: ReturnType<typeof useCardView>) => card.openPractice('trace'), { word: 'w1', card: 'practice' }],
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

/** Owner rule: the card has four tabs — Usage, Practice, Decomposition, Etymology. */
describe('four card tabs', () => {
  it('reads each tab from the URL and treats anything else as Usage', () => {
    expect(['practice', 'decomposition', 'etymology', undefined, 'strokes'].map(parseCardView)).toEqual(['practice', 'decomposition', 'etymology', 'details', 'details']);
  });
  it('never opens a tab with nothing recorded', () => {
    const all = { usageEmpty: false, decomposition: true, etymology: true };
    expect(resolveCardView('etymology', all)).toBe('etymology');
    expect(resolveCardView('etymology', { ...all, etymology: false })).toBe('details');
    expect(resolveCardView('decomposition', { ...all, decomposition: false })).toBe('details');
    expect(resolveCardView('decomposition', { usageEmpty: true, decomposition: false, etymology: true })).toBe('practice');
    expect(resolveCardView('decomposition', { ...all, usageEmpty: true })).toBe('decomposition');
  });

  it('never opens Draw without a recorded outline', () => {
    const all = { usageEmpty: false, decomposition: true, etymology: true, draw: false };
    expect(resolveCardView('practice', all)).toBe('details');
    expect(resolveCardView('details', { ...all, usageEmpty: true })).toBe('decomposition');
    expect(resolveCardView('practice', { ...all, usageEmpty: true, decomposition: false })).toBe('etymology');
    // Nothing recorded at all: the card stays on Usage instead of an empty writing square.
    expect(resolveCardView('details', { usageEmpty: true, decomposition: false, etymology: false, draw: false })).toBe('details');
    expect(resolveCardView('practice', { usageEmpty: true, decomposition: false, etymology: false, draw: false })).toBe('details');
  });
});

/** Owner rule: a card whose Usage tab has nothing to show opens Practice directly. */
describe('empty Usage face', () => {
  it('keeps 杲 Usage available for its recorded 桌 parent even before the selected body mounts', async () => {
    const { render, screen, act } = await import('@testing-library/react');
    const { useEmptyUsage } = await import('./card-view');
    vi.useFakeTimers();
    function Probe({ count }: { count: number }) {
      const usage = useEmptyUsage('Characters:杲');
      return <><div ref={usage.ref} hidden><div className="example-tabs"><button role="tab" disabled={count === 0} aria-disabled={count === 0}>In a character ({count})</button></div></div><output>{String(usage.empty)}</output></>;
    }
    try {
      const { rerender } = render(<Probe count={0}/>);
      act(() => { vi.advanceTimersByTime(1000); });
      expect(screen.getByRole('status').textContent).toBe('true');
      await act(async () => { rerender(<Probe count={1}/>); });
      act(() => { vi.advanceTimersByTime(1000); });
      expect(screen.getByRole('status').textContent).toBe('false');
    } finally { vi.useRealTimers(); }
  });
  it('ignores an all-empty example tab row and recovers when recorded usage arrives', async () => {
    const { render, screen, act } = await import('@testing-library/react');
    const { useEmptyUsage } = await import('./card-view');
    vi.useFakeTimers();
    function Probe({ loaded = false, content = false }: { loaded?: boolean; content?: boolean }) {
      const usage = useEmptyUsage('record-艮');
      return <div><div ref={usage.ref}><div className="example-tabs">In a word (0)</div>{!loaded && <div aria-busy="true">Loading</div>}{content && <section className="example-tab-panel">Recorded word</section>}</div><output>{String(usage.empty)}</output></div>;
    }
    try {
      const { rerender } = render(<Probe/>);
      act(() => { vi.advanceTimersByTime(1000); });
      expect(screen.getByRole('status').textContent).toBe('false');
      await act(async () => { rerender(<Probe loaded/>); });
      act(() => { vi.advanceTimersByTime(1000); });
      expect(screen.getByRole('status').textContent).toBe('true');
      await act(async () => { rerender(<Probe loaded content/>); });
      expect(screen.getByRole('status').textContent).toBe('false');
    } finally {
      vi.useRealTimers();
    }
  });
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
