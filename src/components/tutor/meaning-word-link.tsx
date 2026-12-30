import type { SyntheticEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { vocabularyKind, type Word } from '@/lib/mandarin';
import { openDetailsHint } from '@/lib/tile-hints';

/** Inline clickable word reference inside MeaningText. Uses role="link" (like TileSpeaker
 * and SoundChartLink's tile variant) so it is valid HTML both inside clickable card
 * <button> faces and inside detail headings/popups, and stops propagation so activating
 * the link never opens the surrounding card instead. */
export function MeaningWordLink({ word, text, className }: { word: Word; text: string; className?: string }) {
  const navigate = useNavigate();
  const tab = vocabularyKind(word);
  const label = openDetailsHint(word.hanzi, tab);
  const open = (event: SyntheticEvent) => {
    event.stopPropagation();
    event.preventDefault();
    void navigate({ to: '/vocabulary', search: { tab, word: word.id }, resetScroll: false });
  };
  return <span
    role="link"
    tabIndex={0}
    lang="zh-CN"
    className={className ? `meaning-word-link ${className}` : 'meaning-word-link'}
    title={label}
    aria-label={label}
    onClick={open}
    onKeyDown={event => { if (event.key === 'Enter') open(event); }}
  >{text}</span>;
}