import { createContext, lazy, Suspense, useContext, useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearch } from '@tanstack/react-router';
import { Check, ChevronDown } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { lessonGlyphHints } from '@/lib/lesson-hints';
import { savedGlyphEntry, type LibraryEntry, type LibraryKind } from '@/lib/character-library';
import type { Word } from '@/lib/mandarin';
import { MeaningText } from './meaning-text';
import { useSentenceWords } from './use-sentence-words';
import { useWorkspace } from './workspace';

/**
 * The detail card's kind label (WORD / CHARACTER / COMPONENT / RADICAL) and the "view as"
 * switch behind it. When the same single written form is also recorded in other sections, the
 * label becomes a small menu of this form's other entries.
 *
 * One card, several views: choosing an entry does NOT open another card. The open card (the
 * "host": the record named by the URL's `word` / `id`) stays mounted with its Practice,
 * Decomposition and Etymology tabs, drawn strokes included, and only what belongs to the chosen
 * entry is replaced: the heading, form selector, facts row, notes and the Usage tab. Those come
 * from the chosen entry's own card component rendered as a "guest" (GuestTop below, see the
 * `guest` prop of WordDetailContent and CharacterDetails), so they are that entry's real
 * content, never a copy.
 *
 * URL: the view is `as=<host key>~<chosen key>` on the current page, written with REPLACE, so
 * Back, Forward, Close, the list position and the grid filters are all untouched. The host key
 * inside the value makes a leftover `as` harmless: on any other record it matches nothing and is
 * ignored. Choosing the host's own kind removes `as`.
 *
 * Inputs of RecordKindSwitch: `glyph` (the card's written form; only a single character can
 * switch), `label` (the text this card already shows) and `current`, the record whose card is
 * rendering the label: a Vocabulary word ID or a Glyphs record ID with its library kind.
 * Options come only from recorded entries — exact Vocabulary headwords equal to the glyph
 * (every one of them, 会 has several) and the exact Glyphs records and sourced radical-family
 * forms the quick card lists (lessonGlyphHints) — so nothing is offered that does not exist,
 * and a form with a single entry keeps the plain label.
 */
type Current = { word: string } | { id: string; kind: LibraryKind };
type Option = { key: string; label: string; note: string; reading: string; current: boolean; to: '/vocabulary' | '/characters'; search: Record<string, unknown> };

const KIND_LABEL: Record<string, string> = { Characters: 'Character', Components: 'Component', Radicals: 'Radical', word: 'Word', idiom: 'Idiom', phrase: 'Phrase' };
const AS_SEPARATOR = '~';

/** Resolve the entry selected by View as only for the host that chose it. Other cards must
 * ignore a leftover value, exactly as useGuestView does. */
export function selectedViewKey(viewAs: unknown, hostKey: string | null): string | null {
  if (!hostKey || typeof viewAs !== 'string') return null;
  const prefix = `${hostKey}${AS_SEPARATOR}`;
  return viewAs.startsWith(prefix) && viewAs.length > prefix.length ? viewAs.slice(prefix.length) : null;
}

/** Keep the recorded description intact: only the menu's two-line clamp may omit text. */
export function kindOptionMeaning(meaning: string): string {
  return meaning.trim();
}

/** What the host card hands its guest: which of the host's tabs exist, the Recall progress the
 *  heading must respect, the host's card key, and where to report an empty Usage tab. */
export type GuestFaces = { cardKey: string; decomposition: boolean; etymology: boolean; recallRevealed: string; onUsageEmpty: (empty: boolean) => void };
/** The entry chosen in the kind menu, resolved to its exact record. */
export type GuestView = { hostKey: string } & ({ kind: 'word'; word: Word } | { kind: 'glyph'; entry: LibraryEntry; library: LibraryKind; variant: string | undefined });

/** Key of the host record, for kind labels rendered inside a guest. */
const KindHostContext = createContext<string | null>(null);

/** Every recorded entry of one exact single-character form, marking `current`. */
function useKindOptions(glyph: string, current: Current): Option[] {
  const { preferences, catalogVersion } = useWorkspace();
  const { wordsMatching } = useSentenceWords();
  const pathname = useLocation({ select: location => location.pathname });
  const switchable = Array.from(glyph).length === 1 && (pathname === '/vocabulary' || pathname === '/characters');
  // catalogVersion: the catalogue loads lazily; recompute once it arrives.
  return useMemo<Option[]>(() => {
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
}

/** Host side: the entry this card is currently viewed as, or null for its own view. Fails
 *  closed to null when `as` names another host, an unknown entry or a record that is not loaded. */
export function useGuestView(glyph: string, current: Current, enabled = true): GuestView | null {
  const options = useKindOptions(glyph, current);
  const { items } = useWorkspace();
  const viewAs: unknown = useSearch({ strict: false, select: search => (search as Record<string, unknown>)['as'] });
  return useMemo(() => {
    if (!enabled || typeof viewAs !== 'string') return null;
    const hostKey = options.find(option => option.current)?.key ?? null;
    if (!hostKey) return null;
    const selectedKey = selectedViewKey(viewAs, hostKey);
    if (!selectedKey) return null;
    const option = options.find(item => item.key === selectedKey && !item.current);
    if (!option) return null;
    if (option.to === '/vocabulary') {
      const word = items.find(item => item.id === option.search['word']);
      return word ? { hostKey, kind: 'word', word } : null;
    }
    const entry = savedGlyphEntry(String(option.search['id']));
    const library = option.search['tab'] as LibraryKind;
    const variant = typeof option.search['variant'] === 'string' ? option.search['variant'] : undefined;
    return entry ? { hostKey, kind: 'glyph', entry, library, variant } : null;
  }, [enabled, viewAs, options, items]);
}

// The two cards import this file, so each other's card is loaded on demand (no import cycle).
const GuestWord = lazy(() => import('./word-card').then(module => ({ default: module.WordDetailContent })));
const GuestGlyph = lazy(() => import('./characters-page').then(module => ({ default: module.CharacterDetails })));

/** The chosen entry's heading, facts row, notes, tab row and Usage tab, rendered by its own card
 *  in guest mode in place of the host's. The host keeps rendering its other tabs after it. */
export function GuestTop({ view, faces, fallback }: { view: GuestView; faces: GuestFaces; fallback: ReactNode }) {
  return <KindHostContext.Provider value={view.hostKey}>
    <Suspense fallback={fallback}>
      {view.kind === 'word'
        ? <GuestWord key={view.word.id} word={view.word} guest={faces}/>
        : <GuestGlyph key={`${view.entry.id}:${view.variant ?? ''}`} entry={view.entry} kind={view.library} variant={view.variant} guest={faces}/>}
    </Suspense>
  </KindHostContext.Provider>;
}

export function RecordKindSwitch({ glyph, label, current, hideWhenAlone = false }: { glyph: string; label: string; current: Current; /** Render nothing rather than a plain label when there is nothing to switch to. */ hideWhenAlone?: boolean }) {
  const navigate = useNavigate();
  const options = useKindOptions(glyph, current);
  const guestOf = useContext(KindHostContext);

  if (options.filter(option => !option.current).length === 0) return hideWhenAlone ? null : <span className="practice-kind">{label}</span>;

  // The host is the record in the URL: this card itself, unless it is rendered as a guest.
  const hostKey = guestOf ?? options.find(option => option.current)?.key;
  const open = (option: Option) => {
    if (!hostKey) return;
    void navigate({
      to: '.', replace: true, resetScroll: false,
      search: ((previous: Record<string, unknown>) => {
        const { as: _previousView, ...rest } = previous;
        return option.key === hostKey ? rest : { ...rest, as: `${hostKey}${AS_SEPARATOR}${option.key}` };
      }) as never,
    });
  };
  const repeated = new Set(options.map(option => option.label).filter((name, index, all) => all.indexOf(name) !== index));

  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className="practice-kind record-kind-switch" title="Show this form's other entries" aria-label={`View as: ${label}`}><span className="record-kind-purpose">View as:</span>{label}<ChevronDown aria-hidden="true"/></button>
    </DropdownMenuTrigger>
    {/* The wide list with readings and meanings (several entries of one kind) hangs from the
        button's right edge so it stays inside the card; the short kind-only list stays left-aligned. */}
    <DropdownMenuContent align={repeated.size ? 'end' : 'start'} className={`record-kind-menu${repeated.size ? ' record-kind-menu-with-notes' : ''}`}>
      {options.map(option => <DropdownMenuItem key={option.key} disabled={option.current} data-current={option.current || undefined} className="record-kind-option" onSelect={() => open(option)}>
        <span className="record-kind-option-label">{option.label}</span>
        {/* Kind names only (owner). Reading and meaning appear solely to tell apart entries
            that share a kind name, such as a form recorded as several words (会). */}
        {repeated.has(option.label) && <span className="record-kind-option-note">{option.reading && <span className="pinyin">{option.reading}</span>}<span className="record-kind-option-meaning"><MeaningText text={kindOptionMeaning(option.note)}/></span></span>}
        {/* Same place and size as the shared Select's indicator: after the name, at the right edge. */}
        <span className="record-kind-option-check" aria-hidden="true">{option.current && <Check/>}</span>
      </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>;
}

/** Radical cards already name themselves through "Radical #N": the kind menu appears beside
 *  it only when the same form has other entries. */
export function RadicalKindSwitch({ glyph, id }: { glyph: string; id: string }) {
  return <RecordKindSwitch glyph={glyph} label="Radical" current={{ id, kind: 'Radicals' }} hideWhenAlone/>;
}
