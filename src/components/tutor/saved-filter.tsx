import { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { GameField } from './game-controls';

/** Bookmark-collection filters. Games keep the one-button GameBookmarkCollection; the grid
 * pages (Glyphs, Vocabulary) list every collection in their Filters panel (CollectionFilter). */
export type SavedFilter = { on: boolean; count: number; onToggle: () => void; noun: string };

/** Games expose the existing session bookmarks as their sole saved collection.
 * Selection stays in the parent's filter draft; empty collections cannot be newly
 * selected, but an already selected empty collection can still be deselected. */
export function GameBookmarkCollection({ on, count, onToggle, noun }: SavedFilter) {
  return <GameField label="Collections">
    <Button type="button" variant="outline" size="sm"
      className={`saved-filter-toggle${on ? ' selected' : ''}`}
      aria-pressed={on} disabled={count === 0 && !on}
      aria-label={on ? `Show all ${noun} (showing ${count} saved)` : `Show only saved ${noun} (${count})`}
      onClick={onToggle}>
      {on ? <Check /> : <Bookmark />}<span>Bookmarks ·</span><span className="saved-filter-count">{count.toLocaleString('en-US')}</span>
    </Button>
  </GameField>;
}

/** One bookmark collection as the grid filter lists it: `count` is how many of its cards
 * belong to the open tab (a collection may mix words, characters, radicals…). */
export type CollectionChoice = { id: string; name: string; count: number };

/** The URL keeps the ticked collections as one comma-separated list of collection IDs. */
export const parseCollectionIds = (value: string | undefined) => (value ?? '').split(',').filter(Boolean);

/** Names of the ticked collections, for the section heading and the applied-filter chip.
 * IDs with no collection (deleted, or not restored yet) are left out rather than shown raw. */
export function collectionFilterLabel(collections: readonly CollectionChoice[], ids: readonly string[]) {
  const names = collections.filter(collection => ids.includes(collection.id)).map(collection => collection.name);
  return names.length ? names.join(', ') : ids.length ? 'Saved' : 'Any';
}

/**
 * "Collection" section of the grid Filters panel (Glyphs and Vocabulary), replacing the old
 * saved-only bookmark button. It lists every bookmark collection, Default first, exactly as
 * the bookmark menu does, with the number of its cards in the open tab; ticking several
 * shows the cards held by any of them. `value` is the drafted ID list, so nothing changes
 * until Apply, like the other filters. The section folds; it opens by itself while a
 * collection is ticked.
 */
export function CollectionFilter({ collections, value, onChange }: { collections: readonly CollectionChoice[]; value: readonly string[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(value.length > 0);
  const label = collectionFilterLabel(collections, value);
  const selected = collections.filter(collection => value.includes(collection.id));
  const titleRef = useRef<HTMLSpanElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(false);
  // Measure the full summary independently of the displayed one. The title fills a fixed
  // flex track, so shortening names cannot change the measurement or move the chevron.
  useEffect(() => {
    const title = titleRef.current;
    const probe = probeRef.current;
    if (!title || !probe) return;
    const measure = () => setOverflow(probe.scrollWidth > title.clientWidth);
    measure();
    let frame = 0;
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer?.observe(title);
    observer?.observe(probe);
    return () => { observer?.disconnect(); cancelAnimationFrame(frame); };
  }, [label]);
  const summary = overflow && selected.length > 1 ? `${selected[0]?.name} +${selected.length - 1}` : label;
  return <section className="collection-filter" data-active={value.length > 0 || undefined}>
    <button type="button" className="collection-filter-head" aria-label={`Collection: ${label}`} title={`Collection: ${label}`} aria-expanded={open} onClick={() => setOpen(previous => !previous)}>
      <Bookmark aria-hidden="true" fill={value.length ? 'currentColor' : 'none'}/><span ref={titleRef} className="collection-filter-title">Collection: <span className="collection-filter-value">{summary}</span><span ref={probeRef} className="collection-filter-probe" aria-hidden="true">Collection: {label}</span></span><ChevronDown aria-hidden="true"/>
    </button>
    {open && <div className="collection-filter-list" role="group" aria-label="Collections">
      {collections.map(collection => {
        const checked = value.includes(collection.id);
        return <label key={collection.id} className="collection-filter-option">
          <Checkbox checked={checked} onCheckedChange={next => onChange(next === true ? [...value.filter(id => id !== collection.id), collection.id] : value.filter(id => id !== collection.id))}/>
          <span className="bookmark-collection-name">{collection.name}</span><span className="bookmark-collection-count">{collection.count.toLocaleString('en-US')}</span>
        </label>;
      })}
    </div>}
  </section>;
}
