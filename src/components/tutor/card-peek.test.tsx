import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useCardPeek } from './card-peek';
import type { CardReveal } from '@/lib/learning-preferences';
import { WorkspaceProvider, useWorkspace } from './workspace';
import { render } from '@testing-library/react';
vi.mock('@/lib/catalog-store', () => ({ loadCatalog: async () => {}, catalog: { version: 1 } }));

describe('useCardPeek', () => {
  it.each(['pinyin', 'hanzi-pinyin', 'pinyin-meaning'] as const)('%s plays once when pinyin first appears, not for later reveal/hide or return', mode => {
    const play = vi.fn();
    const { result } = renderHook(() => useCardPeek(mode, 'p1'));
    act(() => result.current.reveal('a', play));
    expect(play).toHaveBeenCalledTimes(1);
    act(() => result.current.reveal('a', play));
    if (mode !== 'pinyin') act(() => result.current.reveal('a', play));
    expect(play).toHaveBeenCalledTimes(1);
    act(() => result.current.ensureRevealed('b'));
    expect(play).toHaveBeenCalledTimes(1);
    act(() => result.current.reveal('a', play));
    expect(play).toHaveBeenCalledTimes(2);
  });
  it('stays silent with Audio on reveal off', () => {
    const play = vi.fn();
    const { result } = renderHook(() => useCardPeek('pinyin-meaning', 'p1', false, false));
    act(() => result.current.reveal('a', play));
    expect(result.current.pinyinRevealed.has('a')).toBe(true);
    expect(play).not.toHaveBeenCalled();
  });
  it.each(['all', 'hanzi', 'meaning'] as const)('%s never autoplays already-visible pinyin', mode => {
    const play = vi.fn();
    const { result } = renderHook(() => useCardPeek(mode, 'p1'));
    act(() => result.current.reveal('a', play));
    expect(play).not.toHaveBeenCalled();
  });

  it.each(['hanzi-pinyin', 'pinyin-meaning'] as const)('%s cycles pinyin, all, hidden independently per card', mode => {
    const { result } = renderHook(() => useCardPeek(mode, 'p1'));
    act(() => result.current.reveal('a'));
    expect([...result.current.pinyinRevealed]).toEqual(['a']);
    expect(result.current.revealed.size).toBe(0);
    act(() => result.current.reveal('b'));
    act(() => result.current.reveal('a'));
    expect([...result.current.revealed]).toEqual(['a']);
    expect([...result.current.pinyinRevealed]).toEqual(['b']);
    act(() => result.current.reveal('a'));
    expect(result.current.revealed.size).toBe(0);
    expect([...result.current.pinyinRevealed]).toEqual(['b']);
  });
  it('remembering retains the pinyin-only stage across browsing and return reveals all', () => {
    let peek: ReturnType<typeof useCardPeek> | undefined;
    function Probe({ page }: { page: string }) { peek = useCardPeek('hanzi-pinyin', page, true); return null; }
    const { rerender } = render(<WorkspaceProvider><Probe page="p1"/></WorkspaceProvider>);
    act(() => peek?.reveal('a'));
    rerender(<WorkspaceProvider><Probe page="p2"/></WorkspaceProvider>);
    expect(peek?.pinyinRevealed.has('a')).toBe(true);
    act(() => peek?.ensureRevealed('a'));
    expect(peek?.revealed.has('a')).toBe(true);
    expect(peek?.pinyinRevealed.has('a')).toBe(false);
  });
  it('remembered reveals survive page changes and library unmounts, until toggled off', () => {
    let peek: ReturnType<typeof useCardPeek> | undefined;
    function Probe({ page }: { page: string }) { peek = useCardPeek('meaning', page, true); return null; }
    const { rerender, unmount } = render(<WorkspaceProvider><Probe page="p1"/></WorkspaceProvider>);
    act(() => peek?.reveal('Characters:好'));
    rerender(<WorkspaceProvider><Probe page="p2"/></WorkspaceProvider>);
    expect(peek?.revealed.has('Characters:好')).toBe(true);
    rerender(<WorkspaceProvider>{null}</WorkspaceProvider>);
    rerender(<WorkspaceProvider><Probe page="p1"/></WorkspaceProvider>);
    expect(peek?.revealed.has('Characters:好')).toBe(true);
    act(() => peek?.reveal('Characters:好'));
    expect(peek?.revealed.has('Characters:好')).toBe(false);
    act(() => peek?.reveal('Characters:好'));
    unmount();
    render(<WorkspaceProvider><Probe page="p1"/></WorkspaceProvider>);
    expect(peek?.revealed.size).toBe(0);
  });
  it('remembered reveals hide again when the mode changes or remembering is switched off', () => {
    let peek: ReturnType<typeof useCardPeek> | undefined;
    let workspace: ReturnType<typeof useWorkspace> | undefined;
    function Probe() { workspace = useWorkspace(); peek = useCardPeek(workspace.preferences.cardReveal, 'p1', true); return null; }
    render(<WorkspaceProvider><Probe/></WorkspaceProvider>);
    act(() => workspace?.setPreferences({ ...workspace.preferences, cardReveal: 'meaning', rememberCardReveals: true }));
    act(() => peek?.reveal('Characters:好'));
    expect(peek?.revealed.has('Characters:好')).toBe(true);
    // Switching the hidden-face mode re-hides every card.
    act(() => workspace?.setPreferences({ ...workspace!.preferences, cardReveal: 'hanzi' }));
    expect(peek?.revealed.size).toBe(0);
    act(() => peek?.reveal('Characters:好'));
    expect(peek?.revealed.has('Characters:好')).toBe(true);
    // Switching off "Remember revealed cards" re-hides every card too.
    act(() => workspace?.setPreferences({ ...workspace!.preferences, rememberCardReveals: false }));
    expect(peek?.revealed.size).toBe(0);
  });
  it('returning to a card reveals it even without remembering and never toggles it off', () => {
    const { result } = renderHook(() => useCardPeek('pinyin-meaning', 'p1', false));
    act(() => window.dispatchEvent(new CustomEvent('tutor:reveal-card', { detail: 'word:1' })));
    expect(result.current.revealed.has('word:1')).toBe(true);
    act(() => window.dispatchEvent(new CustomEvent('tutor:reveal-card', { detail: 'word:1' })));
    expect(result.current.revealed.has('word:1')).toBe(true);
  });
  it('a click in a Hide mode reveals only that card, never the panel', () => {
    const { result } = renderHook(() => useCardPeek('meaning', 'p1'));
    act(() => { result.current.reveal('a'); });
    expect(result.current.revealed.has('a')).toBe(true);
    expect(result.current.revealed.size).toBe(1);
    // A second click on the revealed card hides it again.
    act(() => { result.current.reveal('a'); });
    expect(result.current.revealed.size).toBe(0);
  });
  it('a click in Show all changes nothing (panel opens only via the details button)', () => {
    const { result } = renderHook(() => useCardPeek('all', 'p1'));
    act(() => { result.current.reveal('a'); });
    expect(result.current.revealed.size).toBe(0);
  });
  it('re-hides every card on page or mode change', () => {
    const { result, rerender } = renderHook(({ mode, key }: { mode: CardReveal; key: string }) => useCardPeek(mode, key), { initialProps: { mode: 'hanzi' as CardReveal, key: 'p1' } });
    act(() => { result.current.reveal('a'); });
    rerender({ mode: 'hanzi', key: 'p2' });
    expect(result.current.revealed.size).toBe(0);
    act(() => { result.current.reveal('a'); });
    rerender({ mode: 'pinyin', key: 'p2' });
    expect(result.current.revealed.size).toBe(0);
  });
});
