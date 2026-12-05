import { useEffect, useState, type MouseEvent, type SyntheticEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { AudioLines, ArrowUpRight } from 'lucide-react';
import { detailTrail, historyEntry } from '@/lib/detail-trail';
import { loadTonePairForWord, type TonePairExample } from '@/lib/tone-pairs';
import type { Word } from '@/lib/mandarin';

const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Word counterpart of SoundChartLink: same icon/style, exact word ID and whole-word
 * recording, never a spelling-only match. Only the current word is enriched; Tile
 * activation stays inside the owning button without opening its Details as well. */
export function TonePairLink({ word, variant }: { word: Word; variant: 'tile' | 'header' }) {
  const [row, setRow] = useState<TonePairExample | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    let live = true;
    if (Array.from(word.hanzi).length !== 2) return;
    loadTonePairForWord(word).then(exact => {
      if (live) setRow(exact ?? null);
    }, () => {});
    return () => { live = false; };
  }, [word]);
  if (!row || row.vocabularyEntryId !== word.id || row.headword !== word.hanzi || row.sourceReading !== word.pinyin || row.audio.url !== word.audio?.url) return null;
  const search = { pair: row.pair, example: row.id };
  const label = `Open ${word.hanzi} in Tone pairs`;
  const icon = <><AudioLines/><ArrowUpRight className="sound-chart-link-arrow" aria-hidden/></>;
  const remember = () => {
    const step = { label: word.hanzi, href: historyEntry(), lang: 'zh-CN' as const };
    if (variant === 'tile') detailTrail.replace(step);
    else detailTrail.push(step);
  };
  if (variant === 'tile') {
    const open = (event: SyntheticEvent) => { event.stopPropagation(); event.preventDefault(); remember(); void navigate({ to: '/pinyin/tone-pairs', search }); };
    return <span role="link" tabIndex={0} className="sound-chart-link is-tile" aria-label={label} title={label} onClick={open} onKeyDown={event => { if (event.key === 'Enter') open(event); }}>{icon}</span>;
  }
  return <Link to="/pinyin/tone-pairs" search={search} className="sound-chart-link" aria-label={label} title={label}
    onClick={event => { if (plainClick(event)) remember(); }}>{icon}</Link>;
}