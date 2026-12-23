import { Check, ChevronDown, Shuffle } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import type { LibrarySort as Sort } from '@/lib/library-order';

/** The frequency list the Frequency order follows and the cards name in their rank label.
 * Independent of the Rank filter's own source: this one never filters. `sort` tells the caller
 * whether the pick should also switch the order to Frequency (toolbar menu) or leave the
 * current order alone (View sheet row). */
export type SortFrequencySource = { value: string; sources: readonly { id: string; label: string; register: string }[]; onChange: (source: string, sort: boolean) => void };

export type LibrarySortControl = { value: Sort; frequencySource?: SortFrequencySource | undefined; words?: boolean; /** Words tab: opens on empirical Frequency rank and keeps HSK index beside it. */ wordFrequency?: boolean; onChange: (sort: Sort) => void; onReshuffle: () => void; /** Commit View sort/source/reshuffle together in one URL update. */ onApply?: (sort: Sort, source: string | undefined, reshuffle: boolean) => void };

/** The same whole-deck reshuffle action is shared by the desktop toolbar,
 * mobile View sheet and mobile pagination row. */
export function ReshuffleButton({ onReshuffle }: { onReshuffle: () => void }) {
  return <Button type="button" variant="ghost" size="icon" aria-label="Reshuffle" title="Reshuffle the whole deck" onClick={onReshuffle}><Shuffle/></Button>;
}

/** Immediate shared control; caller owns URL mode/seed and resets page/selection.
 * Desktop and the mobile View sheet use the same segmented choices as Hanzi/Pinyin/EN.
 * Shuffle is an order choice; Reshuffle is its separate action, compact on the toolbar
 * and full-width in the sheet. */
export function LibrarySort({ value, frequencySource, words = false, wordFrequency = false, onChange, onReshuffle, layout = 'toolbar' }: LibrarySortControl & { layout?: 'toolbar' | 'sheet' }) {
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
  // Only a Frequency order has a source; Phrases (HSK index as the default) never show one.
  const hasSource = frequencySource !== undefined && items.some(item => item.shortLabel === 'Frequency');
  const sourceLabel = frequencySource?.sources.find(source => source.id === frequencySource.value)?.label ?? '';
  const segments = <div className="face-toggles is-toolbar library-sort-segments" role="group" aria-label="Sort order">
    {items.map(item => {
      const button = <button key={item.value} type="button" className="face-toggle" aria-pressed={normalized === item.value} title={`Sort by ${item.label}`} onClick={() => onChange(item.value)}>{item.shortLabel}</button>;
      // Toolbar only: the Frequency segment carries its source as an attached menu, so the
      // order and the list it follows read as one choice. The sheet shows the source as its own row.
      if (!hasSource || layout === 'sheet' || item.shortLabel !== 'Frequency') return button;
      return <span key={item.value} className="library-sort-frequency" data-pressed={normalized === item.value || undefined}>
        {button}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="face-toggle library-sort-source" aria-pressed={normalized === item.value} aria-label={`Frequency source: ${sourceLabel}`} title="Choose which frequency list orders the cards and shows on them">{sourceLabel}<ChevronDown aria-hidden="true"/></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="record-kind-menu library-sort-source-menu">
            {frequencySource.sources.map(source => <DropdownMenuItem key={source.id} data-current={source.id === frequencySource.value || undefined} className="record-kind-option" onSelect={() => frequencySource.onChange(source.id, true)}>
              <span className="record-kind-option-label">{source.label}</span>
              <span className="record-kind-option-note">{source.register}</span>
              <span className="record-kind-option-check" aria-hidden="true">{source.id === frequencySource.value && <Check/>}</span>
            </DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      </span>;
    })}
  </div>;
  if (layout === 'sheet') return <div className="library-sort-segmented">
    {segments}
    {normalized === 'random' && <Button type="button" variant="outline" className="library-sheet-reshuffle" onClick={onReshuffle}><Shuffle/>Reshuffle</Button>}
    {hasSource && <div className="library-sort-source-row"><span className="library-sort-source-label">Frequency source</span>
      <div className="face-toggles is-toolbar library-sort-segments" role="group" aria-label="Frequency source">
        {frequencySource.sources.map(source => <button key={source.id} type="button" className="face-toggle" aria-pressed={source.id === frequencySource.value} title={source.register} onClick={() => frequencySource.onChange(source.id, false)}>{source.label}</button>)}
      </div>
    </div>}
  </div>;
  return <div className="library-sort-toolbar">{segments}{normalized === 'random' && <ReshuffleButton onReshuffle={onReshuffle}/>}</div>;
}
