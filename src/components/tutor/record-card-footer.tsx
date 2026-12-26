import { ChevronRight, ArrowUpRight, Bookmark, Check, ScanSearch, Settings2, GitBranch, Printer } from 'lucide-react';
import { EtymologyIcon } from './etymology-icon';
import { Children, Fragment, cloneElement, isValidElement, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { HintBody } from './source-info';
import { useWorkspace, type BookmarkRangeSelection } from './workspace';
import { DEFAULT_COLLECTION_ID } from '@/lib/collections';
import { ExpertPracticeIcon, PracticeIcon } from './practice-icons';
import { useRailHanziTop } from './use-rail-hanzi-top';
import { drawUnavailable } from '@/lib/stroke-availability';
import { strokeWritable } from '@/lib/stroke-examples';
import { requestDetailSectionScroll } from '@/lib/detail-section-scroll';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import type { LibraryKind } from '@/lib/character-library';
import type { ExampleTab } from '@/lib/detail-example-tabs';
import type { PracticeMode } from '@/lib/practice-mode';
import type { ReactElement, ReactNode, RefObject, SyntheticEvent } from 'react';

type WebSearchSource = { name: string; url: string };

// Printing code loads only on request, not when a quick hint opens.
const HintPracticeSheet = lazy(() => import('./practice-sheet').then(module => ({ default: module.PracticeSheet })));

/** Shared external action: exact supplied URL, new window, distinct purple ink. */
function WebSearchAction({ source, hanzi, detail = false }: { source: WebSearchSource; hanzi: string; detail?: boolean }) {
  return <Button asChild variant="outline" size="sm" className="detail-internet-action"><a href={source.url} target="_blank" rel="noopener noreferrer" title={`Search ${source.name} for example phrases with ${hanzi} (opens in a new window)`}><ArrowUpRight aria-hidden="true"/><span className="card-action-label">{detail ? 'Web search' : 'Web'}</span></a></Button>;
}

export type PracticeSearch = { character?: string; stroke?: string; family?: number; variant?: string; mode?: PracticeMode; word?: string; focus?: number };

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

/** The workspace when a provider is mounted; small isolated renders (and tests) have none
 *  and simply keep the plain one-click toggle. */
function useOptionalWorkspace() { try { return useWorkspace(); } catch { return null; } }

/** Capture only rendered cards in the closest list, in DOM/display order. The
 * snapshot survives the target menu's portal without including unrelated cards. */
function bookmarkSelection(event?: SyntheticEvent): BookmarkRangeSelection | null {
  const element = event?.currentTarget as HTMLElement | undefined;
  const scope = element?.closest('[data-bookmark-scope]');
  if (!scope) return null;
  const order = [...new Set([...scope.querySelectorAll<HTMLElement>('[data-bookmark-id]')]
    .filter(button => button.closest('[data-bookmark-scope]') === scope && button.getClientRects().length > 0)
    .map(button => button.dataset['bookmarkId']).filter((id): id is string => Boolean(id)))];
  return { scope, order, shift: Boolean(event && 'shiftKey' in event && event.shiftKey) };
}

/**
 * Collection target for one bookmark button, shared by every bookmark in the app.
 *
 * With only the Default collection the button is the plain one-click toggle it always was:
 * the caller's own `bookmarked` / `onBookmark` pass straight through. Once the learner has
 * more collections (and the caller names the exact `recordId`), the same button instead opens
 * a small menu listing Default first, then the others, each ticked when it holds this record;
 * the icon reads as filled while any collection holds it.
 * Shift activation adds the inclusive displayed range directly to the last chosen
 * collection, without reopening the menu or toggling saved cards off.
 *
 * Returns the state, hint and accessible name the button should show, extra menu attributes
 * to spread on it, and `wrap`, which anchors the menu to the button. The menu is anchored
 * (not a Radix trigger) and toggled from `onBookmark`, so in-card buttons that must swallow
 * their click (TileBookmark) work the same way as ordinary ones.
 */
export function useBookmarkTarget(recordId: string | undefined, bookmarked: boolean, onBookmark: () => void, hanzi = '', allowRange = true) {
  const workspace = useOptionalWorkspace();
  const [open, setOpen] = useState(false);
  // Only displayed card lists support consecutive selection; detail headers do not.
  const [rangeAvailable, setRangeAvailable] = useState(false);
  const bookmarkRef = useCallback((element: HTMLElement | null) => {
    setRangeAvailable(Boolean(allowRange && element?.closest('[data-bookmark-scope]')));
  }, [allowRange]);
  // Menus stay locally subscribed: opening another closes this one without
  // rerendering the library owner or its card list for menu feedback.
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    document.addEventListener('bookmark-collection-menu-open', close);
    return () => document.removeEventListener('bookmark-collection-menu-open', close);
  }, [open]);
  const pendingSelection = useRef<BookmarkRangeSelection | null>(null);
  const collections = workspace?.bookmarkCollections;
  const singleClick = (event?: SyntheticEvent) => {
    const selection = allowRange ? bookmarkSelection(event) : null;
    if (workspace && collections && recordId && selection?.shift) workspace.bookmarkLastRange(recordId, selection);
    else if (workspace && collections && recordId && selection) workspace.bookmarkCard(recordId, DEFAULT_COLLECTION_ID, selection);
    else onBookmark();
  };
  const rangeHint = 'Shift-click to add consecutive cards to the last chosen collection';
  const held = collections?.filter(collection => recordId && collection.itemIds.includes(recordId)) ?? [];
  const names = held.length ? held.map(collection => collection.name) : bookmarked ? ['Default'] : [];
  // Hover hints use separate action, membership and shortcut lines so long
  // collection names remain readable without mixing them into one sentence.
  const title = [
    collections && collections.length > 1 && recordId ? 'Choose collections' : bookmarkHint(bookmarked),
    names.length ? `Saved in ${names.length === 1 ? 'collection' : 'collections'}:\n${names.map(name => `• ${name}`).join('\n')}` : 'Not saved in any collection',
    ...(rangeAvailable ? ['', rangeHint] : []),
  ].join('\n');
  // Reuse the app's bordered, divided hint card, not the browser's native title.
  // Keep the save menu as the click target and suppress its hover hint while open.
  const withHint = (button: ReactElement, anchor = false) => {
    const trigger = cloneElement(button as ReactElement<{ title?: string | undefined }>, { title: undefined });
    return <TooltipProvider><Tooltip delayDuration={250} {...(open ? { open: false } : {})}>
    <TooltipTrigger asChild>{anchor ? <PopoverAnchor asChild>{trigger}</PopoverAnchor> : trigger}</TooltipTrigger>
    <TooltipContent side="bottom" align="end" collisionPadding={12} className="source-info-popover count-hint w-auto">
      <HintBody>
        <strong className="count-hint-title">{title.split('\n')[0]}</strong><br/>
        <span className="text-foreground">{names.length ? <>{`Saved in ${names.length === 1 ? 'collection' : 'collections'}:`}{names.map(name => <Fragment key={name}><br/>• {name}</Fragment>)}</> : 'Not saved in any collection'}</span>
        {rangeAvailable && <><br/>{rangeHint}</>}
      </HintBody>
    </TooltipContent>
  </Tooltip></TooltipProvider>;
  };
  if (!workspace || !recordId || !collections || collections.length < 2) {
    return { bookmarked, collectionCount: bookmarked ? 1 : 0, onBookmark: singleClick, title, label: bookmarkLabel(bookmarked, hanzi || undefined), menuProps: { ref: bookmarkRef, 'data-bookmark-id': recordId }, wrap: withHint };
  }
  const inAny = held.length > 0;
  return {
    bookmarked: inAny,
    collectionCount: held.length,
    onBookmark: (event?: SyntheticEvent) => {
      pendingSelection.current = allowRange ? bookmarkSelection(event) : null;
      if (pendingSelection.current?.shift) {
        document.dispatchEvent(new Event('bookmark-collection-menu-open'));
        setOpen(false);
        workspace.bookmarkLastRange(recordId, pendingSelection.current);
        return;
      }
      if (!open) document.dispatchEvent(new Event('bookmark-collection-menu-open'));
      setOpen(!open);
    },
    title,
    label: `${hanzi ? `${bookmarkLabel(false, hanzi)}: ` : ''}choose collections${inAny ? ` (in ${held.map(collection => collection.name).join(', ')})` : ''}${held.length > 1 ? ` · Saved in ${held.length} collections` : ''}`,
    menuProps: { ref: bookmarkRef, 'data-bookmark-id': recordId, 'aria-haspopup': 'menu' as const, 'aria-expanded': open, 'data-bookmark-menu': open ? 'open' : 'closed' },
    wrap: (button: ReactElement) => <Popover open={open} onOpenChange={setOpen}>
      {withHint(button, true)}
      {/* The menu is portalled but React events still bubble to the card around the button,
          so activation is stopped here: ticking a collection never opens or reveals a card.
          A press on the button itself is left to its own toggle instead of closing first. */}
      {open && <PopoverContent className="record-row-menu bookmark-collection-menu" align="end" role="menu" aria-label={`Collections for ${hanzi || 'this record'}`}
        onClick={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}
        onInteractOutside={event => { if ((event.target as Element | null)?.closest?.('[data-bookmark-menu="open"]')) event.preventDefault(); }}>
        <span className="bookmark-collection-menu-title">Bookmark in</span>
        {collections.map(collection => {
          const checked = collection.itemIds.includes(recordId);
          return <Button key={collection.id} type="button" variant="ghost" role="menuitemcheckbox" aria-checked={checked} className="bookmark-collection-option" onClick={event => {
            const selection = pendingSelection.current;
            workspace.bookmarkCard(recordId, collection.id, selection ? { ...selection, shift: selection.shift || event.shiftKey } : null);
          }}>
            <span className="bookmark-collection-check" aria-hidden="true">{checked && <Check/>}</span><span className="bookmark-collection-name">{collection.name}</span><span className="bookmark-collection-count">{collection.itemIds.length}</span>
          </Button>;
        })}
        <Button asChild variant="ghost" className="bookmark-collection-manage"><Link to="/collections" onClick={() => setOpen(false)}><Settings2 aria-hidden="true"/>Manage collections</Link></Button>
      </PopoverContent>}
    </Popover>,
  };
}

/**
 * Bookmark toggle embedded in a clickable card face (Start's random cards), at the far
 * right of the pinyin line. The face is a real <button>, so like TileSpeaker this is a
 * role="button" span that swallows activation (the card neither opens nor reveals).
 * Inputs: the record's hanzi (for the label), its saved state and the toggle callback.
 */
/** Shared noninteractive overlay: exact collection memberships, visible only above one. */
export function BookmarkCount({ count }: { count: number }) {
  return count > 1 ? <span className="bookmark-count" aria-hidden="true">{count}</span> : null;
}

export function TileBookmark({ hanzi, bookmarked, onBookmark, recordId }: { hanzi: string; bookmarked: boolean; onBookmark: () => void; /** Exact record ID: enables the collection menu. */ recordId?: string | undefined }) {
  const target = useBookmarkTarget(recordId, bookmarked, onBookmark, hanzi);
  const activate = (event: SyntheticEvent) => {
    event.stopPropagation();
    event.preventDefault();
    target.onBookmark(event);
  };
  return target.wrap(<span
    {...target.menuProps}
    role="button"
    tabIndex={0}
    aria-label={target.label}
    aria-pressed={target.bookmarked}
    title={target.title}
    className="tile-speaker tile-bookmark"
    onClick={activate}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') activate(event); }}
  ><Bookmark className={target.bookmarked ? 'bookmark-saved' : ''}/><BookmarkCount count={target.collectionCount}/></span>);
}

/** Entry-owned saved state for detail headers; callers retain the exact record/form ID
 * and supply its current state and toggle, independent of navigation or Practice actions. */
export function DetailBookmark({ hanzi, bookmarked, onBookmark, recordId }: { hanzi: string; bookmarked: boolean; onBookmark: () => void; /** Exact record ID: enables the collection menu. */ recordId?: string | undefined }) {
  const target = useBookmarkTarget(recordId, bookmarked, onBookmark, hanzi, false);
  // The shared overlay shows the exact record's collection count; it never adds a
  // separate click target or changes the bookmark's size and menu behavior.
  return target.wrap(<Button {...target.menuProps} variant="ghost" size="icon" className="card-bookmark-action detail-bookmark-action" title={target.title} aria-label={target.label} aria-pressed={target.bookmarked} onClick={target.onBookmark}><Bookmark aria-hidden="true" className={target.bookmarked ? 'bookmark-saved' : ''}/><BookmarkCount count={target.collectionCount}/></Button>);
}

export type CardSourceDestination = ({ to: '/vocabulary'; word: string; tab: 'word' | 'phrase' | 'idiom' } | { to: '/characters'; id: string; tab: LibraryKind; variant?: string }) & { examples?: ExampleTab; card?: 'decomposition' | 'etymology' };

/** Source buttons open the exact card on its corresponding section. Keep the current
 * library filters/page, but discard the previous card's writing mode and selection. */
export function CardSourceAction({ destination, label, children }: { destination: CardSourceDestination; label: string; children: ReactNode }) {
  const { examples, card } = destination;
  // The icon-only rail hides these labels; the folded menu shows the exact section name.
  // Never let Words or Idioms fall through to the phrase label.
  const sectionLabels: Record<ExampleTab, string> = { character: 'Characters', component: 'Components', radical: 'Radicals', word: 'Words', phrase: 'Phrases', idiom: 'Idioms', lesson: 'Lessons' };
  const text = card === 'etymology' ? 'Etymology' : card === 'decomposition' ? 'Decomposition' : examples ? sectionLabels[examples] : 'Phrases';
  const content = <>{children}<span className="card-source-label">{text}</span></>;
  const section = { ...(examples ? { examples } : {}), ...(card ? { card } : {}) };
  return <Button asChild variant="ghost" size="icon" className="card-source-action" data-card-section={card ?? examples ?? 'phrase'} title={label} aria-label={label} onClick={event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const href = event.currentTarget.getAttribute('href');
    if (href) requestDetailSectionScroll(href, card ? '.card-face' : '.example-tabs');
  }}>
    {destination.to === '/vocabulary'
      ? <Link from="/vocabulary" to="/vocabulary" resetScroll={false} search={previous => { const { word: _word, show: _show, card: _card, mode: _mode, focus: _focus, examples: _examples, ...rest } = previous; return { ...rest, word: destination.word, tab: destination.tab, ...section }; }}>{content}</Link>
      : <Link from="/characters" to="/characters" resetScroll={false} search={previous => { const { id: _id, character: _character, variant: _variant, card: _card, mode: _mode, examples: _examples, ...rest } = previous; return { ...rest, id: destination.id, tab: destination.tab, ...(destination.variant ? { variant: destination.variant } : {}), ...section }; }}>{content}</Link>}
  </Button>;
}

/**
 * A section the record has nothing recorded for. The grid rail and the List row keep the
 * same slot, the same icon and the same box, but the control is inert and crossed out, so a
 * missing breakdown reads as "nothing here" instead of a button that quietly disappeared.
 * Inputs: the accessible name (names the record and its section), the section word the "⋯"
 * menu shows, and the section's own icon.
 */
export function CardSourceUnavailable({ label, text, section, children }: { label: string; text: string; section?: string | undefined; children: ReactNode }) {
  return <span className="card-source-action card-source-unavailable" data-card-section={section ?? text.toLowerCase()} title={label}>
    <span className="card-source-icon-frame" role="img" aria-label={label}>{children}</span>
    <span className="card-source-label">{text}</span>
  </span>;
}

/** The square bookmark of the card rail; List rows place the same button in their header.
 *  `className` lets a surface drop the same toggle into its own slot — small grid cards put
 *  it in the header band of their right-edge strip — without recreating icon, labels or
 *  pressed state. */
export function RailBookmark({ hanzi, bookmarked, onBookmark, className = '', recordId }: { hanzi: string; bookmarked: boolean; onBookmark: () => void; className?: string; /** Exact record ID: enables the collection menu once several collections exist. */ recordId?: string | undefined }) {
  const target = useBookmarkTarget(recordId, bookmarked, onBookmark, hanzi);
  return target.wrap(<Button {...target.menuProps} variant="ghost" size="icon" className={`card-bookmark-action card-rail-bookmark${className ? ` ${className}` : ''}`} title={target.title} aria-label={target.label} aria-pressed={target.bookmarked} onClick={target.onBookmark}><Bookmark className={target.bookmarked ? 'bookmark-saved' : ''} aria-hidden="true"/><BookmarkCount count={target.collectionCount}/></Button>);
}

/** Flatten a caller's indicator fragment into its individual section controls.
 * Callers build the rail as one fragment whose entries can render nothing (a section whose
 * source is still loading, a kind that has no usage row), so the rail has to see the real
 * list before it can tell where its second column starts. Nested fragments are unwrapped and
 * empty slots dropped. */
function railIndicatorItems(indicators: ReactNode): ReactNode[] {
  return Children.toArray(indicators).flatMap(child =>
    isValidElement(child) && child.type === Fragment
      ? railIndicatorItems((child.props as { children?: ReactNode }).children)
      : [child]);
}

/** Right rail: independent bookmark and exact-source section buttons aligned with Hanzi.
 * The rail is always icon-only — its buttons carry a title and an accessible name, never
 * a visible word — so List rows keep their reference actions compact beside the labelled
 * Usage / Trace / Recall / Web column.
 *
 * Fixed section columns: bookmark, Decomposition, Etymology and grid Find similar stay
 * on the right; usage and Lessons stay on the left even when Minimal hides that column.
 * With no left-hand actions (the Glyph grid), the rail collapses to one real column. */
export function CardSideRail({ hanzi, bookmarked, onBookmark, indicators, recordId }: {
  hanzi: string;
  /** Exact record ID: enables the collection menu once several collections exist. */
  recordId?: string | undefined;
  bookmarked: boolean;
  onBookmark: () => void;
  indicators?: ReactNode;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const items = railIndicatorItems(indicators);
  // New React elements do not mean a new layout. Resize/font observers handle real
  // geometry changes; only the exact glyph and indicator count restart alignment.
  useRailHanziTop(railRef, [hanzi, items.length]);
  // Read exact section props, not icon count or loading/visibility. Lazy indicators also
  // carry their destination, so an unresolved Etymology slot keeps its right column.
  const sectionOf = (item: ReactNode) => {
    if (!isValidElement(item)) return '';
    const props = item.props as { destination?: { card?: string }; section?: string; text?: string };
    return props.destination?.card ?? props.section ?? props.text?.toLowerCase() ?? '';
  };
  const right = items.filter(item => ['decomposition', 'etymology', 'similar'].includes(sectionOf(item)));
  const left = items.filter(item => !['decomposition', 'etymology', 'similar'].includes(sectionOf(item)));
  return <div className={`card-side-rail${left.length === 0 ? ' is-single-column' : ''}`} ref={railRef}>
    {left.length > 0 && <span className="card-rail-usage card-rail-slot-left">{left}</span>}
    <span className="card-rail-slot card-rail-slot-right">
      <RailBookmark recordId={recordId} hanzi={hanzi} bookmarked={bookmarked} onBookmark={onBookmark}/>
    </span>
    {right.length > 0 && <span className="catalog-card-indicators card-rail-slot-right">{right}</span>}
  </div>;
}

/** Shared "open this record" action: a prominent circled chevron (owner rule 2026-12-21).
 * It replaced the labelled Usage button because the card it opens may have no usage at all
 * (齉), so it promises only the record's detail card. Section shortcuts (In a word…) stay
 * in the side rail. Callers retain exact destinations/return trails via a link renderer or
 * callback; the icon, circle and accessible name are never recreated by individual pages. */
export function CardDetailsAction({ hanzi, onDetails, renderLink, className = '' }: {
  hanzi: string;
  className?: string;
} & ({ onDetails: () => void; renderLink?: never } | { renderLink: (content: ReactNode) => ReactElement; onDetails?: never })) {
  // Main grid footers expose the label; other shared placements keep their icon control.
  const content = <><span className="card-open-label">Open</span><ChevronRight aria-hidden="true"/></>;
  return <Button asChild={Boolean(renderLink)} variant="outline" size="icon" className={`card-details-action card-open-action ${className}`} title={`Open details for ${hanzi}`} aria-label={`Open details for ${hanzi}`} onClick={onDetails}>{renderLink ? renderLink(content) : content}</Button>;
}

/** One writing action for every card and detail panel. Callers keep exact glyph,
 * stroke/family/variant destinations and optional return callbacks; the chosen
 * mode, label, brush, styling and accessible name are owned here. */
export function CardPracticeAction({ hanzi, mode, practice, onNavigate, onPractice }: {
  hanzi: string;
  mode: 'trace' | 'recall';
  practice?: PracticeSearch | undefined;
  onNavigate?: (() => void) | undefined;
  /** Current-record hints switch the mounted card instead of following a new link. */
  onPractice?: ((mode: 'trace' | 'recall') => void) | undefined;
}) {
  const recall = mode === 'recall';
  const label = recall ? 'Recall' : 'Trace';
  const Icon = recall ? ExpertPracticeIcon : PracticeIcon;
  // Strokes require an exact recorded representative occurrence; characters use their
  // own outline availability. Both retain disabled, slashed actions rather than hiding them.
  const unavailable = practice?.stroke ? !strokeWritable(practice.stroke) : drawUnavailable(practice?.character ?? hanzi);
  if (unavailable) return <Button variant="outline" size="sm" disabled className={`${recall ? 'card-expert-action' : 'card-practice-action'} is-draw-unavailable`} aria-label={`${label} ${hanzi}`} title={practice?.stroke ? `No representative brush outline recorded for ${hanzi}` : `No stroke order recorded for ${hanzi}`}><span className="card-source-icon-frame"><Icon aria-hidden="true"/></span><span className="card-action-label">{label}</span></Button>;
  if (onPractice) return <Button variant="outline" size="sm" className={recall ? 'card-expert-action' : 'card-practice-action'} aria-label={`${label} ${hanzi}`} title={`${label} ${hanzi}`} onClick={() => { onNavigate?.(); onPractice(mode); }}><Icon aria-hidden="true"/><span className="card-action-label">{label}</span></Button>;
  // Hints know the exact containing vocabulary record; bypass headword resolution
  // so duplicate spellings retain their identity and the tapped character's position.
  if (practice?.word) return <Button asChild variant="outline" size="sm" className={recall ? 'card-expert-action' : 'card-practice-action'}><Link to="/vocabulary" search={{ word: practice.word, card: 'practice', ...(recall ? { mode: 'recall' as const } : {}), ...(practice.focus ? { focus: practice.focus } : {}) }} title={`${label} ${hanzi}`} aria-label={`${label} ${hanzi}`} onClick={onNavigate}><Icon aria-hidden="true"/><span className="card-action-label">{label}</span></Link></Button>;
  return <Button asChild variant="outline" size="sm" className={recall ? 'card-expert-action' : 'card-practice-action'}><Link to="/strokes" search={{ ...(practice ?? { character: hanzi }), mode }} title={`${label} ${hanzi}`} aria-label={`${label} ${hanzi}`} onClick={onNavigate}><Icon aria-hidden="true"/><span className="card-action-label">{label}</span></Link></Button>;
}

/** Shared adjacent Trace/Recall pair; fragments preserve each caller's action-row layout. */
export function CardPracticeActions({ hanzi, practice, onNavigate, onPractice }: {
  hanzi: string;
  practice?: PracticeSearch | undefined;
  onNavigate?: (() => void) | undefined;
  onPractice?: ((mode: 'trace' | 'recall') => void) | undefined;
}) {
  return <><CardPracticeAction hanzi={hanzi} mode="trace" practice={practice} onNavigate={onNavigate} onPractice={onPractice}/><CardPracticeAction hanzi={hanzi} mode="recall" practice={practice} onNavigate={onNavigate} onPractice={onPractice}/></>;
}

/** Full record cards share Trace, Recall and optional Web in that order, then Open
 * at the bottom right, aligned with the rail and the final wrapped action row.
 * onDetails opens the exact existing record; small reference/hint cards keep their own arrows.
 * The caller owns bookmark state, and hides the footer bookmark when a top rail/header owns it. */
export function RecordCardFooter({ metadata, hanzi, bookmarked, onBookmark, practice, footerRef, internetSearch, hideBookmark = false, hidePractice = false, onDetails }: {
  internetSearch?: WebSearchSource | undefined;
  metadata: ReactNode;
  hanzi: string;
  bookmarked: boolean;
  onBookmark: () => void;
  practice?: PracticeSearch;
  footerRef?: RefObject<HTMLDivElement | null>;
  hideBookmark?: boolean;
  /** Listening-only cards retain this footer without offering writing navigation. */
  hidePractice?: boolean;
  onDetails?: () => void;
}) {
  return <div className="word-card-bottom" ref={footerRef}><span>{metadata}</span><div className="daily-hero-actions card-labelled-actions">
    {!hidePractice && <CardPracticeActions hanzi={hanzi} practice={practice}/>}
    {internetSearch && <WebSearchAction source={internetSearch} hanzi={hanzi}/>}
  </div>{onDetails && <CardDetailsAction hanzi={hanzi} onDetails={onDetails}/>}{!hideBookmark && <Button variant="ghost" size="icon" className="card-bookmark-action card-footer-bookmark" title={bookmarkHint(bookmarked)} aria-label={bookmarkLabel(bookmarked, hanzi)} aria-pressed={bookmarked} onClick={onBookmark}><Bookmark className={bookmarked ? 'bookmark-saved' : ''}/></Button>}</div>;
}

/**
 * Action row of a Glyphs/Vocabulary detail panel: Trace and Recall (the same labelled
 * buttons as grid cards). Saved state belongs to the entry's heading instead.
 * Inputs: the Practice target, the record's hanzi, and an
 * optional `onNavigate` (the panel closes itself before Practice opens).
 * `similar` (glyph details only, when the finder has this exact glyph's recorded
 * strokes) adds "Find similar", opening the Hanzi finder with those strokes on the board.
 * `internetSearch` (cards whose detail shows the "In a phrase" section) adds the external
 * example search here, where every other card action sits: a plain new-window link
 * (target=_blank, noopener) styled like the neighbouring buttons, marked with the same
 * up-right arrow the grid action rows use. Nothing from the external site is imported.
 */
export function DetailRecordActions({ practice, hanzi, onNavigate, onPractice, similar, internetSearch }: { practice: PracticeSearch; hanzi: string; onNavigate?: () => void; onPractice?: ((mode: 'trace' | 'recall') => void) | undefined; similar?: string | undefined; internetSearch?: { name: string; url: string } | undefined }) {
  return <div className="word-detail-actions">
    <CardPracticeActions hanzi={hanzi} practice={practice} onNavigate={onNavigate} onPractice={onPractice}/>
    <DetailExtraActions hanzi={hanzi} onNavigate={onNavigate} similar={similar} internetSearch={internetSearch}/>
  </div>;
}

/** Quick-card actions share the existing button and section icons, but all six
 * target one exact glyph record, never a containing word or a separate writer.
 * Current targets switch the mounted card without adding a history entry. */
export function HintRecordActions({ hanzi, pinyin, meaning, destination, onNavigate, onCurrentAction, internetSearch, decomposition = false, etymology = false }: {
  hanzi: string;
  pinyin?: string | undefined;
  meaning?: string | undefined;
  /** Availability belongs to the exact destination card, including radical form keys. */
  decomposition?: boolean;
  etymology?: boolean;
  destination?: { id: string; tab: LibraryKind; variant?: string | undefined } | undefined;
  onNavigate: () => void;
  onCurrentAction?: ((action: 'trace' | 'recall' | 'decomposition' | 'etymology') => void) | undefined;
  internetSearch?: WebSearchSource | undefined;
}) {
  const [printing, setPrinting] = useState(false);
  const actions = [
    { action: 'trace', label: 'Trace', Icon: PracticeIcon },
    { action: 'recall', label: 'Recall', Icon: ExpertPracticeIcon },
    { action: 'decomposition', label: 'Decomposition', Icon: GitBranch },
    { action: 'etymology', label: 'Etymology', Icon: EtymologyIcon },
  ] as const;
  return <div className="word-detail-actions hint-record-actions">
    {destination && actions.map(({ action, label, Icon }) => {
      const unavailable = action === 'trace' || action === 'recall' ? drawUnavailable(hanzi) : action === 'decomposition' ? !decomposition : !etymology;
      const content = <>{unavailable ? <span className="card-source-icon-frame"><Icon aria-hidden="true"/></span> : <Icon aria-hidden="true"/>}<span>{label}</span></>;
      const props = { variant: 'outline' as const, size: 'sm' as const, className: action === 'recall' ? 'card-expert-action' : 'card-practice-action', title: `${label} ${hanzi}`, 'aria-label': `${label} ${hanzi}` };
      if ((action === 'trace' || action === 'recall') && drawUnavailable(hanzi)) return <Button key={action} {...props} disabled className={`${props.className} is-draw-unavailable`} title={`No stroke order recorded for ${hanzi}`}>{content}</Button>;
      if ((action === 'decomposition' && !decomposition) || (action === 'etymology' && !etymology)) return <Button key={action} {...props} disabled className={`${props.className} is-draw-unavailable`} title={action === 'decomposition' ? `No breakdown recorded for ${hanzi}` : `No etymology notes recorded for ${hanzi}`}>{content}</Button>;
      return onCurrentAction
        ? <Button key={action} {...props} onClick={() => { onNavigate(); onCurrentAction(action); }}>{content}</Button>
        : <Button key={action} {...props} asChild><Link to="/characters" search={{ ...destination, card: action === 'trace' || action === 'recall' ? 'practice' : action, ...(action === 'recall' ? { mode: 'recall' as const } : {}) }} onClick={onNavigate}>{content}</Link></Button>;
    })}
    {destination && <>
      <Button variant="outline" size="sm" className={`practice-print-action${drawUnavailable(hanzi) ? ' is-draw-unavailable' : ''}`} disabled={drawUnavailable(hanzi)} aria-label="Print sheet" title={drawUnavailable(hanzi) ? `No stroke order recorded for ${hanzi}` : 'Print a handwriting sheet to practise on paper'} onClick={() => setPrinting(true)}><Printer aria-hidden="true"/><span>Print sheet</span></Button>
      {drawUnavailable(hanzi)
        ? <Button variant="outline" size="sm" className="detail-similar-action is-draw-unavailable" disabled aria-label="Find similar" title={`No stroke order recorded for ${hanzi}`}><ScanSearch aria-hidden="true"/><span>Find similar</span></Button>
        : <FindSimilarAction similar={hanzi} onNavigate={onNavigate}/>}
    </>}
    <DetailWebAction hanzi={hanzi} internetSearch={internetSearch}/>
    {printing && destination && <Suspense fallback={<span role="status">Preparing print sheet…</span>}><HintPracticeSheet text={hanzi} pinyin={pinyin} meaning={meaning} kind={destination.tab} onClose={() => setPrinting(false)}/></Suspense>}
  </div>;
}

/** "Find similar" (single glyphs with recorded strokes): opens the Hanzi finder with this exact
 *  glyph's strokes on the board. Sits at the end of the Trace | Recall row beside Print sheet;
 *  CSS hides its label when that row gets narrow. */
export function FindSimilarAction({ similar, onNavigate }: { similar: string; onNavigate?: (() => void) | undefined }) {
  return <Button asChild variant="outline" size="sm" className="detail-similar-action"><Link to="/finder" search={{ similar }} aria-label="Find similar" title={`Find glyphs whose strokes look like ${similar}`} onClick={onNavigate}><ScanSearch aria-hidden="true"/><span className="practice-row-action-label">Find similar</span></Link></Button>;
}

/** The detail card footer's external example search; null when the card offers none. */
export function DetailWebAction({ hanzi, internetSearch }: { hanzi: string; internetSearch?: { name: string; url: string } | undefined }) {
  return internetSearch ? <WebSearchAction source={internetSearch} hanzi={hanzi} detail/> : null;
}

/** The non-writing detail actions (Find similar, Web search) for the classic action row above. */
export function DetailExtraActions({ hanzi, onNavigate, similar, internetSearch }: { hanzi: string; onNavigate?: (() => void) | undefined; similar?: string | undefined; internetSearch?: { name: string; url: string } | undefined }) {
  return <>
    {similar && <FindSimilarAction similar={similar} onNavigate={onNavigate}/>}
    <DetailWebAction hanzi={hanzi} internetSearch={internetSearch}/>
  </>;
}
