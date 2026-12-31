/** Recorded stroke drawer. The caller owns selection/playback and the Recall lock;
 * folding, deferred panel paint and scroll refs stay local. No native writer lives here. */
import { StrokeGlowFilter, StrokePicture } from './stroke-picture';
import type { StrokeInfo, PanelDrawer, PracticePanel, StrokeInspection } from './writing-practice-types';
import { EtymologyIcon } from './etymology-icon';
import { SourceInfo } from '@/components/tutor/source-info';
import { strokeAccuracyGrade } from '@/lib/stroke-score';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { componentInk, strokeGroupRuns, revealStrokeGroup, type PracticeStrokeGroup } from '@/lib/practice-stroke-groups';
import { ChevronRight, ChevronUp, ChevronDown, GitBranch, Lock, PenTool, Pin, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import type { PracticeMode } from '@/lib/practice-mode';
import type { OutlineSource } from '@/lib/character-enrichment';
import { formatStrokeIndices } from '@/lib/stroke-names';
import { ComponentPronunciation } from './component-pronunciation';
import type { EtymologyRequest } from '@/lib/etymology';
import { EtymologyPanel, etymologyHasContent, useEtymologyViews } from './etymology-section';
import { WordEtymologyPanel } from './word-etymology';
import { historyPosition } from '@/lib/detail-trail';
import { noteDetailEntry, takeRequestedTab } from '@/lib/detail-tab-memory';

// The section under the writer's controls: drawer tabs, not switches. `panel` names the open
// tab — 'strokes' (every stroke tile, in component groups) or 'decomposition' (the character's
// recorded breakdown, `decomposition`, built by StrokesPage) — or '' when collapsed, which shows
// the tab row and a down chevron. Clicking a tab (or that chevron) opens it; the up chevron collapses the section. WritingPractice
// owns and remembers `panel`. The Decomposition tab is absent when there is no breakdown (e.g.
// radical practice). In Recall (`locked`) the tabs stay visible with lock icons, but the drawer
// stays collapsed; finishing or revealing unlocks the same shared
// open/closed panel choice without forcing a collapsed drawer open. Without stroke data only the
// Decomposition tab is offered. The canvas switches
// (Arrows, Next stroke, Names) are not here: they sit beside Play/Reset because they change the
// canvas rather than open something.

type StrokeSidePanel = { floating: boolean; onFloatingChange: (floating: boolean) => void; onClose: () => void };

export function StrokeGuide({ inspection, strokeActivity = 0, side, etymology = null, cardKey, embedded = false, decomposition = null, panel, onPanelChange, locked = false, derivedSource = null, strokes, onPlay, activeStroke, componentIndices = [], scores = [], groups, selectedGroup, onGroupSelect, mapped = false, playing = false, interactive = true, mode = 'watch', outlineSource }: { inspection?: StrokeInspection | null; strokeActivity?: number; decomposition?: PanelDrawer | null; panel: PracticePanel; onPanelChange: (panel: PracticePanel) => void; locked?: boolean; derivedSource?: string | null; outlineSource?: OutlineSource | undefined; selectedGroup: string; onGroupSelect: (id: string) => void; mapped?: boolean; strokes: StrokeInfo[]; onPlay: (index: number) => void; activeStroke: number | null; componentIndices?: number[]; scores?: (number | null)[]; groups: PracticeStrokeGroup[]; playing?: boolean; interactive?: boolean; mode?: PracticeMode; /** Unified record card: the exact etymology request(s) for the Etymology tab (a list = one block per character of a word). */ etymology?: EtymologyRequest | EtymologyRequest[] | null; /** The card's identity, so an Etymology tile link can ask the next card to open on Etymology. */ cardKey?: string | undefined; /** Rendered as the record card's shared drawer (below Details or Practice) rather than inside the writing card. */ embedded?: boolean; /** Record card only: the guide is the side stroke panel (Strokes only, no tabs). The caller mounts it only while it is shown; `floating` lays it over the writing square instead of its own column, and `onClose` hides it. */ side?: StrokeSidePanel | undefined }) {
  const drawerId = `stroke-drawer-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  // Folding affects only tile visibility, never selection, playback or accuracy.
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());
  // Select the tab immediately, then yield a painted placeholder before mounting its
  // potentially expensive trees/tiles. Two frames avoid doing the work before paint.
  // Changing tabs or closing cancels the previous request; Recall never mounts answers.
  const [pendingPanel, setPendingPanel] = useState<PracticePanel>('');
  useEffect(() => {
    if (!pendingPanel || locked) return;
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => setPendingPanel(''));
    });
    return () => { cancelAnimationFrame(firstFrame); cancelAnimationFrame(secondFrame); };
  }, [pendingPanel, locked]);
  const panelReady = !pendingPanel;
  // The stroke tiles scroll inside their own box (styles.css .stroke-component-groups). The box
  // is exactly as tall as the tallest stroke group (measured, and re-measured when tiles wrap),
  // so it stays as short as possible while any one group always fits in it completely. When the
  // current stroke changes (the next one to trace, or the one being played) its whole group is
  // brought to the top of that box. Only the box's own scrollTop moves, never scrollIntoView,
  // so the page and the writing canvas above stay exactly where they are.
  const tilesRef = useRef<HTMLDivElement | null>(null);
  const tilesOpen = !locked && panelReady && panel === 'strokes';
  // A new stroke/drag reopens only its run. Folding it at rest remains possible.
  // Inspection follows the same exact-run rule, without starting playback.
  useEffect(() => {
    const visible = tilesOpen && Boolean(tilesRef.current?.getClientRects().length);
    setCollapsedGroups(current => revealStrokeGroup(current, groups, strokes.length, activeStroke, visible));
  }, [activeStroke, strokeActivity, playing, tilesOpen, groups, strokes.length]);
  useEffect(() => {
    if (!inspection) return;
    const visible = tilesOpen && Boolean(tilesRef.current?.getClientRects().length);
    setCollapsedGroups(current => revealStrokeGroup(current, groups, strokes.length, inspection.index, visible));
  }, [inspection, tilesOpen, groups, strokes.length]);
  useEffect(() => {
    const box = tilesRef.current;
    if (!tilesOpen || !box || typeof ResizeObserver === 'undefined') return;
    const fit = () => {
      const items = [...box.querySelectorAll<HTMLElement>('.stroke-component-group')];
      if (!items.length) { box.style.maxHeight = ''; return; }
      const style = getComputedStyle(box);
      const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      box.style.maxHeight = `${Math.ceil(Math.max(...items.map(item => item.offsetHeight)) + pad)}px`;
    };
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    box.querySelectorAll('.stroke-component-group').forEach(item => observer.observe(item));
    fit();
    // No reset on cleanup: clearing the height between two measurements would interrupt a running scroll.
    return () => observer.disconnect();
  }, [tilesOpen, groups, strokes.length]);
  useEffect(() => {
    const box = tilesRef.current;
    if (!tilesOpen || !box || activeStroke === null) return;
    const group = box.querySelector<HTMLElement>(`[data-stroke-index="${activeStroke}"]`)?.closest<HTMLElement>('.stroke-component-group');
    if (!group) return;
    const frame = box.getBoundingClientRect();
    const area = group.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(box).paddingTop) || 0;
    if (area.top >= frame.top - 1 && area.bottom <= frame.bottom + 1) return; // group already fully in view
    const top = area.top - frame.top + box.scrollTop - pad;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({ top: Math.max(0, top), behavior: calm ? 'auto' : 'smooth' });
  }, [activeStroke, tilesOpen, collapsedGroups]);
  // Inspection scrolls only the panel, never plays a stroke or changes the quiz position.
  // A fresh request object also lets repeated taps bring the same tile back into view.
  useEffect(() => {
    const box = tilesRef.current;
    if (!tilesOpen || !box || !inspection) return;
    const tile = box.querySelector<HTMLElement>(`[data-stroke-index="${inspection.index}"]`);
    if (!tile) return;
    const top = tile.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    box.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [inspection, tilesOpen, collapsedGroups]);
  // One shared glow filter for every tile's current stroke (ids must be valid in url(#…)).
  const glowId = `stroke-glow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const hasStrokes = strokes.length > 0;
  // The last tab the learner had open, so the collapsed chevron reopens the same drawer.
  const lastPanel = useRef<PracticePanel>('');
  if (panel) lastPanel.current = panel;
  // Etymology (unified card only): resolved up front so the tab hides itself when the record
  // has no notes, exactly as the details drawer did; offered while still unresolved.
  const wordList = Array.isArray(etymology);
  const requests = useMemo(() => etymology === null ? [] : Array.isArray(etymology) ? etymology : [etymology], [etymology]);
  const views = useEtymologyViews(requests, requests.length > 0);
  const view = views === undefined ? undefined : views[0] ?? null;
  const hasEtymology = requests.length > 0 && (views === undefined || views.some(etymologyHasContent));
  // An Etymology tile link asks the next card to open on its Etymology tab (detail-tab-memory.ts).
  const historyKey = historyPosition().key ?? '';
  if (cardKey) noteDetailEntry(historyKey, cardKey);
  useEffect(() => {
    if (!cardKey || locked) return;
    const requested = takeRequestedTab(historyKey, cardKey);
    if (requested) onPanelChange(requested);
  }, [historyKey, cardKey, locked]); // eslint-disable-line react-hooks/exhaustive-deps
  // An expanded example grid in the same card closes the drawer below it for now, giving the
  // tile scroller room, without changing the remembered tab.
  const rootRef = useRef<HTMLDivElement>(null);
  const [suppressed, setSuppressed] = useState(false);
  useEffect(() => {
    const card = embedded ? rootRef.current?.closest('.detail-sheet-body') : null;
    if (!card) return;
    const collapse = () => setSuppressed(true);
    card.addEventListener('character-grid-expand', collapse);
    return () => card.removeEventListener('character-grid-expand', collapse);
  });
  const choose = (next: PracticePanel) => { setSuppressed(false); setPendingPanel(next); onPanelChange(next); };
  if (!hasStrokes && !decomposition && !hasEtymology) return null;
  const closed = suppressed && !side; // the side panel has its own close button and never folds itself
  // Locking temporarily collapses the drawer without changing the remembered selection.
  // Reveal/completion restores that selection; Reset collapses it again without leaking answers.
  const showDecomposition = !locked && Boolean(decomposition) && panel === 'decomposition' && !closed;
  const showStrokes = !locked && hasStrokes && panel === 'strokes' && !closed;
  const showEtymology = !locked && hasEtymology && panel === 'etymology' && !closed;
  const open = showStrokes || showDecomposition || showEtymology;
  const reopenPanel: PracticePanel = (lastPanel.current === 'decomposition' && decomposition) || (lastPanel.current === 'etymology' && hasEtymology) ? lastPanel.current : hasStrokes ? 'strokes' : decomposition ? 'decomposition' : 'etymology';
  // Learner-facing note only: dataset names and versions live in Preferences → License information.
  const strokesInfo = <SourceInfo inline className="detail-footnote">Stroke order loads online.{outlineSource && <><br/>{outlineSource.exact ? `These strokes are drawn in ${outlineSource.style} style.` : `These strokes are drawn in ${outlineSource.style} style, taken from the closely related form ${outlineSource.recordedAs}.`}</>}{mapped && <><br/>Colours group the strokes by component. The grouping is automatic and not yet checked.</>}</SourceInfo>;
  const tabId = (name: string) => `${drawerId}-${name}`;
  return (
    <div ref={rootRef} role={side ? 'region' : undefined} aria-label={side ? 'Strokes' : undefined} className={`stroke-guide${embedded ? ' detail-tabs' : ''}${side ? ` stroke-side${side.floating ? ' is-floating' : ''}` : ''}${interactive ? '' : ' stroke-guide-readonly'}${open ? ' is-open' : ''}${locked ? ' is-locked' : ''}`}>
      <StrokeGlowFilter id={glowId}/>
      {/* Side stroke panel (record card): a title row instead of tabs. Pin switches between the
          panel's own column and floating over the square (hidden where the panel stacks below);
          the arrow hides the panel without changing the Next stroke switch. */}
      {side && <div className="stroke-tabs stroke-side-head">
        <span className="stroke-tab-item"><span role="heading" aria-level={3} id={tabId('strokes')} className="stroke-tab stroke-side-title"><PenTool size={13} aria-hidden="true"/>Strokes<kbd className="detail-shortcut-key" aria-hidden="true">S</kbd></span>{/* The pin sits where the tab's (i) note would be; this title carries no hint. */}<Button variant="ghost" size="icon" className="stroke-tabs-collapse stroke-side-pin" aria-pressed={!side.floating} aria-label="Pin strokes beside the square" title={side.floating ? 'Pin beside the square' : 'Float over the square'} onClick={() => side.onFloatingChange(!side.floating)}><Pin size={16} aria-hidden="true" className="stroke-pin-icon" fill={side.floating ? 'none' : 'currentColor'}/></Button>{derivedSource && <span className="stroke-derived-pill" title={`Stroke names assembled from this form's parts by ${derivedSource}; not checked against the official standard`}>Derived · unverified</span>}</span>
        <span className="stroke-side-actions">
          <Button variant="ghost" size="icon" className="stroke-tabs-collapse stroke-side-close" aria-label="Hide strokes" aria-keyshortcuts="S" title="Hide strokes (S)" onClick={side.onClose}><ChevronRight size={18} className="stroke-side-close-aside" aria-hidden="true"/><ChevronUp size={18} className="stroke-side-close-stacked" aria-hidden="true"/></Button>
        </span>
      </div>}
      {!side && <div className="stroke-tabs">
        <div className="stroke-tab-list" role="tablist" aria-label="Character details">
          {hasStrokes && <span className="stroke-tab-item">
            <button type="button" role="tab" id={tabId('strokes')} className="stroke-tab" aria-selected={showStrokes} aria-controls={showStrokes ? drawerId : undefined} disabled={locked} title={locked ? 'Locked until you finish or reveal' : `Show all ${strokes.length} stroke tiles`} onClick={() => choose(showStrokes ? '' : 'strokes')}>{locked ? <Lock size={13} aria-hidden="true"/> : <PenTool size={13} aria-hidden="true"/>}Strokes</button>
            {showStrokes && strokesInfo}
            {showStrokes && derivedSource && <span className="stroke-derived-pill" title={`Stroke names assembled from this form's parts by ${derivedSource}; not checked against the official standard`}>Derived · unverified</span>}
          </span>}
          {decomposition && <span className="stroke-tab-item">
            <button type="button" role="tab" id={tabId('decomposition')} className="stroke-tab" aria-selected={showDecomposition} aria-controls={showDecomposition ? drawerId : undefined} disabled={locked} title={locked ? 'Locked until you finish or reveal' : 'Show the decomposition'} onClick={() => choose(showDecomposition ? '' : 'decomposition')}>{locked ? <Lock size={13} aria-hidden="true"/> : <GitBranch size={13} aria-hidden="true"/>}Decomposition</button>
            {showDecomposition && decomposition.info}
          </span>}
          {hasEtymology && <span className="stroke-tab-item">
            <button type="button" role="tab" id={tabId('etymology')} className="stroke-tab" aria-selected={showEtymology} aria-controls={showEtymology ? drawerId : undefined} disabled={locked} title={locked ? 'Locked until you finish or reveal' : 'Show the etymology notes'} onClick={() => choose(showEtymology ? '' : 'etymology')}>{locked ? <Lock size={13} aria-hidden="true"/> : <EtymologyIcon size={13} aria-hidden="true"/>}Etymology</button>
          </span>}
        </div>
        {locked && !open && <span className="stroke-lock-note">Locked until you finish or reveal</span>}
        <Button variant="ghost" size="icon" className="stroke-tabs-collapse" disabled={locked} aria-label={open ? 'Collapse details' : 'Expand details'} title={locked ? 'Locked until you finish or reveal' : open ? 'Collapse' : 'Expand'} aria-expanded={open} onClick={() => choose(open ? '' : reopenPanel)}>{open ? <ChevronUp size={18} aria-hidden="true"/> : <ChevronDown size={18} aria-hidden="true"/>}</Button>
      </div>}
      {!locked && open && !panelReady && <div className="stroke-drawer" id={drawerId} role="tabpanel" aria-labelledby={tabId(panel)} aria-busy="true"><div className="section-placeholder" role="status"><span className="sr-only">Loading {panel}…</span><div className="section-placeholder-lines" aria-hidden="true"><span className="section-placeholder-block"/><span className="section-placeholder-block"/><span className="section-placeholder-block"/></div></div></div>}
      {panelReady && showDecomposition && decomposition && <div className="stroke-drawer stroke-drawer-decomposition" id={drawerId} role="tabpanel" aria-labelledby={tabId('decomposition')}>{decomposition.body}</div>}
      {panelReady && showEtymology && <div className="stroke-drawer detail-drawer-etymology etymology-section" id={drawerId} role="tabpanel" aria-labelledby={tabId('etymology')}>{wordList ? <WordEtymologyPanel requests={requests} views={views}/> : <EtymologyPanel view={view}/>}</div>}
      {panelReady && showStrokes && (
        <div className="stroke-drawer" id={drawerId} role={side ? 'group' : 'tabpanel'} aria-labelledby={tabId('strokes')}>
          <div className="stroke-component-groups" ref={tilesRef}>
          {strokeGroupRuns(groups, strokes.length).map((run, runIndex) => <Collapsible className="stroke-component-group" key={`${run.group.id}-${runIndex}`} data-component-group={run.group.id} open={!collapsedGroups.has(`${run.group.id}-${runIndex}`)} onOpenChange={open => setCollapsedGroups(current => { const next = new Set(current); const key = `${run.group.id}-${runIndex}`; if (open) next.delete(key); else next.add(key); return next; })}>
            <div className="stroke-component-heading"><Button variant="ghost" size="sm" className="stroke-component-label" disabled={mode === 'recall' || playing} aria-label={`Highlight ${run.group.glyph ?? 'unrecorded part'} strokes ${run.group.strokeIndices.map(i => i + 1).join(', ')}`} aria-pressed={mode === 'trace' ? run.group.strokeIndices.every(i => componentIndices.includes(i)) : selectedGroup === run.group.id} onClick={() => onGroupSelect(mode === 'watch' && selectedGroup === run.group.id ? '' : run.group.id)}><span className="component-color-marker" style={{ background: componentInk(run.group.palette) }}/><span lang="zh-CN">{run.group.glyph ?? '—'}</span><span className="stroke-component-indices">{formatStrokeIndices(run.indices)}</span></Button>{run.group.glyph && <ComponentPronunciation glyph={run.group.glyph} position={run.group.position} owner={run.group.owner} showMeaning/>}<CollapsibleTrigger asChild><Button variant="ghost" size="icon" className="stroke-group-collapse" aria-label={`Toggle ${run.group.glyph ?? 'unrecorded part'} stroke group ${formatStrokeIndices(run.indices)}`}><ChevronDown size={18} aria-hidden="true"/></Button></CollapsibleTrigger></div>
            <CollapsibleContent asChild><ol className="stroke-guide-strip">
            {run.indices.map(i => { const stroke = strokes[i]; if (!stroke) return null; return (
              <li key={i} data-stroke-index={i} data-inspected={inspection?.index === i || undefined} className={strokeAccuracyGrade(scores[i]) ? `stroke-grade-${strokeAccuracyGrade(scores[i])}` : undefined}>
                <Button variant="ghost"
                   type="button"
                   disabled={!interactive || playing}
                  className={`stroke-chip${mode !== 'recall' && activeStroke === i ? ' active' : ''}${componentIndices.includes(i) ? ' component-highlighted' : ''}${stroke.ambiguous ? ' has-ambiguous' : ''}`}
                  title={mode === 'trace' ? `Continue tracing after stroke ${i + 1}` : `Play stroke ${i + 1}`}
                  aria-label={mode === 'trace' ? `Continue tracing after stroke ${i + 1}` : `Play stroke ${i + 1}`}
                  aria-current={activeStroke === i ? 'step' : undefined}
                  aria-pressed={mode === 'trace' ? componentIndices.includes(i) : undefined}
                  onClick={() => onPlay(i)}
                >
                  {/* Number and accuracy share a centred caption outside the square, keeping
                      the judged stroke completely unobstructed. Reserve the same row height
                      for unscored tiles so pictures in a row remain aligned. */}
                  <span className="stroke-caption"><span className="stroke-index">{i + 1}</span>{scores[i] != null && <><span className="stroke-caption-separator" aria-hidden="true">·</span><span className="stroke-score">{scores[i]}%</span></>}</span>
                  <span className="stroke-frame">
                    {/* Earlier strokes fuller in their component colour, later ones faint, this one glowing. */}
                    <StrokePicture strokes={strokes} groups={groups} index={i} glowId={glowId}/>
                    {stroke.estimated && <span className="stroke-estimated" title={stroke.fallbackReason === 'source-name-conflict' ? 'Unresolved source alternatives; longer names are listed first as fallback only' : 'No usable recorded stroke name — basic name estimated from this stroke’s shape'}>est.</span>}
                    {!stroke.estimated && stroke.provisional && <span className="stroke-estimated" title="Source-based name version; unverified">ver.</span>}
                    {stroke.ambiguous && <span className="stroke-ambiguous" title="The source records two names for this stroke"><TriangleAlert size={10} aria-hidden="true"/></span>}
                  </span>
                  <span className="stroke-pinyin" title={stroke.source ? `${stroke.estimated ? 'Fallback alternatives' : stroke.provisional ? 'Name version' : 'Recorded names'} from ${stroke.source}; not independently reviewed` : undefined}>{stroke.pinyin}</span>
                </Button>
              </li>
            ); })}
          </ol></CollapsibleContent></Collapsible>)}
          </div>
        </div>
      )}
    </div>
  );
}
