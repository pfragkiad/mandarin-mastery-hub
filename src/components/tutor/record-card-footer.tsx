import { ArrowUpRight, Bookmark, PenLine } from 'lucide-react';
import { useRef } from 'react';
import { ExpertPracticeIcon, PracticeIcon } from './practice-icons';
import { useRailHanziTop } from './use-rail-hanzi-top';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import type { PracticeMode } from '@/lib/practice-mode';
import type { ReactNode, RefObject, SyntheticEvent } from 'react';

type WebSearchSource = { name: string; url: string };

/** Shared external action: exact supplied URL, new window, distinct purple ink. */
function WebSearchAction({ source, hanzi, detail = false }: { source: WebSearchSource; hanzi: string; detail?: boolean }) {
  return <Button asChild variant="outline" size="sm" className="detail-internet-action"><a href={source.url} target="_blank" rel="noopener noreferrer" title={`Search ${source.name} for example phrases with ${hanzi} (opens in a new window)`}><ArrowUpRight aria-hidden="true"/>{detail ? 'Web search' : 'Web'}</a></Button>;
}

export type PracticeSearch = { character?: string; stroke?: string; family?: number; variant?: string; mode?: PracticeMode };

/**
 * CardTopMeta repeats the footer metadata (rank · strokes, word type) inside the
 * card's top label row, prefixed by a dot when a label precedes it. Glyph cards and
 * Words cards show it in both Compact and Comfortable (the footer text is hidden
 * instead), so only one copy is ever visible or read aloud.
 */
export function CardTopMeta({ children, lead = false }: { children: ReactNode; lead?: boolean }) {
  // `lead`: the metadata opens the label row (no category word before it), so it drops the dot.
  return <span className={`card-top-meta${lead ? ' is-lead' : ''}`}>{!lead && <span aria-hidden="true">· </span>}{children}</span>;
}

/**
 * One wording for every bookmark toggle (cards, detail panels, Start, game results):
 * the action is "Bookmark", undoing it is "Remove bookmark". `hanzi` names the record
 * for screen readers; omit it for a visible button label.
 */
export function bookmarkLabel(bookmarked: boolean, hanzi?: string) {
  const action = bookmarked ? 'Remove bookmark' : 'Bookmark';
  return hanzi ? `${action} ${hanzi}` : action;
}

/** Hover hint for every bookmark toggle: says what a bookmark is for (the study list). */
export function bookmarkHint(bookmarked: boolean) {
  return bookmarked ? 'Remove bookmark' : 'Bookmark · add to study list';
}

/**
 * Bookmark toggle embedded in a clickable card face (Start's random cards), at the far
 * right of the pinyin line. The face is a real <button>, so like TileSpeaker this is a
 * role="button" span that swallows activation (the card neither opens nor reveals).
 * Inputs: the record's hanzi (for the label), its saved state and the toggle callback.
 */
export function TileBookmark({ hanzi, bookmarked, onBookmark }: { hanzi: string; bookmarked: boolean; onBookmark: () => void }) {
  const activate = (event: SyntheticEvent) => {
    event.stopPropagation();
    event.preventDefault();
    onBookmark();
  };
  return <span
    role="button"
    tabIndex={0}
    aria-label={bookmarkLabel(bookmarked, hanzi)}
    aria-pressed={bookmarked}
    title={bookmarkHint(bookmarked)}
    className="tile-speaker tile-bookmark"
    onClick={activate}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') activate(event); }}
  ><Bookmark className={bookmarked ? 'bookmark-saved' : ''}/></span>;
}

/**
 * Right-hand vertical rail shared by Glyphs and Vocabulary library cards:
 * - Top: prominent up-right arrow to open details, wearing the shared record-arrow ink
 *   (styles.css --record-arrow-ink) so it matches every other top-right navigation arrow.
 * - Middle: the source/lesson/phrase indicator icons, whose column starts exactly at the card's
 *   Hanzi top (use-rail-hanzi-top.ts) and is centred on the same axis as the arrow and bookmark.
 * - Bottom: the bookmark toggle in the card's bottom corner.
 */
export function CardSideRail({ hanzi, bookmarked, onBookmark, onOpenDetails, indicators }: {
  hanzi: string;
  bookmarked: boolean;
  onBookmark: () => void;
  onOpenDetails: () => void;
  indicators?: ReactNode;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  // The indicator column's offset from the Hanzi's top is measured per card, so the icons read as
  // the Hanzi's own annotations instead of a block parked above the bookmark.
  useRailHanziTop(railRef, [hanzi, indicators]);
  return <div className="card-side-rail" ref={railRef}>
    <Button variant="ghost" size="icon" className="card-open-arrow" title={`Open details for ${hanzi}`} aria-label={`Open details for ${hanzi}`} onClick={onOpenDetails}><ArrowUpRight aria-hidden="true"/></Button>
    {indicators && <span className="catalog-card-indicators">{indicators}</span>}
    <Button variant="ghost" size="icon" className="card-bookmark-action card-rail-bookmark" title={bookmarkHint(bookmarked)} aria-label={bookmarkLabel(bookmarked, hanzi)} aria-pressed={bookmarked} onClick={onBookmark}><Bookmark className={bookmarked ? 'bookmark-saved' : ''} aria-hidden="true"/></Button>
  </div>;
}

/**
 * Card footer shared by Glyphs and Vocabulary cards: Trace, Recall and optional Web actions.
 * Library cards place the bookmark in CardSideRail (`hideBookmark`); Start's random cards
 * keep the bookmark at the right end of this row.
 */
export function RecordCardFooter({ metadata, hanzi, bookmarked, onBookmark, practice, comfortable = false, footerRef, internetSearch, hideBookmark = false }: {
  internetSearch?: WebSearchSource | undefined;
  metadata: ReactNode;
  hanzi: string;
  bookmarked: boolean;
  onBookmark: () => void;
  practice?: PracticeSearch;
  comfortable?: boolean;
  /** Library cards pass the row's ref so the button row can measure its own wrap (use-card-footer-fit.ts). */
  footerRef?: RefObject<HTMLDivElement | null>;
  /** True when the card renders CardSideRail, which owns the bookmark toggle. */
  hideBookmark?: boolean;
}) {
  const target = practice ?? { character: hanzi };
  if (comfortable) {
    return <div className="word-card-bottom" ref={footerRef}><span>{metadata}</span><div className="daily-hero-actions card-labelled-actions">
      <Button asChild variant="outline" size="sm" className="card-practice-action"><Link to="/strokes" search={{ ...target, mode: 'trace' }} title={`Trace ${hanzi}`} aria-label={`Trace ${hanzi}`}><PracticeIcon aria-hidden="true"/>Trace</Link></Button>
      {/* Recall and the bookmark wrap as one unit: when the row is too narrow, Recall moves
          down with the bookmark, so the bookmark never sits alone on a second line. */}
      <span className="card-actions-tail">
        <Button asChild variant="outline" size="sm" className="card-expert-action"><Link to="/strokes" search={{ ...target, mode: 'recall' }} title={`Recall ${hanzi}`} aria-label={`Recall ${hanzi}`}><ExpertPracticeIcon aria-hidden="true"/>Recall</Link></Button>
        {internetSearch && <WebSearchAction source={internetSearch} hanzi={hanzi}/>}
        {/* A plain toggle icon (no button frame), like every other bookmark; filled when saved. */}
        {!hideBookmark && <Button variant="ghost" size="sm" className="card-bookmark-action card-bookmark-icon" title={bookmarkHint(bookmarked)} aria-label={bookmarkLabel(bookmarked, hanzi)} aria-pressed={bookmarked} onClick={onBookmark}><Bookmark className={bookmarked ? 'bookmark-saved' : ''} aria-hidden="true"/></Button>}
      </span>
    </div></div>;
  }
  return <div className="word-card-bottom" ref={footerRef}><span>{metadata}</span><div className="word-actions card-footer-actions">
    <Button asChild variant="outline" size="sm" className="card-practice-action"><Link to="/strokes" search={{ ...target, mode: 'trace' }} title={`Trace ${hanzi}`} aria-label={`Trace ${hanzi}`}><PracticeIcon aria-hidden="true"/>Trace</Link></Button>
    <Button asChild variant="outline" size="sm" className="card-expert-action"><Link to="/strokes" search={{ ...target, mode: 'recall' }} title={`Recall ${hanzi}`} aria-label={`Recall ${hanzi}`}><ExpertPracticeIcon aria-hidden="true"/>Recall</Link></Button>
    {internetSearch && <WebSearchAction source={internetSearch} hanzi={hanzi}/>}
  </div>{!hideBookmark && <Button variant="ghost" size="icon" className="card-bookmark-action card-footer-bookmark" title={bookmarkHint(bookmarked)} aria-label={bookmarkLabel(bookmarked, hanzi)} aria-pressed={bookmarked} onClick={onBookmark}><Bookmark className={bookmarked ? 'bookmark-saved' : ''}/></Button>}</div>;
}

/**
 * Action row of a Glyphs/Vocabulary detail panel: Trace and Recall (the same labelled
 * buttons as Comfortable cards) plus an icon-only Bookmark toggle.
 * Inputs: the Practice target, the record's hanzi, its bookmark state and toggle, and an
 * optional `onNavigate` (the panel closes itself before Practice opens).
 * `similar` (glyph details only, when the finder has this exact glyph's recorded
 * strokes) adds "Similar glyphs", opening the Hanzi finder with those strokes on the board.
 * `internetSearch` (cards whose detail shows the "In a phrase" section) adds the external
 * example search here, where every other card action sits: a plain new-window link
 * (target=_blank, noopener) styled like the neighbouring buttons, marked with the same
 * up-right arrow the grid action rows use. Nothing from the external site is imported.
 */
export function DetailRecordActions({ practice, hanzi, bookmarked, onBookmark, onNavigate, similar, internetSearch }: { practice: PracticeSearch; hanzi: string; bookmarked: boolean; onBookmark: () => void; onNavigate?: () => void; similar?: string | undefined; internetSearch?: { name: string; url: string } | undefined }) {
  return <div className="word-detail-actions">
    <Button asChild variant="outline" size="sm" className="card-practice-action"><Link to="/strokes" search={{ ...practice, mode: 'trace' }} title={`Trace ${hanzi}`} aria-label={`Trace ${hanzi}`} onClick={onNavigate}><PracticeIcon aria-hidden="true"/>Trace</Link></Button>
    <Button asChild variant="outline" size="sm" className="card-expert-action"><Link to="/strokes" search={{ ...practice, mode: 'recall' }} title={`Recall ${hanzi}`} aria-label={`Recall ${hanzi}`} onClick={onNavigate}><ExpertPracticeIcon aria-hidden="true"/>Recall</Link></Button>
    {similar && <Button asChild variant="outline" size="sm" className="detail-similar-action"><Link to="/finder" search={{ similar }} title={`Hanzi finder · glyphs whose recorded strokes look like ${similar}`} onClick={onNavigate}><PenLine aria-hidden="true"/>Similar glyphs</Link></Button>}
    {internetSearch && <WebSearchAction source={internetSearch} hanzi={hanzi} detail/>}
    <Button variant="outline" size="sm" className="detail-bookmark-action" title={bookmarkHint(bookmarked)} aria-label={bookmarkLabel(bookmarked, hanzi)} aria-pressed={bookmarked} onClick={onBookmark}><Bookmark aria-hidden="true" className={bookmarked ? 'bookmark-saved' : ''}/></Button>
  </div>;
}
