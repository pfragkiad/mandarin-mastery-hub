import { createContext, useContext, useEffect, useRef, useState, useTransition, type KeyboardEvent, type ReactNode, type SetStateAction } from 'react';
import { useWaitCursor } from './use-wait-cursor';
import { Search, X, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ApplyButton } from './apply-button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useSmallLibraryScreen } from './use-small-library-screen';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CloseButton } from '@/components/ui/close-button';
import { normalizeHanziWhitespace } from '@/lib/hanzi-whitespace';
import { containsHanzi } from '@/lib/site-search';
import { RecentSearches, useRecentSearches } from './recent-searches';

/** Dashed-outline filter toggle shared by "+ lower ranks", "+ fewer strokes", and "Hide radicals". */
export function FilterWideningToggle({ active, onToggle, label, title }: { active: boolean; onToggle: () => void; label: string; title: string }) {
  return <button type="button" className={`filter-upto-toggle${active ? ' active' : ''}`} aria-pressed={active} title={title} onClick={onToggle}>{label}</button>;
}

/** Where the labelled clear-all lives: in the shared action row beside Apply/Reset
 *  (grid libraries, Sound chart, Lessons) or in a section heading of its own (game filters). */
export type FilterClearPlacement = 'actions' | 'heading';

/** The form owns applied-filter state and the wait-cursor transition, so a clear-all button
 *  placed outside the action row can reach both without knowing which page it sits on. */
const FilterFormClearContext = createContext<{ active: boolean; pending: boolean; clear: () => void } | null>(null);

/** Labelled clear-all for a heading row (games show it on the "Filters" line). It renders
 *  nothing while no filter is applied, so the heading stays a plain label until there is
 *  something to undo, and it keeps the same accessible name as the action-row X. */
export function FilterFormClearButton() {
  const clear = useContext(FilterFormClearContext);
  if (!clear?.active) return null;
  return <Button type="button" size="sm" variant="ghost" className="filter-clear-heading" disabled={clear.pending}
    title="Clear every applied filter" onClick={clear.clear}><X/>Clear filters</Button>;
}

/** Search-only presentation supplied by the form, without rerendering result owners. */
export const SearchBoxActionsContext = createContext<{ history?: ReturnType<typeof useRecentSearches>; onSelect?: (term: string, mode?: 'all' | 'pinyin' | 'exact') => void; clear?: () => void; apply?: ReactNode } | null>(null);

/** Plain search field shares the whole-box history and clear controls, without reading modes. */
export function SearchInput({ value, onChange, ariaLabel, placeholder }: { value: string; onChange: (value: string) => void; ariaLabel: string; placeholder: string }) {
  const actions = useContext(SearchBoxActionsContext);
  const box = (trigger?: ReactNode) => <div className="search-field is-unified"><Search/><input type="search" aria-label={ariaLabel} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)}/><div className="search-modes">{actions?.clear && value && <Button type="button" variant="ghost" size="icon" aria-label="Clear search" onClick={actions.clear}><X/></Button>}{trigger}{actions?.apply}</div></div>;
  return actions?.history && actions.onSelect ? <RecentSearches terms={actions.history.terms} entries={actions.history.entries} onClear={actions.history.clear} onRemove={actions.history.remove} onSelect={actions.onSelect}>{box}</RecentSearches> : box();
}

/** Shared search input with embedded Pinyin | English switch and Exact toggle; Hanzi input overrides both. */
export function PinyinSearchInput({ value, onChange, py, onPyChange, ariaLabel, placeholder, autoFocus, onKeyDown }: { value: string; onChange: (value: string) => void; py: 'pinyin' | 'exact' | undefined; onPyChange: (next: 'pinyin' | 'exact' | undefined) => void; ariaLabel: string; placeholder: string; autoFocus?: boolean; onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void }) {
  const actions = useContext(SearchBoxActionsContext);
  const hanziInput = containsHanzi(value);
  const box = (historyTrigger?: ReactNode) => <div className={`search-field${actions ? ' is-unified' : ''}`}><Search/><input autoFocus={autoFocus} aria-label={ariaLabel} placeholder={placeholder} value={value} onChange={e => onChange(normalizeHanziWhitespace(e.target.value))} onPaste={e => {
    // Read the original clipboard before single-line inputs turn newlines into spaces.
    const pasted = e.clipboardData.getData('text/plain');
    const clean = normalizeHanziWhitespace(pasted);
    if (clean === pasted) return;
    e.preventDefault();
    const input = e.currentTarget;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    onChange(normalizeHanziWhitespace(value.slice(0, start) + clean + value.slice(end)));
    requestAnimationFrame(() => input.setSelectionRange(start + clean.length, start + clean.length));
  }} onKeyDown={onKeyDown}/>{/* One flex group holds the mode buttons, so their gap never depends on measured button widths. */}<div className="search-modes">{actions?.clear && value && <Button type="button" variant="ghost" size="icon" aria-label="Clear search" title="Clear search" onClick={actions.clear}><X/></Button>}{historyTrigger}<div className="search-language" role="group" aria-label="Search by"><Button type="button" variant="ghost" className={`search-toggle${!hanziInput && Boolean(py) ? ' on' : ''}`} aria-pressed={!hanziInput && Boolean(py)} disabled={hanziInput} title={hanziInput ? 'Hanzi search the characters directly' : 'Search pinyin readings only'} onClick={() => onPyChange(py ?? 'pinyin')}>Pinyin</Button><Button type="button" variant="ghost" className={`search-toggle${!hanziInput && !py ? ' on' : ''}`} aria-pressed={!hanziInput && !py} disabled={hanziInput} title={hanziInput ? 'Hanzi search the characters directly' : 'Search English meanings only'} onClick={() => onPyChange(undefined)}>EN</Button></div>{py && !hanziInput && <Button type="button" variant="ghost" className={`search-toggle${py === 'exact' ? ' on' : ''}`} aria-pressed={py === 'exact'} title="Match the exact pinyin reading only" onClick={() => onPyChange(py === 'exact' ? 'pinyin' : 'exact')}>Exact</Button>}{actions?.apply}</div></div>;
  return actions?.history && actions.onSelect ? <RecentSearches terms={actions.history.terms} entries={actions.history.entries} onClear={actions.history.clear} onRemove={actions.history.remove} onSelect={actions.onSelect}>{box}</RecentSearches> : box();
}

/** Draft edits never change the applied URL or result pool. History restores the form. */
export function useDraftFilters<T extends object>(applied: T) {
  const key = JSON.stringify(applied);
  // Filter values are serializable URL fields. Compare their values, not the
  // parent's object identity, so ordinary renders do not erase unsubmitted edits.
  const [draft, setDraft] = useState(applied);
  useEffect(() => { setDraft(JSON.parse(key) as T); }, [key]);
  const patch = (next: Partial<T>) => setDraft(previous => ({ ...previous, ...next }));
  return { draft, patch, setDraft };
}

export function FilterForm({ children, onApply, onReset, onClear, count, changed, active, autoApply = false, showCount = true, resetLabel, clearPlacement = 'actions', trailingActions }: { children: ReactNode; onApply: () => void; onReset: () => void; onClear: () => void; count: number; changed: boolean; active: boolean; autoApply?: boolean; showCount?: boolean; resetLabel?: string; clearPlacement?: FilterClearPlacement; /** A page's own control (e.g. the remembered "Secondary entries" switch) placed in the shared action row immediately before the labelled clear-all. */ trailingActions?: ReactNode }) {
  const [pending, startTransition] = useTransition();
  useWaitCursor(pending);
  const run = (action: () => void) => {
    if (pending) return;
    // Without animation frames (e.g. test DOMs) apply immediately.
    if (typeof requestAnimationFrame !== 'function') { startTransition(action); return; }
    startTransition(async () => {
      // Let the waiting cursor paint before the expensive result update begins.
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      startTransition(action);
    });
  };
  // Keep the action row permanently mounted whenever manual Apply/Reset can appear, including
  // game filters where clear-all lives in the heading, so the form height never shifts as
  // edits come and go.
  const showActions = !autoApply || changed || active || Boolean(resetLabel);
  return <form className="filter-bar shared-filter-form" data-filters-changed={changed && !autoApply ? '' : undefined} aria-label="Filters" aria-busy={pending} onSubmit={event => { event.preventDefault(); if (changed) run(onApply); }}>
    <FilterFormClearContext.Provider value={{ active, pending, clear: () => run(onClear) }}>{children}</FilterFormClearContext.Provider>
    {/* Auto-apply mode (games) never shows Apply: every edit submits itself; X still clears. */}
    {showActions && <div className="filter-submit">
      {changed && !autoApply && <ApplyButton type="submit" disabled={pending}/>}
      {/* Reset only abandons unapplied edits. Applied filters and the result pool stay
          untouched; the separate X remains the explicit clear-all action. */}
      {changed && !autoApply && resetLabel && <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={onReset}><RotateCcw/>{resetLabel}</Button>}
      {/* Clear-all is labelled everywhere (grid pages here, game "Filters" headings via
          FilterFormClearButton), because a bare X was read as "close the panel" and sat far
          from the filters it undoes. Shared .filter-clear-heading keeps one look. */}
      {/* A page's remembered display switch (the Glyphs grid's "Secondary entries") belongs to
          the filters it narrows, so it sits in this row just before the clear-all. */}
      {trailingActions}
      {active && clearPlacement !== 'heading' && <Button type="button" size="sm" variant="ghost" className="filter-clear-heading" disabled={pending} title="Clear every applied filter" onClick={() => run(onClear)}><X/>Clear filters</Button>}
    </div>}
    {showCount && <span className="catalog-results-count" aria-live="polite">{count.toLocaleString('en-US')} matches</span>}
  </form>;
}

/** Own typing state here so draft keystrokes cannot rerender library cards or reference panels.
 * With autoApply, every draft edit (the games' dropdowns) submits immediately through the
 * same wait-cursor transition; libraries keep the explicit Apply button. With live (small,
 * cheap result sets such as the Sound chart's syllables), every edit — keystrokes included —
 * applies synchronously with no wait cursor or frame delay, so the applied value catches
 * up before the next keystroke and the draft-sync effect never rolls typing back. */
export function DraftFilterForm<T extends object>({ applied, active, count, onApply, onClear, autoApply: autoApplyProp = false, live = false, embeddedSearch = false, showCount = true, resetLabel, clearPlacement = 'actions', children, filterFields, chips = [], searchKey, searchModeKey, grouped = false, historyScope, trailingActions, headingActions }: { applied: T; active: boolean; count: number; onApply: (draft: T) => void; onClear: () => T; autoApply?: boolean; live?: boolean; embeddedSearch?: boolean; showCount?: boolean; resetLabel?: string; /** 'heading' lets a section heading (the games' "Filters" line) carry the clear-all instead of the action row. */ clearPlacement?: FilterClearPlacement; children: (controls: ReturnType<typeof useDraftFilters<T>>) => ReactNode; filterFields?: (controls: ReturnType<typeof useDraftFilters<T>>) => ReactNode; chips?: { label: string; clear: Partial<T> }[]; /** Text field cleared by the phone search-box X (only the text; other filters and search modes stay). */ searchKey?: keyof T; /** Search-mode field (Pinyin/Exact) that alone never offers Apply while the search text is empty. */ searchModeKey?: keyof T; /** Grid pages: every width keeps the search on its own row and groups the filter fields behind one Filters button; the panel is a popover under that button on wide screens and a bottom sheet on small ones. */ grouped?: boolean; /** Independent cookie identity for this grid's submitted searches. */ historyScope?: string; /** Control placed in the shared action row immediately before the labelled clear-all, and before it in the phone Filters sheet. */ trailingActions?: ReactNode; /** Optional context-specific help beside the Filters heading in both shells. */ headingActions?: ReactNode }) {
  const controls = useDraftFilters(applied);
  // Keep unrelated pending edits across the applied URL update caused by either clear.
  const pendingClearDraft = useRef<{ appliedKey: string; draft: T } | null>(null);
  useEffect(() => {
    if (pendingClearDraft.current?.appliedKey !== JSON.stringify(applied)) return;
    controls.setDraft(pendingClearDraft.current.draft);
    pendingClearDraft.current = null;
  }, [JSON.stringify(applied)]);
  const history = useRecentSearches(historyScope);
  const applyDraft = (draft: T) => { if (searchKey) { const text = String(draft[searchKey] ?? ''); history.remember(text, !containsHanzi(text) && searchModeKey && (draft[searchModeKey] === 'pinyin' || draft[searchModeKey] === 'exact') ? draft[searchModeKey] as 'pinyin' | 'exact' : 'all'); } onApply(draft); };
  const recent = historyScope && searchKey ? <RecentSearches terms={history.terms} entries={history.entries} onClear={history.clear} onRemove={history.remove} onSelect={(term, mode) => controls.setDraft(previous => ({ ...previous, [searchKey]: term, ...(searchModeKey ? { [searchModeKey]: mode === 'all' ? undefined : mode } : {}) }))}/> : null;
  const formRef = useRef<HTMLFormElement>(null);
  const autoApply = autoApplyProp || live;
  const small = useSmallLibraryScreen();
  const [sheetOpen, setSheetOpen] = useState(false);
  // A search mode (Pinyin/Exact) only matters once there is text to search: with an empty
  // search box, toggling it alone filters nothing, so it must not offer Apply. The toggled
  // mode stays in the draft and is applied together with the next typed text or filter.
  const comparable = (values: T) => searchKey && searchModeKey && (!String(controls.draft[searchKey] ?? '') || containsHanzi(String(controls.draft[searchKey] ?? ''))) ? { ...values, [searchModeKey]: undefined } : values;
  const changed = JSON.stringify(comparable(controls.draft)) !== JSON.stringify(comparable(applied));
  // Search and filters share one draft, but only one contextual Apply is visible.
  // An open Filters panel owns submission; when closed, place it by what changed.
  const searchChanged = Boolean(searchKey && (controls.draft[searchKey] !== applied[searchKey] || (String(controls.draft[searchKey] ?? '') && !containsHanzi(String(controls.draft[searchKey] ?? '')) && searchModeKey && controls.draft[searchModeKey] !== applied[searchModeKey])));
  const [pending, startTransition] = useTransition();
  useWaitCursor(autoApply && pending);
  // Auto-submit an edit with the same painted-wait-cursor pattern as FilterForm's Apply.
  const submit = (draft: T) => {
    if (live) { applyDraft(draft); return; }
    if (typeof requestAnimationFrame !== 'function') { startTransition(() => applyDraft(draft)); return; }
    startTransition(async () => {
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      startTransition(() => applyDraft(draft));
    });
  };
  // In auto-apply mode patch/setDraft submit their merged values instead of only drafting.
  const patch = (next: Partial<T>) => {
    const merged = { ...controls.draft, ...next };
    controls.setDraft(merged);
    if (autoApply) submit(merged);
  };
  const setDraft = (next: SetStateAction<T>) => {
    controls.setDraft(next);
    // Updater functions (if any) resolve against the current draft before auto-submitting.
    if (autoApply) submit(typeof next === 'function' ? (next as (previous: T) => T)(controls.draft) : next);
  };
  // Clear applies immediately and returns the cleared values to the local draft;
  // Apply alone submits edited values to the owning page's URL/filter state.
  const renderControls = { ...controls, patch, setDraft };
  // Search-box X clears only text. Apply the currently applied popover choices,
  // never pending edits, while retaining those pending edits in the local draft.
  const draftSearch = searchKey ? String(controls.draft[searchKey] ?? '') : '';
  const appliedSearch = searchKey ? String(applied[searchKey] ?? '') : '';
  const clearSearch = () => {
    if (!searchKey) return;
    controls.setDraft(previous => ({ ...previous, [searchKey]: '' }));
    if (appliedSearch) {
      const next = { ...applied, [searchKey]: '' } as T;
      pendingClearDraft.current = { appliedKey: JSON.stringify(next), draft: { ...controls.draft, [searchKey]: '' } as T };
      submit(next);
    }
    // Keep the keyboard on the search box so the next query can be typed straight away.
    formRef.current?.querySelector<HTMLInputElement>('.search-field input')?.focus();
  };
  const clearPopover = () => {
    const next = onClear();
    const draft = { ...next, ...(searchKey ? { [searchKey]: controls.draft[searchKey] } : {}), ...(searchModeKey ? { [searchModeKey]: controls.draft[searchModeKey] } : {}) } as T;
    pendingClearDraft.current = { appliedKey: JSON.stringify(next), draft };
    controls.setDraft(draft);
  };
  // The same isolated drafts feed either desktop fields or a phone sheet.
  if ((small || grouped) && filterFields) {
    const filtersButton = <Button type="button" variant="outline" size="sm" {...(small ? { onClick: () => setSheetOpen(true) } : {})}><SlidersHorizontal/>Filters{chips.length > 0 && <span className="mobile-filter-count">{chips.length}</span>}</Button>;
    // Build filter dropdowns and facet lists only while the Filters panel is open.
    const fields = sheetOpen ? <div className="library-sheet-fields">{filterFields(renderControls)}</div> : null;
    /* Persistent actions explain the reserved space: Reset discards drafts first, otherwise
       clears applied filters. Search text remains independent through the existing clear. */
    const actions = <div className="library-sheet-actions">{trailingActions}{!grouped && active && <Button variant="ghost" disabled={pending} onClick={() => { clearPopover(); setSheetOpen(false); }}><X/>Clear filters</Button>}{!autoApply && <div className="library-sheet-submit-row"><Button variant="ghost" disabled={pending || (!changed && !active)} onClick={() => {
      if (changed) controls.setDraft(applied);
      else { const next = onClear(); controls.setDraft(next); }
    }}><RotateCcw/>{resetLabel ?? 'Reset'}</Button><ApplyButton disabled={pending || !changed} onClick={() => { submit(controls.draft); setSheetOpen(false); }}/></div>}</div>;
    return <div className={`mobile-library-filters${grouped ? ' is-grouped' : ''}`}>
      <form ref={formRef} className="filter-bar shared-filter-form" aria-label="Search filters" onSubmit={event => { event.preventDefault(); submit(controls.draft); }}><SearchBoxActionsContext.Provider value={{ ...(historyScope ? { history, onSelect: (term, mode) => setDraft(previous => ({ ...previous, ...(searchKey ? { [searchKey]: term } : {}), ...(searchModeKey ? { [searchModeKey]: mode === 'all' ? undefined : mode } : {}) })) } : {}), clear: clearSearch, apply: changed && searchChanged && !sheetOpen && !autoApply ? <ApplyButton type="submit" disabled={pending}/> : null }}>{children(renderControls)}</SearchBoxActionsContext.Provider>{!grouped && !sheetOpen && !embeddedSearch && (changed || draftSearch || appliedSearch) && <span className="mobile-search-actions">{changed && !autoApply && <ApplyButton type="submit" disabled={pending}/>}{(draftSearch || appliedSearch) && <Button type="button" variant="ghost" size="icon" className="close-x" disabled={pending} aria-label="Clear search" title="Clear search" onClick={clearSearch}><X/></Button>}</span>}</form>
      <div className="mobile-filter-actions">
        {/* One panel, two shells: anchored under the Filters button where there is room,
            a bottom sheet where there is not. Drafts live above both, so closing the panel
            keeps unapplied edits. */}
        {small ? filtersButton : <Popover open={sheetOpen} onOpenChange={setSheetOpen}><PopoverTrigger asChild>{filtersButton}</PopoverTrigger>
          <PopoverContent align="start" className="library-control-sheet library-control-popover" data-library-shortcuts="" aria-label="Filters">
            <div className="library-popover-head"><h2 className="flex items-center gap-2">Filters{headingActions}</h2><CloseButton aria-label="Close filters" onClick={() => setSheetOpen(false)}/></div>{fields}{actions}
          </PopoverContent></Popover>}
        {changed && !autoApply && !sheetOpen && resetLabel && <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => controls.setDraft(applied)}><RotateCcw/>{resetLabel}</Button>}
        {changed && !searchChanged && !sheetOpen && !autoApply && <ApplyButton disabled={pending} onClick={() => submit(controls.draft)}/>}
        {chips.map(chip => <Button key={chip.label} variant="ghost" size="sm" className="mobile-state-chip" aria-label={`Remove ${chip.label} filter`} onClick={() => { const next = { ...applied, ...chip.clear }; controls.setDraft(next); submit(next); }}>{chip.label}<X/></Button>)}
      </div>
      {small && <Sheet open={sheetOpen} onOpenChange={setSheetOpen}><SheetContent side="bottom" className="library-control-sheet" data-library-shortcuts="" aria-describedby={undefined}><SheetTitle className="flex items-center gap-2">Filters{headingActions}</SheetTitle>{fields}{actions}</SheetContent></Sheet>}
    </div>;
  }
  return <FilterForm count={count} showCount={showCount} {...(resetLabel ? { resetLabel } : {})} clearPlacement={clearPlacement} active={active} changed={changed} autoApply={autoApply} trailingActions={trailingActions} onApply={() => applyDraft(controls.draft)} onReset={() => controls.setDraft(applied)} onClear={() => controls.setDraft(onClear())}>{embeddedSearch ? <SearchBoxActionsContext.Provider value={{ ...(historyScope ? { history, onSelect: (term, mode) => setDraft(previous => ({ ...previous, ...(searchKey ? { [searchKey]: term } : {}), ...(searchModeKey ? { [searchModeKey]: mode === 'all' ? undefined : mode } : {}) })) } : {}), clear: clearSearch }}>{children(renderControls)}</SearchBoxActionsContext.Provider> : children(renderControls)}{!embeddedSearch && recent}{filterFields?.(renderControls)}</FilterForm>;
}
