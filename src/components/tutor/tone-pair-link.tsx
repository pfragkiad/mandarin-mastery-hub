import { useEffect, useState, type MouseEvent, type SyntheticEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { AudioLines, ChevronRight } from 'lucide-react';
import { detailTrail, historyEntry } from '@/lib/detail-trail';
import { exampleToneRule, loadTonePairForWord, type TonePairExample } from '@/lib/tone-pairs';
import type { Word } from '@/lib/mandarin';

const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Word counterpart of SoundChartLink: same icon/style, exact word ID and whole-word
 * recording, never a spelling-only match. A word starting with a contextual 一/不 is not in
 * the matrix, so its link opens that word under its own Tone changes case instead. Only the current word is enriched; Tile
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
  if (!row || row.vocabularyEntryId !== word.id || row.headword !== word.hanzi || row.sourceReading !== word.pinyin || !row.audio || row.audio.url !== word.audio?.url) return null;
  const rule = row.inPairMatrix ? null : exampleToneRule(row);
  const label = `Open ${word.hanzi} in ${rule ? 'Tone changes' : 'Tone pairs'}`;
  const icon = <><AudioLines/><ChevronRight className="sound-chart-link-arrow" aria-hidden/></>;
  const remember = () => {
    const step = { label: word.hanzi, href: historyEntry(), lang: 'zh-CN' as const };
    if (variant === 'tile') detailTrail.replace(step);
    else detailTrail.push(step);
  };
  if (variant === 'tile') {
    const open = (event: SyntheticEvent) => { event.stopPropagation(); event.preventDefault(); remember(); void (rule ? navigate({ to: '/pinyin/tone-changes', search: { rule, example: row.id } }) : navigate({ to: '/pinyin/tone-pairs', search: { pair: row.pair, example: row.id } })); };
    return <span role="link" tabIndex={0} className="sound-chart-link is-tile" aria-label={label} title={label} onClick={open} onKeyDown={event => { if (event.key === 'Enter') open(event); }}>{icon}</span>;
  }
  if (rule) return <Link to="/pinyin/tone-changes" search={{ rule, example: row.id }} className="sound-chart-link" aria-label={label} title={label}
    onClick={event => { if (plainClick(event)) remember(); }}>{icon}</Link>;
  return <Link to="/pinyin/tone-pairs" search={{ pair: row.pair, example: row.id }} className="sound-chart-link" aria-label={label} title={label}
    onClick={event => { if (plainClick(event)) remember(); }}>{icon}</Link>;
}