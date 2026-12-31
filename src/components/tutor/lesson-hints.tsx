import type { MatchedMeaning } from '@/lib/reviewed-translation-senses';
import { HintPill } from './click-hint';
import { CopyHanzi } from './copy-hanzi';
import { TileStampHint } from './tile-stamp-hint';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { stableContext } from '@/lib/stable-context';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { CloseButton } from '@/components/ui/close-button';
import { DetailSheetResizeHandle, floatingFormScrollKeys, floatingFormWheel, useDetailSheetResize, usePopoverLeftPin } from './detail-sheet';
import { readingsDragDelta } from './readings-popup';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { detailTrail, historyEntry, rememberSoundDetail } from '@/lib/detail-trail';
import { hintReadingKey, groupHintReadings, groupHintTranslations, hintReadingMatchesHero, lessonGlyphHint, lessonGlyphHintById, lessonGlyphHints, type LessonGlyphHint } from '@/lib/lesson-hints';
import { vocabularyKind, type Word } from '@/lib/mandarin';
import { wordInk } from '@/lib/card-ink';
import { useSentenceWords } from './use-sentence-words';
import { useWorkspace } from './workspace';
import { CharacterMeaningsBadge, GlyphReadingSpeaker, MultiReadingSpeakers, WordMeaningsBadge, hasReadingOptions } from './reading-speakers';
import { exactReadingLead, wordEntryLead } from '@/lib/vocabulary-meaning';
import { ExamplePronunciation } from './example-pronunciation';
import { AudioControlGroup } from './audio-control-group';
import { SoundChartLink } from './sound-chart-link';
import { TonePairLink } from './tone-pair-link';
import { MeaningText, withoutRepeatedMeaningReading } from './meaning-text';
import { PairedReadings } from './paired-readings';
import { pairedReadingRows } from '@/lib/meaning-pointers';
import { catalog, characterAudioRequest, primaryReadings } from '@/lib/catalog-store';
import { glyphDecomposition, libraryEntries } from '@/lib/character-library';
import { radicalFamily } from '@/lib/radical-strokes';
import { decompositionHasContent } from '@/lib/character-enrichment';
import { hasKnownDecomposition } from '@/lib/ids-tree';
import { useCharacterEnrichment } from './character-enrichment';
import { etymologyHasContent, useEtymologyView } from './etymology-section';
import { UsageLabel } from './usage-label';
import { kindRankSource, parseRankSource, usageOrder } from '@/lib/usage-frequency';
import { DetailExampleReference } from './detail-example-reference';
import { HintRecordActions } from './record-card-footer';
import { externalExampleSources } from '@/lib/external-examples';
import { openDetailsHint } from '@/lib/tile-hints';
import { selectedViewKey } from './record-kind-switch';

/**
 * Lesson character hints: every hanzi on a lesson page draws a thin ring on hover and,
 * when clicked/tapped, opens a small popup card about that one character (reading +
 * speaker, meaning, rank/strokes, Traditional/Radical pills, a link to the full Glyphs
 * card, and — when the clicked character sits inside a recorded word — that exact word).
 *
 * - LessonHintsProvider (lesson-page.tsx) owns the one shared popup and the on/off state
 *   (the universal `gridHints` preference, toggled live from the lesson's side column).
 *   A single Popover is anchored to whichever character was clicked (virtual anchor), so
 *   hundreds of characters never each mount their own popup. The open character is marked
 *   with data-hint-active directly on its element, so opening/closing never re-renders text.
 * - LessonHintsGate narrows hints for a subtree (practice questions enable them only after
 *   the question is answered or its answer shown, so a hint never gives the answer away).
 * - HintGlyphs renders recorded text with each Han character as a hint target; off (or
 *   gated) it renders plain text — no ring, no popup, no link. Outside a provider callers
 *   keep their own rendering (useLessonHints() returns null).
 *
 * Word context: an exact, unique Vocabulary headword for the whole recorded field/run first;
 * otherwise (owner-requested) the run is split words-first by segmentLessonExpression
 * (greedy longest unique headword, lesson-segments.ts) and each character gets the 2+-character
 * word it falls in, or no word. Presentation only — the recorded text is never changed.
 * The popup is transient UI (not a library selection), so it is not stored in the URL;
 * closing it (Esc, ×, outside click) returns focus to the character without scrolling.
 */

export type HintWord = { hanzi: string; pinyin: string; meaning: string; search: { tab: 'word' | 'idiom' | 'phrase'; word: string }; audio: Word['audio']; hsk?: { label: string; title: string } | null };
type HintCardRenderer = (onClose: () => void) => ReactNode;
/** `radicals`: Kangxi numbers the caller already resolved for this exact occurrence (a breakdown
 *  part narrowed by its owner's declared radical); they replace the standalone glyph's pill. */
type OpenState = { el: HTMLElement; glyph: string; word: HintWord | null; renderCard?: HintCardRenderer; radicals?: number[]; currentReading?: string; currentMeaning?: MatchedMeaning };
type HintsContext = { enabled: boolean; backLabel: string; open: (el: HTMLElement, glyph: string, word: HintWord | null, renderCard?: HintCardRenderer, radicals?: number[], currentReading?: string, currentMeaning?: MatchedMeaning) => void; wordFor: (hanzi: string) => HintWord | null; wordsFor: (text: string, wholeFirst?: boolean, exclude?: string, allowed?: (start: number, end: number) => boolean) => (HintWord | null)[]; wordsMatching: (hanzi: string) => HintWord[]; refFor: (glyph: string) => string | null };

const Ctx = stableContext<HintsContext | null>('lessonHints', null);
export const useLessonHints = () => useContext(Ctx);

const HAN_CHAR = /^\p{Script=Han}$/u;
// Only one quick-card popup may be open across the whole page, even when
// nested/sibling LessonHintsProviders (detail heading + In a word) coexist.
let activeHintClose: (() => void) | null = null;

/** Clamp the positioner's layout box, never its initial offscreen placeholder or
 * the content's entrance animation/drag translate. Recompute rather than accumulate. */
export function hintViewportCorrection(top: number, height: number, viewportHeight: number, transform: string): number {
  if (height === 0 || transform.includes('%')) return 0;
  const margin = 24;
  return Math.max(margin, Math.min(top, viewportHeight - margin - height)) - top;
}

/** Each opening starts compact. Shared display-only resizing keeps the exact
 * hint body mounted and lets Radix reposition it within the available screen. */
function ResizableHintContent({ children, anchor, ...props }: ComponentPropsWithoutRef<typeof PopoverContent> & { anchor: HTMLElement }) {
  // Like the readings popup, this form grows from its anchored edge, never at 2x speed,
  // and its left edge stays put when it is made narrower again.
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [sheetNode, setSheetNode] = useState<HTMLDivElement | null>(null);
  const leftPin = usePopoverLeftPin(sheetRef, () => anchor);
  const resize = useDetailSheetResize('tutor-hint-width', undefined, true, { anchored: true, keepLeftEdge: true, onBegin: leftPin.begin });
  // Radix composes this with state-backed refs. A new callback on every render
  // detaches/reattaches the same node and can repeatedly schedule null/node updates.
  const resizeSheet = resize.sheet;
  const attachSheet = useCallback((node: HTMLDivElement | null) => {
    sheetRef.current = node;
    resizeSheet.current = node;
    setSheetNode(node);
  }, [resizeSheet]);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [clampY, setClampY] = useState(0);
  const moving = useRef<{ x: number; y: number; left: number; top: number; width: number; height: number; offsetX: number; offsetY: number } | null>(null);
  // Prefer placing the hint beside the anchor when 400px fits horizontally so it gets the
  // full viewport height without covering the character or tone pair.
  const placement = useMemo(() => {
    if (typeof window === 'undefined') return { side: 'bottom' as const, align: 'start' as const };
    const rect = anchor.getBoundingClientRect();
    if (window.innerWidth - rect.right - 32 >= 400) return { side: 'right' as const, align: 'center' as const };
    if (rect.left - 32 >= 400) return { side: 'left' as const, align: 'center' as const };
    return { side: 'bottom' as const, align: 'start' as const };
  }, [anchor]);
  // Another character reuses this mounted form: it is positioned afresh at its own anchor.
  useEffect(() => { leftPin.release(); setPosition({ x: 0, y: 0 }); setClampY(0); }, [anchor]);
  // When a tall top/bottom hint uses the full viewport height, keep its outer box inside the
  // 24px vertical margins instead of letting Radix clip it above or below the anchor.
  useLayoutEffect(() => {
    if (!sheetNode) return;
    const adjust = () => {
      if (moving.current) return;
      const wrapper = sheetNode.parentElement;
      if (!wrapper) return;
      // Radix first parks its wrapper at translate(0, -200%). Measuring the animated
      // content there used to leave a huge correction after the real placement arrived.
      setClampY(hintViewportCorrection(wrapper.getBoundingClientRect().top, sheetNode.offsetHeight, window.innerHeight, wrapper.style.transform));
    };
    const frame = requestAnimationFrame(adjust);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(adjust);
    ro?.observe(sheetNode);
    const wrapper = sheetNode.parentElement;
    const mo = wrapper && typeof MutationObserver !== 'undefined' ? new MutationObserver(adjust) : null;
    if (wrapper && mo) mo.observe(wrapper, { attributes: true, attributeFilter: ['style'] });
    window.addEventListener('resize', adjust);
    return () => { cancelAnimationFrame(frame); ro?.disconnect(); mo?.disconnect(); window.removeEventListener('resize', adjust); };
  }, [sheetNode, anchor]);
  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !sheetRef.current) return;
    const target = event.target as HTMLElement;
    // Source-only graphical and contextual radical hints have a head without the
    // standard header wrapper; they must be movable through that same shell too.
    if (!target.closest('.lesson-hint-header, .lesson-hint-head') || target.closest('button, a, input, [role="button"]')) return;
    event.preventDefault();
    const rect = sheetRef.current.getBoundingClientRect();
    moving.current = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, width: rect.width, height: rect.height, offsetX: position.x, offsetY: position.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = moving.current;
    if (!drag) return;
    setPosition({
      x: drag.offsetX + readingsDragDelta(event.clientX - drag.x, drag.left, drag.width + 18, window.innerWidth),
      y: drag.offsetY + readingsDragDelta(event.clientY - drag.y, drag.top, drag.height, window.innerHeight),
    });
  };
  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!moving.current) return;
    moving.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return <PopoverContent {...props} side={placement.side} align={placement.align} {...leftPin.props} onKeyDown={floatingFormScrollKeys('.lesson-hint-scroll')} onWheel={floatingFormWheel('.lesson-hint-scroll')} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => { moving.current = null; }} ref={attachSheet} style={{ ...resize.style, translate: `${position.x}px ${position.y + clampY}px` }}>
    {children}
    <DetailSheetResizeHandle resize={resize} label="Resize hint form"/>
  </PopoverContent>;
}

export function LessonHintsProvider({ enabled, backLabel = 'Lesson', characterRefs, children }: { enabled: boolean; backLabel?: string; characterRefs?: Record<string, string> | undefined; children: ReactNode }) {
  const { items } = useWorkspace();
  const [state, setState] = useState<OpenState | null>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  // Shared words-first rule (use-sentence-words.ts), identical to detail-card sentences.
  const { wordFor, wordsFor, wordsMatching } = useSentenceWords();
  const close = useCallback(() => {
    if (activeHintClose === close) activeHintClose = null;
    setState(null);
  }, []);
  const open = useCallback((el: HTMLElement, glyph: string, word: HintWord | null, renderCard?: HintCardRenderer, radicals?: number[], currentReading?: string, currentMeaning?: MatchedMeaning) => {
    if (activeHintClose && activeHintClose !== close) activeHintClose();
    activeHintClose = close;
    setState(current => current?.el === el ? null : { el, glyph, word, ...(renderCard ? { renderCard } : {}), ...(radicals?.length ? { radicals } : {}), ...(currentReading ? { currentReading } : {}), ...(currentMeaning ? { currentMeaning } : {}) });
  }, [close]);
  useEffect(() => () => { if (activeHintClose === close) activeHintClose = null; }, [close]);
  // Mark the open character (ring stays while its card is open).
  useEffect(() => {
    if (!state) return;
    anchorRef.current = state.el;
    state.el.setAttribute('data-hint-active', '');
    return () => state.el.removeAttribute('data-hint-active');
  }, [state]);
  // Turning hints off closes any open card.
  useEffect(() => { if (!enabled) setState(null); }, [enabled]);
  // The lesson's recorded catalog_character_refs: an exact record ID per character, or null.
  const refFor = useCallback((glyph: string) => characterRefs?.[glyph] ?? null, [characterRefs]);
  const value = useMemo(() => ({ enabled, backLabel, open, wordFor, wordsFor, wordsMatching, refFor }), [enabled, backLabel, open, wordFor, wordsFor, wordsMatching, refFor]);
  return <Ctx.Provider value={value}>
    {children}
    <Popover open={Boolean(state)} onOpenChange={next => { if (!next) close(); }}>
      {state && <PopoverAnchor virtualRef={{ current: state.el }}/>}
      {state && <ResizableHintContent anchor={state.el} side="bottom" align="start" sideOffset={8} collisionPadding={24} sticky="always" className="lesson-hint-card"
        aria-label={`Quick card for ${state.glyph}`}
        // Clicking another character switches the card instead of closing then reopening it.
        onInteractOutside={e => { if ((e.target as Element | null)?.closest?.('[data-lesson-hint]')) e.preventDefault(); }}
        onOpenAutoFocus={e => { e.preventDefault(); (e.currentTarget as HTMLElement | null)?.focus({ preventScroll: true }); }}
        onCloseAutoFocus={e => { e.preventDefault(); anchorRef.current?.focus({ preventScroll: true }); }}>
        {/* Source-only identities supply their own body, sharing the same popup,
            dismissal and focus without entering lexical-character lookup. */}
        {state.renderCard ? state.renderCard(close) : <HintCard key={`${state.glyph}-${state.word?.hanzi ?? ''}`} glyph={state.glyph} word={state.word ?? wordFor(state.glyph)} radicals={state.radicals} currentReading={state.currentReading} currentMeaning={state.currentMeaning} onClose={close}/>}
      </ResizableHintContent>}
    </Popover>
  </Ctx.Provider>;
}

/** Narrows hints inside a subtree (never re-enables what the provider turned off). */
export function LessonHintsGate({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const parent = useLessonHints();
  const value = useMemo(() => parent ? { ...parent, enabled: parent.enabled && enabled } : null, [parent, enabled]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** One hint target. Extra props (sentence pair-hover handlers, classes) merge in. */
export function HintChar({ glyph, word, renderCard, radicals, radicalTitle, currentReading, currentMeaning, focusable = true, className = '', children, ...rest }: { glyph: string; word?: HintWord | null; renderCard?: HintCardRenderer; radicals?: number[] | undefined; radicalTitle?: string | undefined; currentReading?: string | undefined; currentMeaning?: MatchedMeaning | undefined; focusable?: boolean } & HTMLAttributes<HTMLSpanElement>) {
  const hints = useLessonHints();
  const activate = (el: HTMLElement) => hints?.open(el, glyph, word ?? null, renderCard, radicals, currentReading, currentMeaning);
  // Boxed decomposition/etymology/source tiles use the same one-em inner target as
  // small reference cards. Keep their exact custom hint body and measured ink intact,
  // with the contextual corner stamp outside the target so it cannot open that hint.
  const boxed = className.split(' ').includes('decomposition-glyph') && !className.split(' ').includes('reference-glyph-target');
  const target = <span {...rest} role="button" tabIndex={focusable ? 0 : -1} data-lesson-hint="" className={`lesson-hint-char ${boxed ? 'reference-glyph-target' : className}`.trim()} aria-label={`${glyph}: quick card`}
    onClick={(e: MouseEvent<HTMLSpanElement>) => { e.preventDefault(); e.stopPropagation(); activate(e.currentTarget); }}
    onKeyDown={(e: KeyboardEvent<HTMLSpanElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); activate(e.currentTarget); } }}>{children ?? glyph}</span>;
  if (!boxed) return target;
  const numbers = radicals ?? (className.split(' ').includes('is-radical') ? glyphRadicalLinks(glyph).map(radical => radical.number) : []);
  return <span className={className} lang={rest.lang}>{target}<TileStampHint radicals={numbers} traditional={className.split(' ').includes('traditional-character')} glyph={glyph} description={radicalTitle}/></span>;
}

/** Recorded text with every Han character as a hint target (plain text when hints are off).
 *  `wordHanzi` (default: the text itself) is checked for an exact Vocabulary headword. */
export function HintGlyphs({ text, focusable = true, wordHanzi }: { text: string; focusable?: boolean; wordHanzi?: string }) {
  const hints = useLessonHints();
  if (!hints?.enabled) return <>{text}</>;
  const fixed = wordHanzi ? hints.wordFor(wordHanzi) : undefined;
  const perChar = fixed === undefined ? hints.wordsFor(text) : null;
  const chars = Array.from(text);
  const wordAt = (i: number) => perChar ? perChar[i] ?? null : fixed ?? null;
  // Consecutive characters of one identified word sit in one .lesson-hint-word span, so
  // hovering any of them rings the whole word (each character still opens its own card).
  const out: ReactNode[] = [];
  for (let i = 0; i < chars.length;) {
    const ch = chars[i]!;
    if (!HAN_CHAR.test(ch)) { out.push(ch); i++; continue; }
    const w = wordAt(i);
    let end = i + 1;
    while (w && end < chars.length && HAN_CHAR.test(chars[end]!) && wordAt(end) === w) end++;
    const run = chars.slice(i, end).map((c, k) => <HintChar key={i + k} glyph={c} word={w} focusable={focusable}/>);
    out.push(end - i > 1 ? <span key={`w${i}`} className="lesson-hint-run">{run}</span> : run);
    i = end;
  }
  return <>{out}</>;
}

/** The green marker on a quick-card row for the record the detail window already shows.
 *  It reuses the popup's own pill shape (.lesson-hint-pill, the same one the Traditional and
 *  Radical #N pills wear) in the app's character green (--primary), so "Current" never reads
 *  as a new kind of control. */
function CurrentMarker() {
  return <span className="lesson-hint-pill is-current">Current</span>;
}

/** The popup body: minimal facts for one exact record, plus the containing word.
 *  Every record that exists for the exact written form gets its own row ("As a
 *  character/component/radical", lessonGlyphHints) next to the word row, so 八 offers
 *  all three of its cards. A row that points at the card the popup sits on (the same
 *  word or glyph record in the URL) is disabled and marked "Current" instead of linking
 *  to a copy of the card that is already open.
 *  Only the circled chevron navigates; row text is inert so dismissing a readings
 *  popup above it cannot accidentally open another record. Audio and footer actions
 *  remain independent controls. Current rows have no navigation or dismissal target.
 *  Glyph roles with identical displayed translations share one heading; their slim rows
 *  keep independent destinations, ranks and any differing readings. Word cards stay separate. The heading never repeats a translation (owner rule 2026-11-30): the cards
 *  below are the only place a meaning appears, so the head carries the reading, pills and
 *  stroke count only.
 *  A one-character word (我) is the head entry itself; glyph rank/strokes sit on their own row. */
function HintCard({ glyph, word, radicals, currentReading, currentMeaning, onClose }: { glyph: string; word: HintWord | null; radicals?: number[] | undefined; currentReading?: string | undefined; currentMeaning?: MatchedMeaning | undefined; onClose: () => void }) {
  const { preferences, items, catalogVersion, vocabularyReady, ensureVocabulary, ensureCatalog } = useWorkspace();
  // Quick cards can open on a direct glyph detail visit before full vocabulary
  // has loaded; trigger it so single-character word entries (e.g. 地) appear.
  useEffect(() => { ensureCatalog?.(); ensureVocabulary?.(); }, [ensureCatalog, ensureVocabulary]);
  const hints = useLessonHints();
  const location = useLocation();
  const navigate = useNavigate();
  const currentSearch = location.search as Record<string, unknown>;
  const hostWordKey = location.pathname === '/vocabulary' && typeof currentSearch['word'] === 'string'
    ? `word:${currentSearch['word']}` : null;
  // Leaving the lesson for a full card records one Back step (like Practice does),
  // so the details window's Back returns here. Keyed by history entry, not URL.
  const rememberReturn = () => {
    const label = hints?.backLabel ?? 'Lesson';
    if (location.pathname === '/pinyin') { rememberSoundDetail(label); return; }
    if (['/pinyin/tone-pairs', '/pinyin/tone-changes'].includes(location.pathname)) {
      // DetailSheet already captures portaled hint links. Keep that chain rather
      // than replacing it with a single step as a standalone lesson hint does.
      const href = historyEntry();
      if (detailTrail.get().at(-1)?.href !== href) detailTrail.push({ label, href });
      return;
    }
    detailTrail.replace({ label, href: historyEntry() });
  };
  // catalogVersion: the catalogue loads lazily; recompute once it arrives.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // A recorded catalog_character_refs ID names the exact record; without one the exact
  // written form is looked up. Either way the card never shows another glyph's data.
  const hintRankSource = parseRankSource(preferences.rankSource);
  const hint = useMemo(() => {
    const refId = hints?.refFor(glyph);
    return (refId ? lessonGlyphHintById(refId, preferences.includeTraditional, hintRankSource) : null) ?? lessonGlyphHint(glyph, preferences.includeTraditional, hintRankSource);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glyph, preferences.includeTraditional, hintRankSource, catalogVersion, hints]);
  const traditional = hint?.script === 'Traditional';
  // Rank moves onto each glyph small card's label row below; the top head keeps only strokes.
  const facts = hint?.strokes ? `${hint.strokes} ${hint.strokes === 1 ? 'stroke' : 'strokes'}` : '';
  // Every exact record for this written form (八: character + component + radical).
  // catalogVersion: the catalogue loads lazily; recompute once it arrives.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const allHints = useMemo(() => lessonGlyphHints(glyph, preferences.includeTraditional, hintRankSource).map(row => {
    // Only the exact character role adopts the opener's reading; component/radical
    // definitions and independent vocabulary entries retain their own identity.
    return (currentMeaning || currentReading) && row.kind === 'Characters'
      ? { ...row, meaning: currentMeaning?.text ?? (currentReading ? exactReadingLead(row.glyph, currentReading, row.meaning).lead : row.meaning) }
      : row;
  }), [glyph, preferences.includeTraditional, hintRankSource, catalogVersion, currentReading, currentMeaning]);
  // List every exact single-character word entry (whether one like 我 or multiple like 地)
  // as its own "As a word" small card below, with its HSK pill and translation.
  const matchingWords = !word || (Array.from(word.hanzi).length === 1 && word.hanzi === glyph) ? (hints?.wordsMatching(glyph) ?? (word ? [word] : [])) : [];
  // Usage and Learn & Practice are faces of the SAME exact library record. View as can replace
  // the host's heading with another entry, so Current follows that selected entry, not merely
  // the original word/id still retained in the URL to preserve Back and Close.
  const hostGlyph = location.pathname === '/characters'
    ? allHints.find(row => currentSearch['id'] === row.search.id && currentSearch['variant'] === row.search.variant)
    : undefined;
  const hostKey = hostWordKey ?? (hostGlyph ? `${hostGlyph.kind}:${hostGlyph.id}` : null);
  const requestedKey = selectedViewKey(currentSearch['as'], hostKey);
  const selectedKey = requestedKey && (allHints.some(row => `${row.kind}:${row.id}` === requestedKey)
    || matchingWords.some(entry => `word:${entry.search.word}` === requestedKey)) ? requestedKey : null;
  const currentKey = selectedKey ?? hostKey;
  // Exact record identity only: never infer Current from shape, reading or translation.
  const wordIsCurrent = (entry: HintWord) => currentKey === `word:${entry.search.word}`;
  const glyphIsCurrent = (row: LessonGlyphHint) => currentKey === `${row.kind}:${row.id}`;
  // A one-character word that is itself a sourced radical (八) wears the same gold as its
  // Words card (card-ink.ts wordInk); other words keep the link colouring. Traditional
  // words are left to the row's own colour, so nothing new is implied for them.
  const wordHanziInk = word && wordInk({ hanzi: word.hanzi }) === 'card-ink-radical' ? 'card-ink-radical' : '';
  // Word rows lead with the entry's first sense; the rest sit behind its own "+N meanings" pill
  // (an HSK pill marks an assigned translation, which stays whole).
  const hintWordLead = (entry: HintWord) => wordEntryLead({ meaning: entry.meaning, kind: entry.search.tab, hsk: Boolean(entry.hsk) });
  const kindLabel = (kind: string, variant?: string) => kind === 'Strokes' ? 'As a stroke' : kind === 'Components' ? 'As a component' : kind === 'Radicals' ? variant ? 'As a radical variant' : 'As a radical' : 'As a character';
  // Words first: when the tapped glyph is itself a one-character word (我), the word is the
  // popup's main entry — its reading, recording and HSK translation lead, and the separate
  // "As a word" row folds into the head. Multi-character words keep the glyph head and an
  // "In the word" row, since the head then describes a different record than the word.
  const wordLeads = word != null && Array.from(word.hanzi).length === 1 && word.hanzi === glyph;
  // Compare the actual primary reading printed in the hero, not its full hidden inventory.
  const selectedReading = currentReading ?? currentMeaning?.reading;
  const heroReading = selectedReading ?? (wordLeads && word ? word.pinyin : hint?.pinyin ? primaryReadings(hint.spoken, hint.pinyin).pinyin : '');
  // Reuse the grid capsule without borrowing a different word's recording or tone link.
  const wordAudio = (entry: HintWord) => {
    const exact = items?.find(item => item.id === entry.search.word && item.hanzi === entry.hanzi && item.pinyin === entry.pinyin);
    return <AudioControlGroup><ExamplePronunciation request={{ ...characterAudioRequest(entry.hanzi, entry.pinyin), audio: entry.audio ?? null }} label={entry.hanzi}/>{preferences.soundChartLinks !== false && (Array.from(entry.hanzi).length === 1 ? <SoundChartLink reading={entry.pinyin} from={entry.hanzi} variant="header"/> : exact ? <TonePairLink word={exact} variant="header"/> : null)}</AudioControlGroup>;
  };
  const glyphAudio = (spoken: string, reading: string) => <AudioControlGroup><GlyphReadingSpeaker spoken={spoken} reading={reading} variant="example"/>{preferences.soundChartLinks !== false && <SoundChartLink reading={reading} from={glyph} variant="header"/>}</AudioControlGroup>;
  const headInk = wordLeads && wordHanziInk ? wordHanziInk : hint?.ink ?? '';
  // A breakdown part passes the radical(s) resolved for that exact occurrence (owner's declared
  // radical, or every recorded candidate when nothing narrows them); otherwise the record's own.
  const radicalNumbers = radicals?.length ? radicals : hint?.radicalNumber ? [hint.radicalNumber] : [];
  // Every quick-card action targets the hinted glyph's exact card. A containing
  // word remains independently linked in its own row, never in these actions.
  const currentGlyph = allHints.find(glyphIsCurrent);
  const currentWord = word && wordIsCurrent(word) ? word : matchingWords.find(wordIsCurrent);
  const actionGlyph = currentGlyph ?? allHints.find(row => row.kind === 'Characters')
    ?? allHints.find(row => row.kind === 'Components') ?? hint;
  const actionHanzi = actionGlyph?.glyph ?? glyph;
  // Match the destination card's exact tree and family-qualified notes, not a
  // containing word or a look-alike family heading. Unknown trees may gain a
  // validated G-source alternative through the same loader used by details.
  const actionTree = glyphDecomposition(actionHanzi).decomposition;
  const actionEnrichment = useCharacterEnrichment(actionHanzi,
    actionTree && !hasKnownDecomposition(actionTree.root) ? actionTree.root : undefined);
  const actionFamily = actionGlyph?.kind === 'Radicals' && actionGlyph.radicalNumber
    ? radicalFamily(actionGlyph.radicalNumber) : undefined;
  const actionFormKey = actionGlyph?.search.variant
    ?? actionFamily?.forms.find(form => form.character === actionHanzi)?.key;
  const actionEtymology = useEtymologyView(actionGlyph ? {
    recordId: actionGlyph.id, glyph: actionHanzi,
    familyId: actionFamily?.id, formKey: actionFormKey,
  } : null, Boolean(actionGlyph));
  const actionDecompositionAvailable = actionGlyph?.kind !== 'Strokes' && Boolean(actionTree && decompositionHasContent(actionTree.root, actionEnrichment));
  const hasCurrent = Boolean(currentGlyph || currentWord);
  // Replacing only the face/mode preserves the exact record, filters, variant and
  // history entry; the hint closes before the same card's writer is shown.
  const switchCurrent = (action: 'trace' | 'recall' | 'decomposition' | 'etymology') => {
    void navigate({ to: '.', search: ((previous: Record<string, unknown>) => {
      const { mode: _mode, ...rest } = previous;
      return { ...rest, card: action === 'trace' || action === 'recall' ? 'practice' : action, ...(action === 'recall' ? { mode: 'recall' } : {}) };
    }) as never, replace: true, resetScroll: false });
  };
  // Wait for the real catalogue and all vocabulary parts, not a timed delay or the
  // summary seed: otherwise word rows prepend themselves to an already visible card.
  if (vocabularyReady === false || !catalogVersion || !usageOrder.loaded) return <div className="lesson-hint-body" aria-busy="true">
    <div className="lesson-hint-toolbar"><CloseButton className="lesson-hint-close" onClick={onClose}/></div>
    <div className="section-placeholder" role="status">
      <span className="sr-only">Loading hint…</span>
      <div className="lesson-hint-head section-placeholder-row" aria-hidden="true">
        <span className="section-placeholder-block section-placeholder-tile"/>
        <div className="section-placeholder-lines"><span className="section-placeholder-block"/><span className="section-placeholder-block"/></div>
      </div>
      <div className="section-placeholder-cards" aria-hidden="true">
        {[0, 1, 2].map(index => <div className="section-placeholder-card" key={index}><span className="section-placeholder-block"/><span className="section-placeholder-block"/></div>)}
      </div>
    </div>
  </div>;
  // Pronunciation containers are an extra presentation layer, not merged records.
  // Only distinct single-glyph headwords trigger it; containing-word tiles stay independent.
  const groupByReading = new Set(matchingWords.map(entry => hintReadingKey(entry.pinyin)).filter(Boolean)).size > 1;
  const renderWord = (entry: HintWord) => {
        // The hero already identifies this glyph; only a longer word needs its own Hanzi.
        const showWordHanzi = Array.from(entry.hanzi).length > 1;
        // Reuse the main reading unless this glyph's headwords have distinct pinyin;
        // then every word shows its reading so each translation is unambiguous.
        const distinctWordReadings = matchingWords.some(other => other.hanzi === entry.hanzi && other.pinyin.trim() && hintReadingKey(other.pinyin) !== hintReadingKey(entry.pinyin));
        const showWordReading = !groupByReading && (distinctWordReadings || !hintReadingMatchesHero(entry.hanzi, entry.pinyin, heroReading));
        const entryInk = wordInk({ hanzi: entry.hanzi }) === 'card-ink-radical' ? 'card-ink-radical' : '';
        const current = wordIsCurrent(entry);
        // Word meanings remain independent, but share the glyph groups' heading/role layout.
        return <section key={entry.search.word} className="lesson-hint-translation-group lesson-hint-word-group">
          <div className="lesson-hint-group-meaning">
            {showWordReading && entry.pinyin && <span className="lesson-hint-word-pronunciation lesson-hint-translation-reading"><span className="pinyin">{entry.pinyin}</span>{wordAudio(entry)}</span>}
            <span className="lesson-hint-primary-meaning"><MeaningText text={withoutRepeatedMeaningReading(hintWordLead(entry).lead, entry.pinyin)} qualifierPills="senses"/></span>
            {hintWordLead(entry).more > 0 && <span className="lesson-hint-meaning-counts"><WordMeaningsBadge hanzi={entry.hanzi} pinyin={entry.pinyin} meaning={entry.meaning} more={hintWordLead(entry).more} speaker={<ExamplePronunciation request={{ ...characterAudioRequest(entry.hanzi, entry.pinyin), audio: entry.audio ?? null }} label={entry.hanzi}/>}/></span>}
          </div>
          <DetailExampleReference className={`lesson-hint-word lesson-hint-role${current ? ' is-current' : ''}`}>
          {current
            ? null
            : <Link to="/vocabulary" search={entry.search} className="lesson-hint-word-target lesson-hint-word-arrow detail-arrow-link" title={openDetailsHint(entry.hanzi, entry.search.tab)} aria-label={openDetailsHint(entry.hanzi, entry.search.tab)} onClick={rememberReturn}><ChevronRight aria-hidden="true"/></Link>}
          <span className="lesson-hint-word-label"><span>As a word</span>{entry.hsk && <span className="word-hsk-id hsk-level-pill" title={entry.hsk.title}>{entry.hsk.label}</span>}{current && <CurrentMarker/>}</span>
          <span className="lesson-hint-word-row">
            {showWordHanzi && <span lang="zh-CN" className={`lesson-hint-word-hanzi ${entryInk}`.trim()}>{entry.hanzi}</span>}
            <span className="lesson-hint-word-facts">
            </span>
          </span>
        </DetailExampleReference></section>;
  };
  const renderGlyphGroup = (group: ReturnType<typeof groupHintTranslations>[number]) => {
        const first = currentReading || currentMeaning ? group.rows.find(row => row.kind === 'Characters') ?? group.rows[0] : group.rows[0];
        const firstRecord = first && !first.componentName ? libraryEntries(first.kind).find(entry => entry.id === first.id && entry.hanzi === first.glyph) : undefined;
        // Related-character reading pairs keep their exact sense/audio bindings in
        // the shared heading, rather than repeating them inside each role row.
        const groupPairs = first && firstRecord ? pairedReadingRows(first.glyph, firstRecord.pinyin, firstRecord.meaning, first.kind !== 'Radicals') : null;
        return <section className="lesson-hint-translation-group" key={first?.id}>
        <div className="lesson-hint-group-meaning">
          {/* Distinct readings belong above the shared translation, not in a role link. */}
          {!groupPairs && group.rows.map(row => {
            const reading = row.kind === 'Characters' && selectedReading ? selectedReading : primaryReadings(row.spoken, row.pinyin).pinyin;
            if (groupByReading || row.componentName || !reading || hintReadingMatchesHero(row.glyph, reading, heroReading) || group.rows.some(other => other !== row && group.rows.indexOf(other) < group.rows.indexOf(row) && other.spoken === row.spoken && hintReadingKey(primaryReadings(other.spoken, other.pinyin).pinyin) === hintReadingKey(reading))) return null;
            return <span key={row.id} className="lesson-hint-word-pronunciation lesson-hint-translation-reading"><span className="pinyin">{reading}</span>{glyphAudio(row.spoken, reading)}</span>;
          })}
          {groupPairs && first ? <PairedReadings rows={groupPairs} plain className="lesson-hint-paired" speaker={reading => glyphAudio(first.spoken, reading)}/> : <span className="lesson-hint-primary-meaning"><MeaningText text={group.meaning} qualifierPills="senses"/></span>}
          {/* Meaning counts belong to the translation; the hero owns the readings count. */}
          {!groupPairs && first && <span className="lesson-hint-meaning-counts">
            {currentMeaning && group.rows.some(row => row.kind === 'Characters') && <span className="word-hsk-id phrase-style-pill translation-qualifier secondary-meaning-pill">Secondary meaning</span>}
            {firstRecord && <CharacterMeaningsBadge glyph={first.glyph} reading={firstRecord.pinyin} meaning={firstRecord.meaning} kind={first.kind} specificReading={first.kind === 'Characters' ? selectedReading : undefined} currentMeaning={first.kind === 'Characters' ? currentMeaning : undefined} chartFrom={preferences.soundChartLinks !== false ? glyph : undefined}/>}
            {currentReading && group.rows.some(row => row.kind === 'Characters') && <span className="word-hsk-id phrase-style-pill translation-qualifier sound-secondary-pill">Secondary reading</span>}
          </span>}
        </div>
        {group.rows.map(row => {
        // Matching single-character readings reuse the hero's speaker. Additional readings
        // remain reachable through their badge; names and related-character pairs stay intact.
        const primary = primaryReadings(row.spoken, row.pinyin);
        const reuseHeroReading = !row.componentName && hintReadingMatchesHero(row.glyph, primary.pinyin, heroReading);
        const inlineReading = row.pinyin
          ? (hasReadingOptions(row.spoken, row.pinyin)
            ? <MultiReadingSpeakers spoken={row.spoken} reading={row.pinyin} variant="example" showMoreReadings={false}/>
            : <><span className="pinyin">{row.pinyin}</span><GlyphReadingSpeaker spoken={row.spoken} reading={row.pinyin} variant="example"/></>)
          : row.componentName ? <span className="pinyin">Name · {row.componentName}</span> : null;
        // A character whose senses belong to different related characters (发 → 發 / 髮) pairs
        // each reading with its own sense. Validated against the exact library record, never
        // against the display-joined hint text; "→ 髮" stays unlinked.
        const record = row.componentName ? undefined : libraryEntries(row.kind).find(entry => entry.id === row.id && entry.hanzi === row.glyph);
        const paired = record ? pairedReadingRows(row.glyph, record.pinyin, record.meaning, row.kind !== 'Radicals') : null;
        const rowLabel = openDetailsHint(row.glyph, row.kind);
        const current = glyphIsCurrent(row);
        return <DetailExampleReference key={row.id} className={`lesson-hint-word lesson-hint-role${current ? ' is-current' : ''}`}>
          {/* Only the circle opens this exact record; its label and audio stay independent. */}
          {current
            ? null
            : <Link to="/characters" search={row.search} className="lesson-hint-word-target lesson-hint-word-arrow detail-arrow-link" title={rowLabel} aria-label={rowLabel} onClick={rememberReturn}><ChevronRight aria-hidden="true"/></Link>}
          <span className="lesson-hint-word-label"><span>{kindLabel(row.kind, row.search.variant)}</span>{!current && row.rank != null && <UsageLabel rank={row.rank} kind={row.kind} source={kindRankSource(row.kind, hintRankSource)} glyph={row.glyph} includeTraditional={preferences.includeTraditional} compact/>}{current && <CurrentMarker/>}</span>
          {/* Same centred navigation mark as the other small reference cards. */}
          <span className="lesson-hint-word-row">
            <span className="lesson-hint-word-facts">
              {!paired && <>
              {row.componentName && !reuseHeroReading && <span className="lesson-hint-word-pronunciation">{inlineReading}</span>}
              </>}
            </span>
          </span>
        </DetailExampleReference>;
      })}</section>;
  };
  const glyphGroups = groupByReading
    ? groupHintReadings(allHints, row => {
      const record = !row.componentName && libraryEntries(row.kind).find(entry => entry.id === row.id && entry.hanzi === row.glyph);
      // Related-character pairs already bind their own meanings to several readings;
      // keep that presentation outside a single-pronunciation container.
      return row.componentName || (record && pairedReadingRows(row.glyph, record.pinyin, record.meaning, row.kind !== 'Radicals'))
        ? '' : row.kind === 'Characters' && selectedReading ? selectedReading : primaryReadings(row.spoken, row.pinyin).pinyin;
    }).flatMap(bucket => groupHintTranslations(bucket.items).map(group => ({ reading: bucket.reading, group })))
    : groupHintTranslations(allHints).map(group => ({ reading: '', group }));
  const pronunciationCards = [
    ...matchingWords.map(entry => ({ reading: entry.pinyin.trim(), word: entry, node: renderWord(entry) })),
    ...glyphGroups.map(({ reading, group }) => ({ reading, word: null, node: renderGlyphGroup(group) })),
  ];
  const groupedCards = groupByReading ? groupHintReadings(pronunciationCards, card => card.reading) : [];
  return <div className="lesson-hint-body">
    <div className="lesson-hint-header">
    <div className="lesson-hint-head">
      {/* The glyph wears its record's identity ink (record-ink.ts), the same as its library card:
          八 is gold whichever record the popup describes. */}
      <span lang="zh-CN" className={`lesson-hint-glyph${hint?.kind === 'Strokes' ? ' stroke-glyph-tile' : ''}${traditional ? ' traditional-character' : ''} ${headInk}`.trim()}>{glyph}<CopyHanzi text={glyph}/></span>
      <div className="lesson-hint-reading">
        {/* Reading + speaker, then the identity pills on the same line (as in decomposition
            rows) to save a row; the pills wrap below only when the line is too narrow. */}
        <span className="lesson-hint-reading-row">
        {selectedReading ? <span className="lesson-hint-pinyin"><span className="pinyin">{selectedReading}</span>{glyphAudio(glyph, selectedReading)}</span> : wordLeads && word
          ? <span className="lesson-hint-pinyin">
            {/* The hero is reading only: it never navigates (owner rule 2026-12-07). The word's
                own card is reached from the small card below, like every other record. */}
            <span className="pinyin">{word.pinyin}</span>
            {/* Playback stays in place; the adjacent Sound chart link navigates independently. */}
            {word.pinyin && wordAudio(word)}
          </span>
          : hint?.pinyin ? (hasReadingOptions(hint.spoken, hint.pinyin)
            ? <span className="lesson-hint-pinyin"><MultiReadingSpeakers spoken={hint.spoken} reading={hint.pinyin} variant="header" chartFrom={preferences.soundChartLinks !== false ? glyph : undefined}/></span>
            : <span className="lesson-hint-pinyin"><span className="pinyin">{hint.pinyin}</span>{glyphAudio(hint.spoken, hint.pinyin)}</span>)
            : hint?.componentName ? <span className="lesson-hint-pinyin"><span className="pinyin">Name · {hint.componentName}</span></span> : null}
        {(traditional || radicalNumbers.length > 0) && <span className="lesson-hint-pills">
          {traditional && <HintPill className="lesson-hint-pill is-traditional" title="Traditional-form record">Traditional</HintPill>}
          {radicalNumbers.map(number => <HintPill key={number} className="lesson-hint-pill is-radical" title={`Kangxi radical #${number}`}>Radical #{number}</HintPill>)}
        </span>}
        </span>
        {!hint && <p className="lesson-hint-meaning is-absent">{catalogVersion ? 'No Glyphs card for this character yet.' : 'Loading…'}</p>}
        {facts && <p className="lesson-hint-facts">{facts}</p>}
      </div>
    </div>
    <CloseButton className="lesson-hint-close" onClick={onClose}/>
    </div>
    {/* Only reading/role groups scroll; the hero, dismissal and footer actions
        retain their own tracks so both control areas stay reachable. */}
    <div className="lesson-hint-scroll">
    <div className="lesson-hint-records">
      {word && !wordLeads && (() => {
        const wordChars = Array.from(word.hanzi).length;
        const tileSize = wordChars > 6 ? 'is-long is-phrase' : wordChars >= 4 ? 'is-long' : '';
        return <section className="lesson-hint-translation-group lesson-hint-word-group lesson-hint-containing-word">
        <div className="lesson-hint-group-meaning lesson-hint-word-head">
          <span lang="zh-CN" className={`lesson-hint-word-tile ${tileSize} ${wordHanziInk}`.trim()}>{word.hanzi}</span>
          <div className="lesson-hint-word-body">
            {word.pinyin && <span className="lesson-hint-word-pronunciation lesson-hint-translation-reading"><span className="pinyin">{word.pinyin}</span>{wordAudio(word)}</span>}
            <span className="lesson-hint-primary-meaning"><MeaningText text={withoutRepeatedMeaningReading(hintWordLead(word).lead, word.pinyin)} qualifierPills="senses"/></span>
            {hintWordLead(word).more > 0 && <span className="lesson-hint-meaning-counts"><WordMeaningsBadge hanzi={word.hanzi} pinyin={word.pinyin} meaning={word.meaning} more={hintWordLead(word).more} speaker={<ExamplePronunciation request={{ ...characterAudioRequest(word.hanzi, word.pinyin), audio: word.audio ?? null }} label={word.hanzi}/>}/></span>}
          </div>
        </div>
        <DetailExampleReference className={`lesson-hint-word lesson-hint-role${wordIsCurrent(word) ? ' is-current' : ''}`}>
        {/* A containing word also opens only through its circled chevron. */}
        {wordIsCurrent(word)
          ? null
          : <Link to="/vocabulary" search={word.search} className="lesson-hint-word-target lesson-hint-word-arrow detail-arrow-link" title={openDetailsHint(word.hanzi, word.search.tab)} aria-label={openDetailsHint(word.hanzi, word.search.tab)} onClick={rememberReturn}><ChevronRight aria-hidden="true"/></Link>}
        <span className="lesson-hint-word-label"><span>In the word</span>{word.hsk && <span className="word-hsk-id hsk-level-pill" title={word.hsk.title}>{word.hsk.label}</span>}{wordIsCurrent(word) && <CurrentMarker/>}</span>
      </DetailExampleReference></section>;
      })()}
      {groupByReading ? groupedCards.map(bucket => {
        if (!bucket.reading) return bucket.items.map(card => card.node);
        const sourceWord = bucket.items.find(card => card.word)?.word;
        const sourceGlyph = allHints.find(row => !row.componentName && hintReadingKey(primaryReadings(row.spoken, row.pinyin).pinyin) === hintReadingKey(bucket.reading));
        return <section key={bucket.reading} className="lesson-hint-pronunciation-group" aria-label={`Pronunciation ${bucket.reading}`}>
          <div className="lesson-hint-word-pronunciation lesson-hint-translation-reading">
            <span className="pinyin">{bucket.reading}</span>
            {sourceWord ? wordAudio(sourceWord) : sourceGlyph ? glyphAudio(sourceGlyph.spoken, bucket.reading) : null}
          </div>
          {bucket.items.map(card => card.node)}
        </section>;
      }) : pronunciationCards.map(card => card.node)}
    </div>
    </div>
    {/* Stroke hints keep their exact-card chevron but no action footer, like graphical hints. */}
    {hint?.kind !== 'Strokes' && <HintRecordActions hanzi={actionHanzi} destination={actionGlyph?.search}
      pinyin={actionGlyph?.pinyin} meaning={actionGlyph?.meaning}
      decomposition={actionDecompositionAvailable} etymology={actionEtymology === undefined || etymologyHasContent(actionEtymology)}
      onNavigate={() => { if (!currentGlyph) rememberReturn(); onClose(); }}
      onCurrentAction={currentGlyph ? switchCurrent : undefined}
      internetSearch={!hasCurrent && preferences.cardExamplesLinks === true ? externalExampleSources(actionHanzi)[0] : undefined}/>}
  </div>;
}
