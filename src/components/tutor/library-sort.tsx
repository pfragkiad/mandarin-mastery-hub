import { Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { LibrarySort as Sort } from '@/lib/library-order';

export type LibrarySortControl = { value: Sort; words?: boolean; /** Words tab: opens on empirical Frequency rank and keeps HSK index beside it. */ wordFrequency?: boolean; onChange: (sort: Sort) => void; onReshuffle: () => void };

/** The same whole-deck reshuffle action is shared by the desktop toolbar,
 * mobile View sheet and mobile pagination row. */
export function ReshuffleButton({ onReshuffle }: { onReshuffle: () => void }) {
  return <Button type="button" variant="ghost" size="icon" aria-label="Reshuffle" title="Reshuffle the whole deck" onClick={onReshuffle}><Shuffle/></Button>;
}

/** Immediate shared control; caller owns URL mode/seed and resets page/selection.
 * Desktop and the mobile View sheet use the same segmented choices as Hanzi/Pinyin/EN.
 * Shuffle is an order choice; Reshuffle is its separate action, compact on the toolbar
 * and full-width in the sheet. */
export function LibrarySort({ value, words = false, wordFrequency = false, onChange, onReshuffle, layout = 'toolbar' }: LibrarySortControl & { layout?: 'toolbar' | 'sheet' }) {
  const normalized: Sort = !wordFrequency && value === 'hsk' ? 'rank' : value;
  const items: { value: Sort; label: string; shortLabel: string }[] = wordFrequency
    ? [
        { value: 'rank', label: 'Frequency rank', shortLabel: 'Frequency' },
        { value: 'hsk', label: 'HSK index', shortLabel: 'HSK index' },
        { value: 'pinyin', label: 'Pinyin', shortLabel: 'Pinyin' },
        { value: 'random', label: 'Shuffle', shortLabel: 'Shuffle' },
      ]
    : [
        // Phrases: the default order IS the recorded HSK index, not frequency.
        { value: 'rank', label: words ? 'HSK index' : 'Frequency rank', shortLabel: words ? 'HSK index' : 'Frequency' },
        { value: 'pinyin', label: 'Pinyin', shortLabel: 'Pinyin' },
        { value: 'random', label: 'Shuffle', shortLabel: 'Shuffle' },
      ];
  const segments = <div className="face-toggles is-toolbar library-sort-segments" role="group" aria-label="Sort order">
    {items.map(item => <button key={item.value} type="button" className="face-toggle" aria-pressed={normalized === item.value} title={`Sort by ${item.label}`} onClick={() => onChange(item.value)}>{item.shortLabel}</button>)}
  </div>;
  if (layout === 'sheet') return <div className="library-sort-segmented">
    {segments}
    {normalized === 'random' && <Button type="button" variant="outline" className="library-sheet-reshuffle" onClick={onReshuffle}><Shuffle/>Reshuffle</Button>}
  </div>;
  return <div className="library-sort-toolbar">{segments}{normalized === 'random' && <ReshuffleButton onReshuffle={onReshuffle}/>}</div>;
}
