import { ChevronLeft, ChevronRight } from 'lucide-react';
import { NavigationShortcuts } from './navigation-shortcuts';
import { Button } from '@/components/ui/button';

/** Shared stationary card navigator. Exact neighbouring labels come from the
 * caller's filtered list, never from a separate lookup. Labels remain visible
 * at every width; missing neighbours remain disabled, without a label. */
export function DetailNeighbours({ position, total, neighbourLabel = 'card', previousLabel, nextLabel, labelKind = 'hanzi', onPrevious, onNext, shortcuts = false }: {
  /** Arrow keys move between records here: hovering an arrow shows its own message, a divider, then the keyboard hint. */
  shortcuts?: boolean | undefined;
  position: number; total: number; neighbourLabel?: string;
  previousLabel?: string | undefined; nextLabel?: string | undefined;
  labelKind?: 'hanzi' | 'pinyin' | 'text';
  onPrevious?: (() => void) | undefined; onNext?: (() => void) | undefined;
}) {
  // The arrow's own message; with shortcuts it leads the hover hint above the keyboard keys, otherwise it is the plain title.
  const previousTitle = `Previous ${neighbourLabel}${previousLabel ? `: ${previousLabel}` : ' in this list'}`;
  const nextTitle = `Next ${neighbourLabel}${nextLabel ? `: ${nextLabel}` : ' in this list'}`;
  return <div className="detail-sheet-nav" role="group" aria-label={`Neighbouring ${neighbourLabel}s in this list`}>
    <NavigationShortcuts context="records" enabled={shortcuts} lead={previousTitle}><Button variant="ghost" size="icon" className={previousLabel && onPrevious ? 'detail-neighbour-button' : undefined} aria-label={`Previous ${neighbourLabel} in this list`} {...(shortcuts ? {} : { title: previousTitle })} disabled={!onPrevious} onClick={onPrevious}>
      <ChevronLeft/>{previousLabel && onPrevious && <span className={`detail-neighbour-label detail-neighbour-${labelKind}`}>{previousLabel}</span>}
    </Button></NavigationShortcuts>
    <span className="detail-sheet-position">{(position + 1).toLocaleString('en-US')} of {total.toLocaleString('en-US')}</span>
    <NavigationShortcuts context="records" enabled={shortcuts} lead={nextTitle}><Button variant="ghost" size="icon" className={nextLabel && onNext ? 'detail-neighbour-button' : undefined} aria-label={`Next ${neighbourLabel} in this list`} {...(shortcuts ? {} : { title: nextTitle })} disabled={!onNext} onClick={onNext}>
      {nextLabel && onNext && <span className={`detail-neighbour-label detail-neighbour-${labelKind}`}>{nextLabel}</span>}<ChevronRight/>
    </Button></NavigationShortcuts>
  </div>;
}