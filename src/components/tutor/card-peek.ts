import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CardReveal } from '@/lib/learning-preferences';
import { revealToFaceView } from '@/lib/face-view';
import { useSessionCardReveals } from './workspace';

/**
 * Per-card "peek" state for the Hide modes on library grids.
 *
 * In modes 2/4, clicks reveal pinyin, then the rest, then re-hide; other Hide modes toggle in place
 * (self-check). Clicks never open the detail panel — the panel is reachable
 * only through the card's details button, which shows every answer at once.
 *
 * Inputs: mode, browsing reset key and optional session remembering. Local peeks
 * reset with browsing; remembered exact IDs survive routes until explicitly hidden.
 * Return-to-card events ensure visibility without accidentally toggling it off.
 */
export function useCardPeek(mode: CardReveal, resetKey: string, remember = false, audioOnReveal = true) {
  const session = useSessionCardReveals();
  const [local, setLocal] = useState<ReadonlyMap<string, 1 | 2>>(() => new Map());
  const stages = remember && session ? session.stages : local;
  const setStages = remember && session ? session.setStages : setLocal;
  const { revealed, pinyinRevealed } = useMemo(() => {
    const revealed = new Set<string>();
    const pinyinRevealed = new Set<string>();
    for (const [id, stage] of stages) {
      if (stage === 2) revealed.add(id); else pinyinRevealed.add(id);
    }
    return { revealed, pinyinRevealed };
  }, [stages]);
  const key = `${mode}|${resetKey}`;
  const [prevKey, setPrevKey] = useState(key);
  // Reset during render so a changed page or mode never paints old local peeks.
  if (prevKey !== key) { setPrevKey(key); if (!remember) setLocal(new Map()); }
  const hiding = mode !== 'all';
  const ensureRevealed = useCallback((id: string) => {
    if (!hiding || !id) return;
    setStages(prev => prev.get(id) === 2 ? prev : new Map([...prev, [id, 2]]));
  }, [hiding, setStages]);
  useEffect(() => {
    const onReturn = (event: Event) => ensureRevealed((event as CustomEvent<string>).detail);
    window.addEventListener('tutor:reveal-card', onReturn);
    return () => window.removeEventListener('tutor:reveal-card', onReturn);
  }, [ensureRevealed]);
  /** Pinyin-hidden presets have a three-step cycle; all other presets keep two. */
  const reveal = useCallback((id: string, onPinyinReveal?: () => void) => {
    if (!hiding) return;
    // Playback belongs to the user click, never a state updater (which React may replay).
    // Only the hidden-to-visible pinyin transition speaks; returns and later stages stay silent.
    if (audioOnReveal && !revealToFaceView(mode).pinyin && !stages.has(id)) onPinyinReveal?.();
    setStages(prev => {
      const next = new Map(prev);
      const stage = prev.get(id);
      if (stage === 2) next.delete(id);
      else next.set(id, stage === 1 || (mode !== 'hanzi-pinyin' && mode !== 'pinyin-meaning') ? 2 : 1);
      return next;
    });
  }, [hiding, mode, setStages, stages, audioOnReveal]);
  return { hiding, revealed, pinyinRevealed, reveal, ensureRevealed };
}
