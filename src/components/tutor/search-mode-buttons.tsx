import { Button } from '@/components/ui/button';
import type { SearchChoice } from '@/lib/site-search';

const MODES: { value: SearchChoice | undefined; label: string; title: string }[] = [
  { value: undefined, label: 'Auto', title: 'Search Hanzi, then pinyin readings, then English meanings' },
  { value: 'pinyin', label: 'Pinyin', title: 'Search pinyin readings only' },
  { value: 'english', label: 'EN', title: 'Search English meanings only' },
];

/**
 * Shared joined Auto | Pinyin | EN switch with Exact under Pinyin, used inside every
 * reading-capable search box (Start, Search everything, Glyphs, Vocabulary).
 * Inputs: `choice` (undefined = Auto, the default) and whether the box holds Hanzi.
 * Hanzi input searches written forms directly, so the switch steps aside (disabled)
 * and Exact hides; the chosen mode stays for the next Latin query.
 */
export function SearchModeButtons({ choice, onChange, hanziInput }: { choice: SearchChoice | undefined; onChange: (next: SearchChoice | undefined) => void; hanziInput: boolean }) {
  const current = choice === 'exact' ? 'pinyin' : choice;
  return <><div className="search-language" role="group" aria-label="Search by">{MODES.map(mode => { const on = !hanziInput && current === mode.value; return <Button key={mode.label} type="button" variant="ghost" className={`search-toggle${on ? ' on' : ''}`} aria-pressed={on} disabled={hanziInput} title={hanziInput ? 'Hanzi search the characters directly' : mode.title} onClick={() => onChange(mode.value === 'pinyin' ? choice === 'exact' ? 'exact' : 'pinyin' : mode.value)}>{mode.label}</Button>; })}</div>{current === 'pinyin' && !hanziInput && <Button type="button" variant="ghost" className={`search-toggle${choice === 'exact' ? ' on' : ''}`} aria-pressed={choice === 'exact'} title="Match the exact pinyin reading only" onClick={() => onChange(choice === 'exact' ? 'pinyin' : 'exact')}>Exact</Button>}</>;
}
