// Sound chart: every attested syllable, grouped by initial, with a player for
// the selected syllable. Inputs: loaded data, the shared
// player, the applied URL filters and the URL-selected syllable and tone (both live
// in the URL, so browser Back and the card's own Back restore them exactly).
// The card's Back trail (soundTrail) remembers syllables opened from inside the card.
// The chosen syllable always opens in the floating window (PinyinSoundSheet) — at every
// width — so the grid below keeps its full width and the card only ever grows downward.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, ChevronDown, ListMusic, Square, TriangleAlert, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClickHint } from './click-hint';
import { HintBody } from './source-info';
import { SoundPlaybackRow } from './sound-playback-row';
import { FINAL_GROUPS, INITIAL_GROUPS, chartFilterOptions, TONE_HINTS, TONE_NAMES, directSoundMatch, findSyllable, hasRecording, neutralRecording, matchesFinal, matchesInitial, matchesSyllable, soundAlikes, soundId, syllableTonesHint, sortSyllables, toneMark, type PinyinData, type PinyinSyllable, type Tone } from '@/lib/pinyin-guide';
import { DraftFilterForm, SearchInput } from './filter-form';
import { FilterSelect, type FilterSelectItem } from './filter-select';
import { ToneContour, sound, type PinyinPlayer } from './pinyin-shared';
import { SyllableCharacters } from './pinyin-characters';
import { PinyinSoundSheet } from './pinyin-sound-sheet';
import { useRecordGridAction } from './record-grid-action';
import { backTrailSteps } from './detail-sheet';
import { SoundDetailHeading } from './sound-detail-heading';
import { focusRecordCard, soundOrigin } from '@/lib/selection-scroll';
import { historyEntry, historyPosition, rememberSoundDetail, soundTrail, visitAt } from '@/lib/detail-trail';
import { soundChartGroups, type SoundGrouping } from '@/lib/pinyin-chart-groups';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import type { ReactNode } from 'react';

const neutralRecordingHint = <HintBody><strong>Neutral tone in speech</strong><br/>The neutral tone has no fixed pitch. In words, it is higher or lower depending on the preceding tone, so it may sound different from this recording.<br/>See the neutral-tone examples in Tone changes.</HintBody>;

/** Main sound drawer: starts open, keeps its own fold state, and reopens when
 * navigation selects one of its sounds. Folding never changes the sound sequence. */
function SoundChartSection({ label, summary, selected, children }: { label: string; summary: string; selected: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  useEffect(() => { if (selected) setOpen(true); }, [selected]);
  return <Collapsible open={open} onOpenChange={setOpen} asChild>
    <section className="pinyin-group" aria-label={summary && label === 'Finals with' ? `${label} ${summary}` : label}>
      <h2 className="pinyin-group-title"><CollapsibleTrigger asChild>
        <Button variant="ghost" type="button" className="pinyin-group-toggle"><ChevronDown aria-hidden="true"/><span className="pinyin-group-label">{label}</span>{summary && <span>{summary}</span>}</Button>
      </CollapsibleTrigger></h2>
      <CollapsibleContent>{children}</CollapsibleContent>
    </section>
  </Collapsible>;
}

/** The Sound card's five fixed tone slots, in column order. */
const ALL_TONES: readonly Tone[] = [1, 2, 3, 4, 5];

export type ChartFilters = { q: string; initial: string; final: string };

/**
 * Initial dropdown. `available` (optional, the Sound chart's narrowed choices from
 * chartFilterOptions) hides initials — and whole groups — with no matching syllable;
 * the current value is always kept. Without it (drills) every initial is offered.
 */
export function InitialSelect({ value, onChange, available }: { value: string; onChange: (value: string) => void; available?: ReadonlySet<string | null> }) {
  const offered = (initial: string | null) => !available || available.has(initial) || value === (initial ?? 'none');
  const items: FilterSelectItem[] = [{ value: '', label: 'All initials', className: 'pinyin-filter-option' }];
  INITIAL_GROUPS.forEach((group, index) => {
    const groupValue = `group:${index}`;
    const initials = group.initials.filter(offered);
    if (!initials.length && value !== groupValue) return;
    // Same explicit parent/child hierarchy as TopicSelect: one selectable group
    // heading, then indented exact initials, without a second nonselectable label.
    items.push(
      { value: groupValue, label: `${group.label}${group.initials[0] ? ` · ${group.initials.join(' ')}` : ''}`, parent: true, className: 'pinyin-filter-option' },
      ...(group.initials[0] !== null ? initials.map(initial => ({ value: initial ?? 'none', label: initial ?? 'none', nested: true, className: 'pinyin-filter-option' })) : []),
    );
  });
  return <FilterSelect ariaLabel="Filter by initial" value={value} onValueChange={onChange} items={items} />;
}
/** Final dropdown; `available` narrows it exactly as for InitialSelect. */
export function FinalSelect({ value, onChange, available }: { value: string; onChange: (value: string) => void; available?: ReadonlySet<string> }) {
  const offered = (final: string) => !available || available.has(final) || value === final;
  const items: FilterSelectItem[] = [{ value: '', label: 'All finals', className: 'pinyin-filter-option' }];
  FINAL_GROUPS.forEach((group, index) => {
    const groupValue = `group:${index}`;
    const finals = group.finals.filter(offered);
    if (!finals.length && value !== groupValue) return;
    items.push(
      { value: groupValue, label: `Finals with ${group.label}`, parent: true, className: 'pinyin-filter-option' },
      ...finals.map(final => ({ value: final, label: final, nested: true, className: 'pinyin-filter-option' })),
    );
  });
  return <FilterSelect ariaLabel="Filter by final" value={value} onValueChange={onChange} items={items} />;
}

/**
 * Five fixed tone positions on every tile: recorded tones filled, unrecorded attested
 * tones hollow, and unavailable tones marked with muted crosses. The neutral slot stays reserved even when
 * the syllable has no neutral tone, so tone 4 never shifts left between neighbouring tiles.
 * A neutral dot is filled only by an exact word recording in that neutral reading (吗 for ma).
 */
function TileTones({ data, syllable }: { data: PinyinData; syllable: PinyinSyllable }) {
  return <span className="pinyin-tile-tones" aria-hidden="true">{ALL_TONES.map(t => <TileToneBadge key={t} tone={t} state={hasRecording(data, syllable.base, t) ? 'on' : syllable.tones.includes(t) ? 'off' : 'none'} />)}</span>;
}

// Pitch mark drawn inside a tile badge, in a 20×20 box: level, rising, dip-and-rise,
// falling, and a bold centre dot for the neutral tone.
const BADGE_MARKS: Record<Exclude<Tone, 5>, string> = { 1: 'M5 10 L15 10', 2: 'M6 14 L14 6', 3: 'M5 7 Q8.5 15.5 11.5 13 T15 6', 4: 'M6 6 L14 14' };

/**
 * One tone position on a grid tile. Inputs: the tone and its state — 'on' (recorded:
 * solid tone-coloured circle, light mark), 'off' (the tone exists but has no
 * recording: hollow ring with the mark in the tone's colour; the neutral tone is
 * grey) or 'none' (the syllable has no such tone: a bare cross that keeps the
 * five positions aligned).
 */
function TileToneBadge({ tone, state }: { tone: Tone; state: 'on' | 'off' | 'none' }) {
  if (state === 'none') return <svg viewBox="0 0 20 20" className={`pinyin-tile-badge tone-${tone} none`} focusable="false"><path d="M6 6 L14 14 M14 6 L6 14" className="pinyin-tile-badge-mark" /></svg>;
  return <svg viewBox="0 0 20 20" className={`pinyin-tile-badge tone-${tone} ${state}`} focusable="false">
    <circle cx="10" cy="10" r="9" className="pinyin-tile-badge-ring" />
    {tone === 5 ? <circle cx="10" cy="10" r="3.4" className="pinyin-tile-badge-dot" /> : <path d={BADGE_MARKS[tone]} className="pinyin-tile-badge-mark" />}
  </svg>;
}

// Chart instances currently mounted, and whether the last one left to open a character's
// details. The trail is cleared a tick after the chart unmounts unless it left for a
// character (whose details window offers Back to this sound); the deferred check also
// survives React's development double-mount without wiping the trail.
let chartMounts = 0;
let leftForCharacter = false;
// A Back step is identified by its history entry (historyEntry), not just its URL.

export function PinyinChart({ data, player, filters, selected, tone: requestedTone, slow, onSlow, onSelect, onTone, onFilters, grouping = 'initials', onGrouping, expanded = false, onExpanded }: {
  grouping?: SoundGrouping; onGrouping?: (mode: SoundGrouping) => void;
  expanded?: boolean; onExpanded?: (expanded: boolean) => void;
  data: PinyinData; player: PinyinPlayer; filters: ChartFilters; selected?: string | undefined; tone: Tone | null; slow: import('@/lib/audio').PronunciationSpeed;
  onSlow: (slow: import('@/lib/audio').PronunciationSpeed) => void; onSelect: (base: string | undefined, tone?: Tone) => void; onTone: (tone: Tone | undefined) => void;
  /** `pick`: the sound the applied search names outright (see directSoundMatch), selected in the same history step. */
  onFilters: (filters: ChartFilters, pick?: { base: string; tone: Tone }) => void;
}) {
  const sorted = useMemo(() => sortSyllables(data.syllables), [data]);
  const visible = useMemo(() => sorted.filter(s => matchesSyllable(s, filters.q) && matchesInitial(s, filters.initial) && matchesFinal(s, filters.final)), [sorted, filters]);
  const groups = useMemo(() => soundChartGroups(visible, grouping), [visible, grouping]);
  const active = Boolean(filters.q || filters.initial || filters.final);
  const syllable = selected ? findSyllable(data, selected) : undefined;
  // Resolve the default synchronously from the recorded inventory, never through a
  // post-render effect: exact-tone links must show their associated tone on the
  // very first card render. Selecting a default does not start audio or add history.
  const tone = requestedTone ?? ALL_TONES.find(t => syllable?.tones.includes(t)) ?? null;
  const chooseTone = (t: Tone) => { onTone(t); if (syllable && hasRecording(data, syllable.base, t)) void player.play(sound(syllable.base, t)); };

  // Drop the card's Back step once history is back at it (card Back or browser Back).
  useEffect(() => { soundTrail.sync(historyEntry()); }, [selected, tone]);
  useEffect(() => {
    chartMounts += 1; leftForCharacter = false;
    return () => { chartMounts -= 1; setTimeout(() => { if (chartMounts === 0 && !leftForCharacter) soundTrail.clear(); }, 0); };
  }, []);

  // Number keys 1–4 play that tone of the selected syllable (not while typing).
  useEffect(() => {
    if (!syllable) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName))) return;
      const t = Number(event.key) as Tone;
      if (t >= 1 && t <= 4 && hasRecording(data, syllable.base, t)) { event.preventDefault(); onTone(t); void player.play(sound(syllable.base, t)); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [syllable, data, player, onTone]);

  // A syllable picked from "Sounds alike" also brings its grid tile into view and
  // focus once the new selection has rendered. Only that path sets the ref, so a
  // grid click (tile already on screen) or a URL/history change never scrolls.
  // A tile hidden by the current filters simply isn't found and nothing moves.
  const chartRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<string | null>(null);
  const revealTile = (base: string, behavior: ScrollBehavior) => {
    const tile = chartRef.current?.querySelector<HTMLElement>(`.pinyin-tile[data-base="${CSS.escape(base)}"]`);
    if (!tile) return;
    // While the window is open, focus stays inside it (the tile is only scrolled to).
    if (!document.querySelector('.pinyin-sound-sheet')) tile.focus({ preventScroll: true });
    // Scroll only when the tile is not fully visible below the sticky header
    // (84px, matching .pinyin-player's top), so visible tiles never move;
    // then centre it in the visible band.
    const rect = tile.getBoundingClientRect(), bottom = window.innerHeight;
    if (rect.top < 84 || rect.bottom > bottom) window.scrollBy({ top: rect.top + rect.height / 2 - (84 + bottom) / 2, behavior });
  };
  useEffect(() => {
    const base = revealRef.current;
    if (!base || base !== selected) return;
    revealRef.current = null;
    revealTile(base, 'smooth');
  }, [selected]);
  // Arriving at the chart with a syllable already selected — from the Start page's
  // sound card, a shared link, or Back from a character opened in "In a character" —
  // brings that syllable's tile into view and focus. The reveal waits two frames so
  // the router's scroll restoration runs first and cannot scroll the tile away again.
  const revealOnMount = useRef(true);
  useEffect(() => {
    if (!revealOnMount.current || !selected) return;
    // Cleared only once the reveal runs, so a development double-mount (which cancels
    // the first frame) still reveals on the second run.
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { revealOnMount.current = false; revealTile(selected, 'auto'); }); });
    return () => cancelAnimationFrame(frame);
  }, []);
  // A sound-alike is a link inside the card: remember the sound being left for Back,
  // keep the chosen tone when the other syllable has it, and play it if recorded.
  const selectAlike = (base: string, label: string, current: Tone | null) => {
    const keep = current !== null && findSyllable(data, base)?.tones.includes(current) ? current : undefined;
    soundTrail.push({ label, href: historyEntry() });
    revealRef.current = base;
    onSelect(base, keep);
    if (keep !== undefined && hasRecording(data, base, keep)) void player.play(sound(base, keep));
  };

  // Arrival from another page (Start, a glyph card or details, a lesson…) with a syllable
  // already chosen: the window behaves like a details window, and Close returns through
  // history to the page it came from. Decided once per mount from the history entry just
  // before this one (recorded by the root), so later picks inside the window keep it open
  // and Close still knows where to go back to.
  const [arrival, setArrival] = useState<number | null>(null);
  useEffect(() => {
    const index = historyPosition().index;
    if (!selected || index === undefined) return;
    const before = visitAt(index - 1);
    if (before && before.pathname !== window.location.pathname) setArrival(index - 1);
  }, []);
  // Arrived from another page: the window behaves like a details window, so it shows no
  // centred Previous/Next — those belong only to the chart's own window.
  const detailsMode = arrival !== null;
  const trail = useSyncExternalStore(soundTrail.subscribe, soundTrail.get, soundTrail.get);
  // The card's live back chain, newest first: the same filter the details window uses, so a
  // step whose history entry has been overwritten (a new page after it) never offers a Back.
  const backSteps = backTrailSteps(trail, historyPosition().index);
  // Previous/Next in the window walk the cards the grid shows, in grid order;
  // like a grid click they start a fresh Back trail.
  const ordered = useMemo(() => groups.flatMap(group => group.subgroups.flatMap(subgroup => subgroup.items)), [groups]);
  const position = syllable ? ordered.findIndex(s => s.base === syllable.base) : -1;
  const step = (index: number) => { const target = ordered[index]; if (!target) return; player.stop(); soundTrail.clear(); revealRef.current = target.base; onSelect(target.base); };
  const closedBase = useRef<string | null>(null);
  // The tile whose window was just closed keeps the hover look (.is-recent)
  // so the eye finds it again; pointing at another tile, or choosing any tile, drops it.
  const [recent, setRecent] = useState<string | null>(null);
  // Grid is independent of Close: even an arrival from a word stays on Sound chart.
  const gridShortcut = useRecordGridAction(syllable ? { title: syllable.base, library: 'Sound chart', reveal: () => {
    player.stop(); soundTrail.clear(); setArrival(null);
    closedBase.current = syllable.base; onSelect(undefined);
  } } : undefined);
  // The card's own content; the window's bar already carries Back and Close.
  const panel = <PinyinPlayerPanel data={data} player={player} syllable={syllable} tone={tone} slow={slow} onSlow={onSlow} onTone={chooseTone} inSheet
    onPlayAll={() => { if (!syllable) return; onTone(undefined); void player.sequence(syllable.tones.filter(t => hasRecording(data, syllable.base, t)).map(t => sound(syllable.base, t))); }}
    onSelect={selectAlike} onLeave={() => { player.stop(); leftForCharacter = true; }} />;

  return <div className="pinyin-chart-host"><div className="pinyin-chart-layout" ref={chartRef}>
    <div className={`pinyin-chart-main${expanded ? ' pinyin-chart-expanded' : ''}`}>
      {/* The small syllable pool filters live through the shared form; dropdown facets
          stay scoped to the current search and the other selected dropdown. */}
      {/* Applying a toned search (ma1) that leaves one exact tile also selects that syllable
          and tone, as a grid click would (fresh Back trail, no sound plays by itself). */}
      <DraftFilterForm live embeddedSearch historyScope="sound-chart" searchKey="q" applied={filters} active={active} count={visible.length} onApply={f => {
        const next = sorted.filter(s => matchesSyllable(s, f.q) && matchesInitial(s, f.initial) && matchesFinal(s, f.final));
        const pick = directSoundMatch(next, f.q) ?? undefined;
        if (pick && (pick.base !== selected || pick.tone !== tone)) { player.stop(); soundTrail.clear(); }
        onFilters(f, pick);
      }} onClear={() => { const empty = { q: '', initial: '', final: '' }; onFilters(empty); return empty; }}
        chips={[...(filters.initial ? [{ label: filters.initial === 'none' ? 'No initial' : filters.initial.startsWith('group:') ? INITIAL_GROUPS[Number(filters.initial.slice(6))]?.label ?? '' : filters.initial, clear: { initial: '' } }] : []), ...(filters.final ? [{ label: filters.final.startsWith('group:') ? `Finals with ${FINAL_GROUPS[Number(filters.final.slice(6))]?.label}` : filters.final, clear: { final: '' } }] : [])]}
        filterFields={({ draft, patch }) => { const options = chartFilterOptions(sorted, filters.q, draft.initial, draft.final); return <><InitialSelect value={draft.initial} available={options.initials} onChange={initial => patch({ initial })} /><FinalSelect value={draft.final} available={options.finals} onChange={final => patch({ final })} /></>; }}>
        {({ draft, patch }) => <SearchInput ariaLabel="Search syllables" placeholder="Find a syllable: rén, ren2, ren…" value={draft.q} onChange={q => patch({ q })}/>}
      </DraftFilterForm>
      <div className="flex flex-wrap items-center gap-x-4">
      {onGrouping && <div className="lesson-view-switch writer-speed-options" role="group" aria-label="Organise sounds">
        <Button variant="ghost" size="sm" type="button" className={grouping === 'initials' ? 'active' : ''} aria-pressed={grouping === 'initials'} onClick={() => onGrouping('initials')}>By initials</Button>
        <Button variant="ghost" size="sm" type="button" className={grouping === 'finals' ? 'active' : ''} aria-pressed={grouping === 'finals'} onClick={() => onGrouping('finals')}>By finals</Button>
      </div>}
      {onExpanded && <div className="lesson-view-switch writer-speed-options" role="group" aria-label="Sound grid view">
        <Button variant="ghost" size="sm" type="button" className={!expanded ? 'active' : ''} aria-pressed={!expanded} onClick={() => onExpanded(false)}>Compact</Button>
        <Button variant="ghost" size="sm" type="button" className={expanded ? 'active' : ''} aria-pressed={expanded} onClick={() => onExpanded(true)}>Expanded</Button>
      </div>}
      </div>
      {expanded && player.error && <p className="pinyin-audio-error" role="alert">{player.error}</p>}
      {groups.length === 0 ? <div className="record-gap pinyin-absent"><p>No syllable matches this search.</p></div> : groups.map(group => <SoundChartSection key={`${grouping}:${group.label}`} label={grouping === 'finals' ? 'Finals with' : group.label} summary={grouping === 'finals' ? group.label.replace('Finals with ', '') : group.summary} selected={group.subgroups.some(subgroup => subgroup.items.some(s => s.base === selected))}>
        {group.subgroups.map(subgroup => <fieldset key={subgroup.label} className="pinyin-initial-group">
          <legend className="pinyin-initial-title">{subgroup.label}</legend>
        <div className="pinyin-tiles">{subgroup.items.map(s => {
          const recorded = s.tones.filter(t => hasRecording(data, s.base, t)).length;
          const open = () => { setRecent(null); player.stop(); soundTrail.clear(); onSelect(s.base === selected ? undefined : s.base); };
          // Expanded cards have sibling navigation/playback buttons, never nested buttons.
          // Only the circles intercept clicks; their spelling and the rest of the tile open details.
          if (expanded) return <div key={s.base} data-base={s.base} className={`pinyin-tile${s.base === selected ? ' is-selected' : ''}${s.base === recent ? ' is-recent' : ''}`}
            onPointerEnter={() => { if (recent && recent !== s.base) setRecent(null); }}>
            <button type="button" className="absolute inset-0 rounded-[inherit]" aria-label={`Open ${s.base} sound details`} title={syllableTonesHint(s)} onClick={open}/>
            <span className="pinyin-tile-base pointer-events-none" lang="zh-Latn-pinyin">{s.base}</span>
            <span className="pinyin-tile-tones pointer-events-none">{ALL_TONES.map(t => {
              const playable = hasRecording(data, s.base, t);
              const exists = s.tones.includes(t);
              const state = playable ? 'on' : exists ? 'off' : 'none';
              const label = toneMark(s.base, t);
              return <span key={t} className="flex flex-col items-center gap-1">
                {exists || playable ? <button type="button" className={`pinyin-grid-tone pointer-events-auto tone-${t}`} aria-label={playable ? `Listen to ${label}` : `Open ${label} · no recording`}
                  title={playable ? `Listen to ${label}` : `No recording · open ${label} sound details`}
                  aria-busy={player.playing === soundId(s.base, t)}
                  onClick={() => { if (playable) { if (player.playing !== soundId(s.base, t)) void player.play(sound(s.base, t)); } else { player.stop(); soundTrail.clear(); onSelect(s.base, t); } }}>
                  <TileToneBadge tone={t} state={state}/>
                </button> : <TileToneBadge tone={t} state={state}/>}
                <span className={playable ? `tone-pair-syllable tone-${t}` : 'text-muted-foreground'} lang="zh-Latn-pinyin">{exists || playable ? label : '–'}</span>
              </span>;
            })}</span>
          </div>;
          return <button key={s.base} type="button" data-base={s.base} className={`pinyin-tile${s.base === selected ? ' is-selected' : ''}${s.base === recent ? ' is-recent' : ''}`}
            onPointerEnter={() => { if (recent && recent !== s.base) setRecent(null); }} aria-pressed={s.base === selected}
            // Hovering the card lists the tones this syllable really has (attested spellings)
            // before the click opens the sound card; recording status stays out of the hint.
            title={syllableTonesHint(s)}
            aria-label={`${s.base}, ${recorded} tone${recorded === 1 ? '' : 's'} recorded`}
            // Selecting a tile only opens it in the player — it never plays or highlights
            // a tone by itself; any sound still running from the previous syllable stops.
            // A grid card starts a fresh Back trail, like Previous/Next in the details window.
            onClick={open}>
            <span className="pinyin-tile-base" lang="zh-Latn-pinyin">{s.base}</span>
            <TileTones data={data} syllable={s} />
          </button>;
        })}</div>
        </fieldset>)}
      </SoundChartSection>)}
    </div>
    {/* The chosen syllable always opens in the floating window (the same top-anchored
        modal as the Glyphs details), at every width, so the grid keeps its full width.
        The window's Back offers the card's whole live chain (newest first), so a learner
        who followed several "Sounds alike" links can jump straight back to any of them. */}
    <PinyinSoundSheet open={Boolean(syllable)} title={syllable?.base ?? ''} gridAction={gridShortcut} back={backSteps[0]} steps={backSteps} position={detailsMode ? -1 : position} total={detailsMode ? 0 : ordered.length}
        onLeave={() => {
          player.stop(); leftForCharacter = true;
          rememberSoundDetail(syllable && tone !== null ? toneMark(syllable.base, tone) : syllable?.base ?? 'Sound chart');
        }}
        previousLabel={position > 0 ? ordered[position - 1]?.base : undefined} nextLabel={position >= 0 ? ordered[position + 1]?.base : undefined}
        onBack={() => { player.stop(); const target = backSteps[0]; const now = historyPosition().index; if (target?.index !== undefined && now !== undefined && target.index < now) { window.history.go(target.index - now); return; } window.history.back(); }}
        // Jumping to an earlier step walks history straight to that entry, skipping the
        // same-card entries recorded after it, exactly like the details window's Back menu.
        onJump={target => { player.stop(); const now = historyPosition().index; if (target.index !== undefined && now !== undefined && target.index < now) { window.history.go(target.index - now); return; } window.history.back(); }}
        onPrevious={!detailsMode && position > 0 ? () => step(position - 1) : undefined} onNext={!detailsMode && position >= 0 && position < ordered.length - 1 ? () => step(position + 1) : undefined}
        // Close: stop the sound, forget the card's Back steps and deselect (URL replace);
        // once the window is gone, the syllable's grid card comes into view with focus.
        onClose={() => { player.stop(); const now = historyPosition().index; if (arrival !== null && now !== undefined && now > arrival) { soundTrail.clear(); const origin = soundOrigin.take(); window.history.go(arrival - now); if (origin) focusRecordCard(origin); return; } setArrival(null); closedBase.current = syllable?.base ?? null; soundTrail.clear(); onSelect(undefined); }}
        onClosed={() => { const base = closedBase.current; closedBase.current = null; if (base) { setRecent(base); requestAnimationFrame(() => revealTile(base, 'auto')); } }}>
        {panel}
      </PinyinSoundSheet>
  </div></div>;
}

/**
 * Hover hint for a tone tile. The tile already shows its contour, spelling and "Tone N"
 * caption, so the hint says what clicking does instead: play the recorded sound (with
 * the 1–4 key shortcut), or — when nothing was recorded — show the tone's characters.
 */
function toneTileHint(base: string, tone: Tone, playable: boolean): string {
  if (!playable) return 'No recording · click to see its characters';
  return `Click to listen to ${toneMark(base, tone)} (recorded sound)${tone <= 4 ? ` · or press ${tone}` : ''}`;
}

/** Selected-syllable player: Back, tone buttons, Play all, parts, sound-alikes and characters.
 * Playback uses Preferences; this short-sound card has no speed selector. Exported for tests. */
export function PinyinPlayerPanel({ data, player, syllable, tone, slow, onSlow, onTone, onPlayAll, onSelect, onLeave, inSheet = false }: {
  data: PinyinData; player: PinyinPlayer; syllable?: PinyinSyllable | undefined; tone: Tone | null; slow: import('@/lib/audio').PronunciationSpeed;
  onSlow: (slow: import('@/lib/audio').PronunciationSpeed) => void; onTone: (tone: Tone) => void; onPlayAll: () => void; onSelect: (base: string, label: string, current: Tone | null) => void; onLeave: () => void;
  /** Inside the small-screen window, whose bar already carries Back and Close. */
  inSheet?: boolean;
}) {
  const trail = useSyncExternalStore(soundTrail.subscribe, soundTrail.get, soundTrail.get);
  if (!syllable) return <aside className="pinyin-player is-empty" aria-label="Selected syllable"><p className="pinyin-player-empty">Pick a syllable to hear its tones.</p><p className="pinyin-player-tip">Then press 1–4 to replay a tone.</p></aside>;
  const recorded = syllable.tones.filter(t => hasRecording(data, syllable.base, t));
  // With no tone chosen, the title is the bare syllable, "You" totals every recorded
  // tone, and sound-alikes are any syllable with at least one of those tones recorded.
  // While Play all runs, the tone being heard is the selected one; when the
  // sequence ends the URL tone (or the first available default) is selected again.
  const sequenceTone = player.sequencing ? recorded.find(t => player.playing === soundId(syllable.base, t)) ?? null : null;
  // The chosen tone may be the unrecorded neutral tone: it is selectable to show its characters.
  const chosen = tone !== null && syllable.tones.includes(tone) ? tone : null;
  const current = sequenceTone ?? chosen;
  const title = current !== null ? toneMark(syllable.base, current) : syllable.base;
  const back = trail[trail.length - 1];
  const alikes = current !== null && hasRecording(data, syllable.base, current) ? soundAlikes(data, syllable.base, current) : [...new Set(recorded.flatMap(t => soundAlikes(data, syllable.base, t)))].sort();
  // Stop replaces Play all only for the sequence; single tones are too short to need it.
  const sequencePlaying = player.sequencing;
  // A neutral tone sounds through one word's own recording (吧 for ba): say which word is
  // heard and credit its speaker, so the clip never reads as a syllable-set recording.
  // Warn whenever this card offers an exact neutral recording, even before it is selected.
  // The recording is one example, not a fixed pitch to copy in every word.
  const availableNeutral = neutralRecording(data, syllable.base);
  const neutral = current === 5 ? availableNeutral : null;
  const neutralNote = neutral && <> · <span title={neutral.source}>recorded in <span lang="zh-CN">{neutral.word}</span></span></>;
  return <aside className={`pinyin-player${inSheet ? ' in-sheet' : ''}`} aria-label="Selected syllable">
    {/* Head, laid out like the other details windows: Back at the top left (the small-screen
        window's own bar carries it there instead). The row exists only while there is a Back. */}
    {!inSheet && back && <div className="pinyin-player-head">
      <Button variant="ghost" size="sm" className="pinyin-player-back" title={`Back to ${back.label}`} aria-label={`Back to ${back.label}`} onClick={() => { player.stop(); window.history.back(); }}><ArrowLeft/><span lang={back.lang ?? 'zh-Latn-pinyin'}>{back.label}</span></Button>
    </div>}
    {/* Title row: the big syllable with the heard/chosen tone's pill ("1st tone" … "Neutral
        tone") top-aligned at its right, in that tone's own colour (tone-N sets --tone-ink;
        the neutral tone has none, so it falls back to grey like its tone card). */}
    <SoundDetailHeading title={title} pill={current !== null ? <span className={`word-hsk-id sound-tone-pill tone-${current}`}>{TONE_NAMES[current]}</span> : undefined}
      description={current !== null ? <>{TONE_HINTS[current]}{!hasRecording(data, syllable.base, current) ? <> · <em>no recording</em></> : neutralNote}</> : 'Click a tone to hear it'}/>
    {/* The tone's description; an unrecorded tone adds an italic "no recording" here
        rather than on its tile, so every tile keeps a one-line caption and the same low height. */}
    {/* Five fixed slots (Tone 1–4, Neutral) so every tone keeps its column. A tone the
        syllable inventory doesn't list gets a quiet slashed, non-interactive slot — only the
        inventory decides this, never a guess — and number keys skip it (no recording). */}
    <div className="pinyin-tone-buttons" role="group" aria-label="Tones">{ALL_TONES.map(t => {
      if (!syllable.tones.includes(t)) return <span key={t} className={`pinyin-tone-button tone-${t} is-absent`} role="img"
        aria-label={`${TONE_NAMES[t]} · not used with ${syllable.base}`} title={`${TONE_NAMES[t]} · not used with ${syllable.base}`}>
        {/* Contour and spelling stay as invisible spacers so the slot is as tall as the others. */}
        <span className="pinyin-tone-spacer" aria-hidden="true"><ToneContour tone={t} /><span>{syllable.base}</span></span>
        <small aria-hidden="true">{t === 5 ? 'Neutral' : `Tone ${t}`}</small>
      </span>;
      const playable = hasRecording(data, syllable.base, t);
      // An unrecorded tone stays clickable (it shows its characters) but plays nothing; it gets its own grey look.
      return <button key={t} type="button" className={`pinyin-tone-button tone-${t}${playable ? '' : ' is-unrecorded'}${t === current ? ' is-current' : ''}${player.playing === soundId(syllable.base, t) ? ' is-playing' : ''}`} aria-pressed={t === current}
        aria-label={`${TONE_NAMES[t]}: ${toneMark(syllable.base, t)}${playable ? '' : ' · no recording'}`} title={toneTileHint(syllable.base, t, playable)} onClick={() => onTone(t)}>
        {/* Neutral tone shows its spelling (ma) like the other cards. Captions stay one line
            ("Tone N" / "Neutral"); a missing recording shows through the dashed border, the
            tooltip and the italic note under the big syllable. */}
        {/* Audio-off corner stamp marks a missing recording, not a mute toggle.
            The parent retains the no-recording hint and accessible name; this decorative
            pill never intercepts selection or changes the fixed tone-slot dimensions. */}
        {/* Recorded neutral pitch is contextual even when another tone is selected. */}
        {t === 5 && availableNeutral && <ClickHint content={neutralRecordingHint}><span className="pinyin-tone-neutral-warning" aria-label="Neutral tone in speech"><TriangleAlert size={18} aria-hidden="true"/></span></ClickHint>}
        {!playable && <span className="pinyin-tone-norec" aria-hidden="true"><VolumeX /></span>}
        <ToneContour tone={t} /><span className={playable ? 'tone-pair-syllable' : undefined} lang="zh-Latn-pinyin">{toneMark(syllable.base, t)}</span><small>{t === 5 ? 'Neutral' : `Tone ${t}`}</small>
      </button>;
    })}</div>
    <SoundPlaybackRow slow={slow} onSlow={onSlow} showSpeed={false}>
      {/* One button whose two labels share a grid cell: the hidden one still
          reserves its width, so switching Play all ⇄ Stop never resizes it. */}
      <Button variant="outline" size="sm" className="pinyin-playall" disabled={!sequencePlaying && recorded.length === 0} onClick={sequencePlaying ? player.stop : onPlayAll}>
        <span className={sequencePlaying ? 'is-hidden' : undefined} aria-hidden={sequencePlaying}><ListMusic />Play all</span>
        <span className={sequencePlaying ? undefined : 'is-hidden'} aria-hidden={!sequencePlaying}><Square />Stop</span>
      </Button>
    </SoundPlaybackRow>
    <dl className="pinyin-parts">
      <div><dt>Initial</dt><dd>{syllable.initial ?? '—'}</dd></div>
      <div><dt>Final</dt><dd>{syllable.final}</dd></div>
    </dl>
    {player.error && <p className="pinyin-audio-error" role="alert">{player.error}</p>}
    {syllable.note && <p className="pinyin-note">{syllable.note}</p>}
    {/* Each case is one pill with two regions: the spelling opens that sound (as before), and
        the speaker plays the same recording in place without leaving the card. The speaker
        appears only when a tone is chosen and that syllable really has that exact recording —
        with no tone chosen the pill shows the bare syllable, which matches no single clip, so
        nothing is guessed. Play-only: a running clip is never stopped by a second click. */}
    {alikes.length > 0 && <div className="pinyin-alikes"><h3 className="eyebrow"><Volume2 size={13} aria-hidden="true"/>SOUNDS ALIKE — COMPARE</h3><div>{alikes.map(base => {
      const tone = current !== null && hasRecording(data, base, current) ? current : null;
      const label = tone !== null ? toneMark(base, tone) : base;
      const id = tone !== null ? soundId(base, tone) : null;
      const playing = id !== null && player.playing === id;
      return <span key={base} className={`pinyin-alike${playing ? ' is-playing' : ''}`}>
        <button type="button" className="pinyin-alike-say" onClick={() => onSelect(base, title, current)} lang="zh-Latn-pinyin">{label}</button>
        {tone !== null && <button type="button" className="pinyin-alike-audio" aria-label={`Listen to ${label}`} title={`Listen to ${label} (recorded sound)`}
          onClick={() => { if (!playing) void player.play(sound(base, tone)); }}><Volume2 /></button>}
      </span>;
    })}</div></div>}
    <SyllableCharacters base={syllable.base} tone={chosen} backLabel={chosen !== null ? toneMark(syllable.base, chosen) : syllable.base} onLeave={onLeave} />
  </aside>;
}
