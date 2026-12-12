import { useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { Check, ChevronDown } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { lessonGlyphHints } from '@/lib/lesson-hints';
import { historyPosition } from '@/lib/detail-trail';
import type { LibraryKind } from '@/lib/character-library';
import { MeaningText } from './meaning-text';
import { useSentenceWords } from './use-sentence-words';
import { useWorkspace } from './workspace';

/**
 * The detail card's kind label (WORD / CHARACTER / COMPONENT / RADICAL). When the same single
 * written form is also recorded in other sections, the label becomes a small menu that shows
 * this card's other entries for that exact form and switches the open card to one of them.
 *
 * Inputs: `glyph` (the card's written form; only a single character can switch), `label`
 * (the text this card already shows), and `current`, the open record: a Vocabulary word ID
 * or a Glyphs record ID with its library kind.
 * Options come only from recorded entries — exact Vocabulary headwords equal to the glyph
 * (every one of them, 会 has several) and the exact Glyphs records and sourced radical-family
 * forms the quick card lists (lessonGlyphHints) — so nothing is offered that does not exist,
 * and a form with a single entry keeps the plain label.
 *
 * History: switching REPLACES the current history entry and keeps the open tab (Usage,
 * Practice with its Trace/Recall mode, Decomposition, Etymology), so Back, Forward and Close
 * still lead where they led before the switch. It is a button, not a link, so the detail
 * window records no Back step for it. Each section keeps its own grid filters: the search
 * left behind is remembered per history entry (`left`) and restored when the reader switches
 * back, so Close returns to the same filtered grid.
 *
 * Waiting: a switch rebuilds the card (and, between Vocabulary and Glyphs, the page behind
 * it), which takes a moment. `kindSwitchPending` is raised on selection and lowered once the
 * destination card's own switch has mounted and painted; DetailLoading shows the shared
 * detail-card placeholder for as long as it is up, so a half-built card is never visible.
 */
type Current = { word: string } | { id: string; kind: LibraryKind };
type Option = { key: string; label: string; note: string; reading: string; current: boolean; to: '/vocabulary' | '/characters'; search: Record<string, unknown> };

const KIND_LABEL: Record<string, string> = { Characters: 'Character', Components: 'Component', Radicals: 'Radical', word: 'Word', idiom: 'Idiom', phrase: 'Phrase' };
/** Pending-switch flag shared with DetailLoading (record variant). `owner` names the card that
 *  started the switch, so only a different card arriving (or the safety timeout) ends it. */
let pending: string | null = null;
let pendingTimer: ReturnType<typeof setTimeout> | undefined;
const pendingListeners = new Set<() => void>();
const setPending = (owner: string | null) => {
  pending = owner; clearTimeout(pendingTimer);
  // Never leave the card covered if the destination cannot be shown.
  if (owner !== null) pendingTimer = setTimeout(() => setPending(null), 6000);
  pendingListeners.forEach(listener => listener());
};
export const kindSwitchPending = {
  subscribe: (listener: () => void) => { pendingListeners.add(listener); return () => { pendingListeners.delete(listener); }; },
  snapshot: () => pending !== null,
};
const painted = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

/** Search of the section left by a switch, by history index and path. */
const left = new Map<string, Record<string, unknown>>();
/** Keys naming the open card itself; everything else is that section's grid state. */
const CARD_KEYS = ['word', 'id', 'character', 'variant', 'show', 'focus', 'examples', 'tab'];

export function RecordKindSwitch({ glyph, label, current, hideWhenAlone = false }: { glyph: string; label: string; current: Current; /** Render nothing rather than a plain label when there is nothing to switch to. */ hideWhenAlone?: boolean }) {
  const { preferences, catalogVersion } = useWorkspace();
  const { wordsMatching } = useSentenceWords();
  const navigate = useNavigate();
  const pathname = useLocation({ select: location => location.pathname });
  const single = Array.from(glyph).length === 1;
  const currentKey = 'word' in current ? `word:${current.word}` : `${current.kind}:${current.id}`;
  // The destination card has arrived: uncover it after it has painted.
  useEffect(() => {
    if (pending === null || pending === currentKey) return;
    let active = true;
    void painted().then(() => { if (active && pending !== currentKey) setPending(null); });
    return () => { active = false; };
  }, [currentKey]);
  const switchable = single && (pathname === '/vocabulary' || pathname === '/characters');
  // catalogVersion: the catalogue loads lazily; recompute once it arrives.
  const options = useMemo<Option[]>(() => {
    if (!switchable) return [];
    const words = wordsMatching(glyph).map((word): Option => ({
      key: `word:${word.search.word}`, label: KIND_LABEL[word.search.tab] ?? 'Word', reading: word.pinyin, note: word.meaning,
      current: 'word' in current && current.word === word.search.word, to: '/vocabulary', search: word.search,
    }));
    const glyphs = lessonGlyphHints(glyph, preferences.includeTraditional).map((hint): Option => ({
      key: `${hint.kind}:${hint.id}`, label: KIND_LABEL[hint.kind] ?? hint.kind, reading: hint.componentName ?? hint.pinyin, note: hint.meaning,
      current: 'id' in current && current.kind === hint.kind && (current.id === hint.id || current.id === hint.search.id), to: '/characters', search: hint.search,
    }));
    return [...words, ...glyphs];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [switchable, glyph, wordsMatching, preferences.includeTraditional, catalogVersion, 'word' in current ? current.word : `${current.kind}:${current.id}`]);

  if (options.filter(option => !option.current).length === 0) return hideWhenAlone ? null : <span className="practice-kind">{label}</span>;

  const open = (option: Option) => {
    const index = historyPosition().index ?? 0;
    setPending(currentKey);
    // Let the placeholder paint before the (blocking) card rebuild starts.
    void painted().then(() => navigate({
      to: option.to, replace: true, resetScroll: false,
      search: ((previous: Record<string, unknown>) => {
        const { card, mode } = previous;
        const face = { ...(card !== undefined ? { card } : {}), ...(mode !== undefined ? { mode } : {}) };
        const grid = Object.fromEntries(Object.entries(previous).filter(([key]) => !CARD_KEYS.includes(key) && key !== 'card' && key !== 'mode'));
        if (option.to === pathname) return { ...grid, ...option.search, ...face };
        // Another section: keep this one's grid state for the way back, restore the other's.
        left.set(`${index}:${pathname}`, grid);
        return { ...(left.get(`${index}:${option.to}`) ?? {}), ...option.search, ...face };
      }) as never,
    }));
  };

  const repeated = new Set(options.map(option => option.label).filter((name, index, all) => all.indexOf(name) !== index));

  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className="practice-kind record-kind-switch" title="Show this form's other entries" aria-label={`${label}: show this form's other entries`}>{label}<ChevronDown aria-hidden="true"/></button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="record-kind-menu">
      {options.map(option => <DropdownMenuItem key={option.key} disabled={option.current} className="record-kind-option" onSelect={() => open(option)}>
        <span className="record-kind-option-check" aria-hidden="true">{option.current && <Check/>}</span>
        <span className="record-kind-option-label">{option.label}</span>
        {/* Kind names only (owner). Reading and meaning appear solely to tell apart entries
            that share a kind name, such as a form recorded as several words (会). */}
        {repeated.has(option.label) && <span className="record-kind-option-note">{option.reading && <span className="pinyin">{option.reading}</span>}<span className="record-kind-option-meaning"><MeaningText text={option.note}/></span></span>}
      </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>;
}

/** Radical cards already name themselves through "Radical #N": the kind menu appears beside
 *  it only when the same form has other entries. */
export function RadicalKindSwitch({ glyph, id }: { glyph: string; id: string }) {
  return <RecordKindSwitch glyph={glyph} label="Radical" current={{ id, kind: 'Radicals' }} hideWhenAlone/>;
}
