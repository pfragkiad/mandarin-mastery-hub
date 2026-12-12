import { Fragment, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { getSpokenWord, spokenGlyphRange, subscribeSpokenWord } from '@/lib/spoken-word';
import type { PinyinPiece, PinyinTokenPieces } from '@/lib/phrase-pinyin-align';

/**
 * Spoken-word highlight for sentences read by browser speech: while the computer voice reads
 * a sentence, the word it is saying gets ONE border around its characters and one around its
 * pinyin (hover stays per character, in grey — the two never look alike).
 *
 * useSpokenRange — inputs: the exact spoken text, the speaker's owner id (null = match by
 *   text) and optional per-glyph word groups. Returns the [from, to) glyph range being spoken
 *   or null. It subscribes to the shared store through a primitive snapshot, so a sentence
 *   that is not being read never rerenders as speech advances elsewhere.
 * wrapSpoken — wraps nodes[from, to) in the single-border span; nodes must carry keys.
 * spokenPinyin — the pinyin line flattened (spaces and punctuation as their own nodes) so one
 *   border can span syllables recorded as separate tokens ("bà ba"); `piece` renders one
 *   paired syllable exactly as the caller does when nothing is spoken.
 */
export function useSpokenRange(text: string, owner: string | null, groups?: readonly (number | null | undefined)[]): [number, number] | null {
  const key = useSyncExternalStore(subscribeSpokenWord, () => {
    const range = spokenGlyphRange(getSpokenWord(), text, owner, groups);
    return range ? `${range[0]}-${range[1]}` : '';
  }, () => '');
  return useMemo(() => {
    if (!key) return null;
    const [from, to] = key.split('-').map(Number);
    return from == null || to == null ? null : [from, to];
  }, [key]);
}

export function wrapSpoken(nodes: ReactNode[], from: number, to: number): ReactNode[] {
  if (from < 0 || to <= from) return nodes;
  return [...nodes.slice(0, from), <span key="spoken" className="sentence-word-speaking">{nodes.slice(from, to)}</span>, ...nodes.slice(to)];
}

export function spokenPinyin(tokens: readonly PinyinTokenPieces[], spokenPairs: ReadonlySet<number>, piece: (piece: PinyinPiece, key: string) => ReactNode): ReactNode[] {
  const flat: ReactNode[] = [];
  let first = -1; let last = -1;
  tokens.forEach((token, t) => {
    if (t > 0) flat.push(<Fragment key={`s${t}`}> </Fragment>);
    if (token.leading) flat.push(<Fragment key={`l${t}`}>{token.leading}</Fragment>);
    token.pieces.forEach((p, i) => {
      if (p.pair != null && spokenPairs.has(p.pair)) { if (first < 0) first = flat.length; last = flat.length; }
      flat.push(p.pair == null ? <span key={`${t}-${i}`}>{p.text}</span> : piece(p, `${t}-${i}`));
    });
    if (token.trailing) flat.push(<Fragment key={`t${t}`}>{token.trailing}</Fragment>);
  });
  return wrapSpoken(flat, first, last + 1);
}
