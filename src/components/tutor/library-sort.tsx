import { Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FilterSelect } from './filter-select';
import type { LibrarySort as Sort } from '@/lib/library-order';

export type LibrarySortControl = { value: Sort; words?: boolean; onChange: (sort: Sort) => void; onReshuffle: () => void };

/** The same whole-deck reshuffle action is shared by the desktop dropdown,
 * mobile View sheet and mobile pagination row. */
export function ReshuffleButton({ onReshuffle }: { onReshuffle: () => void }) {
  return <Button type="button" variant="ghost" size="icon" aria-label="Reshuffle" title="Reshuffle the whole deck" onClick={onReshuffle}><Shuffle/></Button>;
}

/** Immediate shared control; caller owns URL mode/seed and resets page/selection.
 * Desktop keeps the explicit dropdown. The mobile View sheet uses the same segmented
 * button language as Hanzi/Pinyin/EN, with a separate action to draw a new shuffled order. */
export function LibrarySort({ value, words = false, onChange, onReshuffle, layout = 'dropdown' }: LibrarySortControl & { layout?: 'dropdown' | 'segmented' }) {
  const normalized: Sort = value === 'hsk' ? 'rank' : value;
  const items: { value: Sort; label: string; shortLabel: string }[] = [
    // Words/Phrases: the default order IS the recorded HSK index, not frequency.
    { value: 'rank', label: words ? 'HSK index' : 'Frequency rank', shortLabel: words ? 'HSK index' : 'Frequency' },
    { value: 'pinyin', label: 'Pinyin', shortLabel: 'Pinyin' },
    { value: 'random', label: 'Shuffle', shortLabel: 'Shuffle' },
  ];
  if (layout === 'segmented') return <div className="library-sort-segmented">
    <div className="face-toggles is-toolbar library-sort-segments" role="group" aria-label="Sort order">
      {items.map(item => <button key={item.value} type="button" className="face-toggle" aria-pressed={normalized === item.value} title={`Sort by ${item.label}`} onClick={() => onChange(item.value)}>{item.shortLabel}</button>)}
    </div>
    {normalized === 'random' && <Button type="button" variant="outline" className="library-sheet-reshuffle" onClick={onReshuffle}><Shuffle/>Reshuffle</Button>}
  </div>;
  return <div className="flex shrink-0 items-center gap-1">
    <FilterSelect
      value={normalized}
      onValueChange={next => { if (next === 'rank' || next === 'pinyin' || next === 'hsk' || next === 'random') onChange(next); }}
      ariaLabel="Sort order"
      label="Sort"
      className="min-w-44 font-medium"
      items={items.map(({ value, label }) => ({ value, label }))}
    />
    {normalized === 'random' && <ReshuffleButton onReshuffle={onReshuffle}/>}
  </div>;
}
