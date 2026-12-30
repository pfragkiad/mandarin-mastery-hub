import { EtymologyIcon } from './etymology-icon';
import { useStrokesShortcut, useTracePlaybackShortcut } from './card-view';
import { HintPill } from './click-hint';
import { AudioPlaybackIcon } from './audio-playback-icon';
import { practiceOrigin } from '@/lib/practice-return';
import { alignDetailSection } from '@/lib/detail-section-scroll';
import { MeaningText, maskMeaningHanzi, useMeaningHanziHidden } from './meaning-text';
import { progressPictureSize, strokeStatusMayWrap } from '@/lib/stroke-progress-layout';
import { ComponentFormReference } from './component-form-reference';
import { strokeSpeed } from '@/lib/practice-speed';
import { SourceInfo } from '@/components/tutor/source-info';
import { characterScore, completionWord, finishedResult, mistakeNote, strokeScore, strokeAccuracyGrade, resultHasSuccessTick, type CharacterResult } from '@/lib/stroke-score';
import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { practiceCanvasSize, practiceCanvasMinimum } from '@/lib/learning-preferences';
import { accuracyGrade, type AccuracyGrade } from '@/lib/accuracy-grade';
import { componentInk, practiceStrokeGroups, strokeGroupAt, strokeGroupRuns, revealStrokeGroup, DEFAULT_GROUPING_SOURCE, type PracticeStrokeGroup } from '@/lib/practice-stroke-groups';
import { decompositionHasContent, type CharacterEnrichment } from '@/lib/character-enrichment';
import { Link, useNavigate } from '@tanstack/react-router';
import { Check, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, GitBranch, Lock, PenTool, Pin, Play, Pause, RotateCcw, Eye, MoveUpRight, Volume2, StepForward, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { PracticeModeTabs, PracticeRowActions } from './practice-mode-tabs';
import { practiceModeOptions, type PracticeMode } from '@/lib/practice-mode';
import { leniency } from '@/lib/handwriting-strictness';
import { vocabularyKind, words } from '@/lib/mandarin';
import { glyphLead } from '@/lib/vocabulary-meaning';
import { glyphDecomposition, glyphScript, libraryDestination, libraryEntries, type LibraryEntry, type LibraryKind } from '@/lib/character-library';
import { CardDetailsAction } from './record-card-footer';
import { pureComponentForm } from '@/lib/glyph-presentation';
import { catalog, playCharacter, characterRecording, characterAudioRequest, primaryReadings } from '@/lib/catalog-store';
import { usePronunciationAvailability } from './use-pronunciation-availability';
import { useWorkspace } from './workspace';
import { referenceCatalog, radicalVariantFallback, radicalVariantMeaning, type ReferenceKind } from '@/lib/character-library';
import { PracticeFooterRow, PracticePrintButton, PracticeSheet } from './practice-sheet';
import type HanziWriter from 'hanzi-writer';
import { StrokeDataUnavailable, type ComponentOccurrence, type OutlineSource } from '@/lib/character-enrichment';
import { formatStrokeIndices, strokeNames, strokeSpeech, type StrokeName } from '@/lib/stroke-names';
import { strokeLabelsForGeometry, type StrokeLabel } from '@/lib/stroke-name-fallback';
import { historicalRadicalHeading, orderedRadicalForms, practiceStrokeNames, radicalFamily, radicalForm, radicalForms, radicalStrokes, type RadicalForm } from '@/lib/radical-strokes';
import { RadicalForms } from './radical-forms';
import { RadicalSubstituteHint } from './radical-substitute-hint';
import { isRadicalSubstitute } from '@/lib/radical-substitute';
import { ScriptForms, scriptFormRecords, cardFormRecords } from './script-forms';
import { audioCandidates, audioMessage, playPronunciation, speakTts, stopAllAudio } from '@/lib/audio';
import { PracticeHeader, recallHeadwordComplete } from './practice-header';
import { RecallRevealTarget, useRecallRevealRequest } from './recall-reveal';
import { UsageLabel } from './usage-label';
import { RadicalPill } from './radical-pill';
import { WordIdentityPills } from './word-identity-pills';
import { kindRankSource, usageOrder, usageRank } from '@/lib/usage-frequency';
import { glyphCardInk, isRadicalGlyph } from '@/lib/card-ink';
import { cardReadingSplit, glyphPresentation } from '@/lib/glyph-presentation';
import { nextStepIndex } from '@/lib/step-playback';
import { StrokeDirectionHints } from './stroke-direction-hints';
import type { MedianPoint } from '@/lib/stroke-directions';
import { useCharacterEnrichment, RecordedDecomposition } from './character-enrichment';
import { ComponentPronunciation } from './component-pronunciation';
import { occurrenceContext } from '@/lib/radical-context';
import { isHanziChar } from '@/lib/sentence-align';
import { SentenceHints } from './sentence-section';
import { SmallGridMeaning } from './small-grid-meaning';
import { HintChar, useLessonHints } from './lesson-hints';
import { usePhrasePairing } from './phrase-pairing';
import { GlyphReadingSpeaker, MultiReadingSpeakers, isMultiReading } from './reading-speakers';
import { usePerfectCelebration } from './perfect-celebration';
import { shownGlyph } from '@/lib/radical-display-glyph';
import { toSentenceWord } from './use-sentence-words';
import type { EtymologyRequest } from '@/lib/etymology';
import { EtymologyPanel, etymologyHasContent, useEtymologyViews } from './etymology-section';
import { WordEtymologyPanel } from './word-etymology';
import { historyPosition } from '@/lib/detail-trail';
import { noteDetailEntry, takeRequestedTab } from '@/lib/detail-tab-memory';
import type { CardView } from './card-view';

import { loadPracticeGeometry, type InferredOrderQuery, type InferredStrokeOrder } from '@/lib/inferred-stroke-orders';
import { InferredStrokeOrderPanel } from './inferred-stroke-order';

// Below this rendered square width the three canvas switches move above the square
// (the @container writing-square rule in styles.css). The stage reserves that room
// outside the square's box so the side chevrons stay centred on the square itself.
const WRITER_SWITCHES_ABOVE_MAX = 339;

type StrokeInfo = StrokeLabel;




/** Boolean preference remembered in this browser. Starts at `initial` (SSR-safe), then applies
 *  the stored value after mount; only explicit changes are written back. */
// Status line under the drawing square. The trailing "start over" instruction
// (e.g. "Draw again to start over.") is the next action the learner should take,
// so it is emphasised (bold only, no colour) separately from the result text before it.
const START_OVER_CUE = /((?:Draw again|Press \w+) to start over\.)$/;
/**
 * WriterStatus — the status line under the drawing square.
 * Inputs: `message` (full status text) and `grade` (the finished round's accuracy band, so the
 * completion word — "Perfect!" / "Complete." — wears the same grade colour as the score on the
 * progress tile; null for every other message).
 * The cue stays on the same line as the short result before it ("Perfect! Draw again to start
 * over."): the character's accuracy lives on its progress tile, so the line is one short sentence.
 */
function WriterStatus({ message, grade = null }: { message: string; grade?: AccuracyGrade | null | undefined }) {
  const match = START_OVER_CUE.exec(message);
  const lead = match ? message.slice(0, match.index).trimEnd() : '';
  return (
    <p className="writer-status" aria-live="polite">
      {match ? (
        <span className="writer-status-text">
          {lead && <>{grade ? <span className={`accuracy-grade accuracy-grade-${grade}`}>{lead}</span> : gradePercents(lead)}{' '}</>}
          <strong className="writer-status-cue">{match[1]}</strong>
        </span>
      ) : gradePercents(message)}
    </p>
  );
}

// A finished character's result on its progress tile: the total accuracy in its grade colour,
// or "shown" when no stroke was hand-drawn. `resultLabel` is the same result for screen readers.
// A scored result reads "92% accuracy (1 mistake)"; only the percentage wears the grade colour,
// and a mistake-free round reads just "100% accuracy".
function ResultText({ result }: { result: CharacterResult }) {
  return result.kind === 'score' ? <><span className={`accuracy-grade stroke-grade-${strokeAccuracyGrade(result.percent)}`}>{result.percent}%</span>{` accuracy${mistakeNote(result.mistakes)}`}</> : <>shown</>;
}
const resultLabel = (result: CharacterResult) => result.kind === 'score' ? `${result.percent}% accuracy${mistakeNote(result.mistakes)}` : 'shown';

// Colours each "NN%" in a status message by its grade band (see accuracyGrade); the text itself is unchanged.
function gradePercents(text: string): React.ReactNode {
  const parts = text.split(/(\d+%)/);
  if (parts.length === 1) return text;
  // One wrapper span: .writer-status is a flex row, so bare array children would become
  // separate flex items and the spaces around "NN%" would collapse ("1:100%accuracy.").
  return <span>{parts.map((part, i) => i % 2 ? <span key={i} className={`accuracy-grade accuracy-grade-${accuracyGrade(parseInt(part, 10))}`}>{part}</span> : part)}</span>;
}

// A remembered one-of-several choice (localStorage), read after mount like useRememberedFlag;
// stored values outside `allowed` are ignored so a stale key never selects a missing tab.
function useRememberedChoice<T extends string>(key: string, initial: T, allowed: readonly T[]): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => { try { const saved = localStorage.getItem(key); if (saved !== null && (allowed as readonly string[]).includes(saved)) setValue(saved as T); } catch { /* storage unavailable */ } }, [key]);
  const update = (next: T) => { setValue(next); try { localStorage.setItem(key, next); } catch { /* ignore */ } };
  return [value, update];
}

/** A Trace/Recall action opens the record already on its Practice face. Align the whole
 *  writing card (including the Trace/Recall tabs) with the detail window's content top,
 *  scrolling only that window; the library page behind it must not move. Hidden writers
 *  kept mounted for a word's other characters have no layout box and are ignored. */
const REMEMBERED_FLAG_EVENT = 'tutor-remembered-flag';
function useRememberedFlag(key: string, initial: boolean): [boolean, (next: boolean | ((v: boolean) => boolean)) => void] {
  const [value, setValue] = useState(initial);
  useEffect(() => { try { const saved = localStorage.getItem(key); if (saved !== null) setValue(saved === '1'); } catch { /* storage unavailable */ } }, [key]);
  // A word keeps one writer per character mounted, each with its own copy of this flag; the
  // change event keeps those copies equal, so switching characters never shows a stale switch.
  const current = useRef(value); current.current = value;
  useEffect(() => {
    const sync = (event: Event) => { const detail = (event as CustomEvent<{ key: string; value: boolean }>).detail; if (detail?.key === key) { current.current = detail.value; setValue(detail.value); } };
    window.addEventListener(REMEMBERED_FLAG_EVENT, sync);
    return () => window.removeEventListener(REMEMBERED_FLAG_EVENT, sync);
  }, [key]);
  const update = (next: boolean | ((v: boolean) => boolean)) => {
    const v = typeof next === 'function' ? next(current.current) : next;
    current.current = v;
    setValue(v);
    try { localStorage.setItem(key, v ? '1' : '0'); } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent(REMEMBERED_FLAG_EVENT, { detail: { key, value: v } }));
  };
  return [value, update];
}
// The tile's own stroke halo, shared by every stroke picture (drawer tiles and the progress
// tile). Pushed toward white so the stroke reads as the brightest thing on the card: a wide
// blur of the stroke lifted toward white by a constant, then a tighter white core hugging the
// stroke, then the crisp stroke on top. The lift is a constant mix, so it works for every
// component colour. `id` must be a valid url(#…) fragment and unique on the page.
function StrokeGlowFilter({ id }: { id: string }) {
  return (
    <svg width="0" height="0" className="stroke-glow-defs" aria-hidden="true" focusable="false">
      <filter id={id} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="34" result="blur" />
        <feColorMatrix in="blur" type="matrix" result="whiteBlur" values="0.45 0 0 0 0.55  0 0.45 0 0 0.55  0 0 0.45 0 0.55  0 0 0 1 0" />
        <feGaussianBlur in="SourceAlpha" stdDeviation="11" result="core" />
        <feFlood flood-color="#fff" flood-opacity="0.6" result="coreInk" />
        <feComposite in="coreInk" in2="core" operator="in" result="coreHalo" />
        <feMerge><feMergeNode in="whiteBlur" /><feMergeNode in="whiteBlur" /><feMergeNode in="coreHalo" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </svg>
  );
}

// One stroke picture, shared by the drawer's stroke tiles and the progress tile above the
// square. Inputs: the character's own recorded strokes, their component groups, the picture's
// stroke `index` and the glow filter id. Strokes before `index` are drawn fuller in their own
// component colour, later strokes stay faint, and stroke `index` glows on top; an index past
// the last stroke shows the whole finished character. Nothing is drawn from any other source.
function StrokePicture({ strokes, groups, index, glowId }: { strokes: StrokeInfo[]; groups: PracticeStrokeGroup[]; index: number; glowId: string }) {
  const current = strokes[index];
  return (
    <svg viewBox="0 0 1024 1024" className={`stroke-shape${current ? '' : ' is-complete'}`} aria-hidden="true">
      <g transform="scale(1, -1) translate(0, -900)">
        <g className="stroke-shape-context">{strokes.map((other, j) => j > index ? <path key={j} d={other.path} /> : null)}</g>
        <g className="stroke-shape-previous">{strokes.map((other, j) => j < index ? <path key={j} d={other.path} style={{ fill: componentInk(strokeGroupAt(groups, j)?.palette) }} /> : null)}</g>
        {current && <path className="stroke-shape-current" d={current.path} style={{ fill: componentInk(strokeGroupAt(groups, index)?.palette) }} filter={`url(#${glowId})`} />}
      </g>
    </svg>
  );
}

// The progress tile under the mode tabs: a short horizontal read-out (styles.css
// .stroke-progress-tile) with a small picture on the left and, to its right, a title line
// ("Stroke 3 / 12", or a word character's "bāo 🔊 · 3 / 5"), a sub-line (the next stroke's
// recorded name, or the finished accuracy) and the bar for the strokes drawn so far, with a
// tick once the character is finished (the picture then shows the whole character). Inputs: the recorded strokes and groups, `next` (the next undrawn stroke index,
// = strokes.length when done) and `showStroke`. With the Next stroke switch off the picture shows
// the whole hanzi in Trace, and in Recall an empty "?" box so the answer never shows; the
// title keeps the stroke you are on ("1 / 6"); a stroke count is not the answer (the form tiles
// already show each form's total), and the sub-line names the stroke just completed.
// In word practice the tile takes the focused character's place in the strip (`word`): the
// title leads with the character's own single reading and speaker (null when it has several),
// then the count, and `word.label` names the character for screen readers.
// `recall`: the empty box shows "?" (a quiz), rather than staying plain as with Next stroke off.
// `glyph`/`ink` (absent when hidden, e.g. Recall): with Next stroke off in Trace the
// focused tile shows its hanzi like the other strip tiles instead of an empty box.
// `onError`: where a failed reading goes (the header's audio note), so the tile's speaker never
// grows the tile with an inline message.
type SingleReading = { spoken: string; reading: string; onError?: ((message: string | null) => void) | undefined };
// The unified practice card's library facts (the small grid card's content, so one card carries
// both the progress and the character's own record): `meaning` is the recorded translation,
// `rank` its usage label, `position` a word's "Character 2 of 7". `sizers` are the meanings of
// the word's other characters, stacked hidden in the same cell so the card keeps ONE height
// for every character of the word.
type TileFact = { meaning?: string | undefined; rank?: ReactNode; identity?: ReactNode; position?: string | undefined; sizers?: string[] | undefined };
/** "Character 1 of 4": shares the reading line, pushed to its far right (saves the old top row). */
function TilePosition({ fact }: { fact?: TileFact | undefined }) {
  return fact?.position ? <span className="stroke-progress-position">{fact.position}</span> : null;
}
/**
 * Stroke progress as one chunk per recorded stroke: drawn strokes filled, the stroke you are on
 * outlined, the rest empty. Inputs: `done` = strokes drawn so far, `total` = the character's
 * recorded stroke count (unknown → an empty plain track, never a guessed number of chunks).
 */
function StrokeChunks({ done, total, scores = [], onInspect }: { done: number; total: number | undefined; scores?: (number | null)[]; onInspect?: ((index: number) => void) | undefined }) {
  if (!total) return <span className="word-strip-progress" aria-hidden="true"><span/></span>;
  const drawn = Math.max(0, Math.min(done, total));
  return <span className={`word-strip-progress is-chunked${onInspect ? ' is-interactive' : ''}`} aria-hidden={onInspect ? undefined : true} data-done={drawn} data-total={total}>
    {Array.from({ length: total }, (_, i) => {
      const grade = strokeAccuracyGrade(scores[i]);
      const className = `${i < drawn ? 'is-done' : i === drawn ? 'is-current' : ''}${grade ? ` stroke-grade-${grade}` : ''}`;
      const label = `Stroke ${i + 1}${scores[i] != null ? `: ${scores[i]}% accuracy` : i < drawn ? ': shown, not scored' : ': not drawn'}`;
      return onInspect ? <Button key={i} variant="ghost" className={className} aria-label={label} title={label} onClick={() => onInspect(i)}/>
        : <i key={i} className={className}/>;
    })}
  </span>;
}
/** "×2" on a character's picture box when the practised text holds it more than once: Practice
 *  lists each distinct character a single time, so the badge says the list is not missing one. */
function RepeatBadge({ repeat }: { repeat: TileRepeat | undefined }) {
  return repeat ? <span className="tile-repeat-badge" title={repeat.note} aria-hidden="true">×{repeat.count}</span> : null;
}
type TileRepeat = { count: number; note: string };
function repeatNote(count: number, unit: string) {
  return `Appears ${count === 2 ? 'twice' : count === 3 ? 'three times' : `${count} times`} in this ${unit}`;
}
function TileMeaning({ fact }: { fact: TileFact }) {
  if (!fact.meaning && !fact.sizers?.length) return null;
  return <span className="stroke-progress-meaning">
    {fact.meaning && <SmallGridMeaning text={fact.meaning}/>}
    {fact.sizers?.map((text, i) => <span key={i} className="glyph-usage-meaning is-sizer" aria-hidden="true"><MeaningText text={text}/></span>)}
  </span>;
}
type ProgressTileWord = { repeat?: TileRepeat | undefined; fact?: TileFact | undefined; reading: string | null; label: string; glyph?: string | undefined; ink?: string | undefined; hidden?: boolean | undefined; onError?: ((message: string | null) => void) | undefined };
// `hidden` (Recall): the word tile keeps `glyph`, `ink` and identity pills back until the character is
// finished, then reveals the drawn hanzi with its identity colour and reading-row pills — the answer is
// only shown once it has been written from memory.
// `glyph` (single character): the practised character, shown in place of the stroke picture when
// Next stroke is off in Trace, and in Recall only once every stroke is drawn.
// `ink`: the identity ink class of the character practised (styles.css `.card-ink-*`), worn by the
// tile frame so its hover/selected border matches the hanzi's colour; a word tile's own `word.ink`
// wins because that frame shows a different character.
// `reading` (single character): its recorded reading(s) and the glyph to speak, shown on the title
// line before the count ("de 🔊 · 2 / 8") like a word character's tile, so both layouts read alike.
// `scores` / `mistakes`: the per-stroke accuracies and mistake counts of the current round; once
// the character is finished the sub-line shows "92% accuracy (1 mistake)" (the percentage
// coloured by the same grade bands as the status line), or "shown" when nothing was hand-drawn.
// `playing`: while Play animates, the sub-line names the stroke being drawn.
// Fit only this small preview, never the writer: intrinsic status width is independent of
// the fitted thumbnail, so ResizeObserver cannot oscillate between two wrapping layouts.
function useProgressPictureFit(key: string, mayWrap: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tile = ref.current;
    if (!tile || typeof ResizeObserver === 'undefined') return;
    const fit = () => {
      const text = tile.querySelector<HTMLElement>('.stroke-status-text');
      if (mayWrap || !text) {
        tile.style.removeProperty('--practice-fitted-picture');
        tile.classList.remove('has-wide-status');
        return;
      }
      const css = getComputedStyle(tile);
      const maximum = parseFloat(css.getPropertyValue('--practice-progress-picture')) || 104;
      const minimum = parseFloat(css.getPropertyValue('--reference-glyph-box-size')) || 64;
      const available = tile.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - parseFloat(css.columnGap);
      const width = text.getBoundingClientRect().width;
      const size = progressPictureSize(available, width, maximum, minimum);
      const value = `${size}px`;
      if (tile.style.getPropertyValue('--practice-fitted-picture') !== value) tile.style.setProperty('--practice-fitted-picture', value);
      // At genuinely tiny widths the shared decomposition tile is the hard floor; give
      // status the full row rather than shrinking the hanzi further or splitting its text.
      tile.classList.toggle('has-wide-status', available - width < minimum);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(tile);
    let active = true;
    void document.fonts?.ready.then(() => { if (active) fit(); });
    return () => { active = false; observer.disconnect(); };
  }, [key, mayWrap]);
  return ref;
}

function StrokeProgressTile({ strokes, groups, next, showStroke, word, ink, glyph, recall, reading, fact: ownFact, scores = [], mistakes = [], playing = false, onInspect, onReveal }: { onReveal?: (() => void) | undefined; fact?: TileFact | undefined; reading?: SingleReading | undefined; strokes: StrokeInfo[]; groups: PracticeStrokeGroup[]; next: number; showStroke: boolean; word?: ProgressTileWord | undefined; ink?: string | undefined; glyph?: string | undefined; recall?: boolean | undefined; scores?: (number | null)[]; mistakes?: (number | null)[]; playing?: boolean; onInspect?: ((index: number) => void) | undefined }) {
  const glowId = `stroke-glow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const hints = useLessonHints();
  const total = strokes.length;
  const namedStroke = playing || showStroke ? strokes[next] : strokes[next - 1];
  const mayWrap = strokeStatusMayWrap(namedStroke?.pinyin ?? '');
  const tileRef = useProgressPictureFit(`${next}/${total}/${showStroke}/${playing}/${namedStroke?.pinyin ?? ''}`, mayWrap);
  if (!total) return null;
  const fact = word?.fact ?? ownFact;
  const done = next >= total;
  const stroke = strokes[next];
  // Recall reveals the exact character identity pills only after completion, like its hanzi.
  const wordShown = Boolean(word && (!word.hidden || done));
  const wordGlyph = wordShown ? word?.glyph : undefined;
  // A single character with the stroke picture off shows its hanzi in Trace (like an unfocused
  // word tile); Recall keeps the box empty until every stroke is written from memory.
  const singleGlyph = !word && !showStroke && (done || !recall) ? glyph : undefined;
  const tileInk = word ? (wordShown ? word.ink ?? '' : '') : ink ?? '';
  const result = done ? finishedResult(scores, mistakes) : null;
  const status = (showStroke
    ? done ? `All ${total} strokes drawn` : `Next: stroke ${next + 1} of ${total}${stroke?.pinyin ? `, ${stroke.pinyin}` : ''}`
    : `${Math.min(next, total)} of ${total} strokes drawn`) + (result ? `, ${resultLabel(result)}` : '');
  const label = word ? `${word.label}${wordGlyph ? ` ${wordGlyph}` : ''}${word.reading ? ` (${word.reading})` : ''} · ${status}${word.repeat ? ` · ${word.repeat.note}` : ''}` : status;
  // The sub-line names a stroke in every mode (owner's choice): with the Next stroke switch on
  // it names the next stroke; with the switch off it names the stroke just completed ("current:
  // héng"), staying empty until the first stroke is drawn. While Play animates it names the
  // stroke being drawn, including a marked source version or basic fallback when needed.
  const currentStroke = next > 0 ? strokes[next - 1] : undefined;
  const strokeLabel = playing ? stroke?.pinyin ?? ''
    : showStroke ? (stroke?.pinyin ? `next: ${stroke.pinyin}` : '')
    : (currentStroke?.pinyin ? `current: ${currentStroke.pinyin}` : '');
  // Count completed strokes before the recorded stroke name; keep one progress line,
  // while finished rounds retain their accuracy result instead.
  const subLine = result ? <ResultText result={result}/>
    : `${Math.min(next, total)} of ${total} drawn${strokeLabel ? ` · ${strokeLabel}` : ''}`;
  const blank = recall ? <span className="stroke-progress-unknown">?</span> : null;
  const picture = showStroke ? <StrokePicture strokes={strokes} groups={groups} index={next} glowId={glowId}/> : word ? wordGlyph ? <span lang="zh-CN" className="word-strip-glyph">{wordGlyph}</span> : blank : singleGlyph ? <span lang="zh-CN" className="word-strip-glyph">{singleGlyph}</span> : blank;
  const hintGlyph = hints?.enabled && (word ? wordShown : !recall || done) ? (word ? word.glyph : glyph) : undefined;
  // Identity follows the reading/speaker like decomposition; Recall withholds it until done.
  const identity = (word ? wordShown : !recall || done) ? fact?.identity : null;
  return (
    // A tile with a speaker (word character, or a single character's reading) is a group; its read-out is a labelled group (an <img> role
    // would hide that control from screen readers); a single-character tile has no control and
    // stays a plain image read-out.
    <div ref={tileRef} className={`stroke-progress-tile${tileInk ? ` ${tileInk}` : ''}${done ? ' is-done' : ''}${showStroke || wordGlyph || singleGlyph ? '' : ' is-blank'}${word ? ' is-word is-selected' : ''}`} role={word || reading || onInspect ? 'group' : 'img'} aria-label={label} aria-current={word ? 'true' : undefined} title={label}>
      {showStroke && <StrokeGlowFilter id={glowId}/>}
      {/* The picture box is the character's quick-card target whenever the hanzi may be seen
          (Trace, or a finished Recall character); it never navigates away by itself. */}
      {hintGlyph
        ? <HintChar glyph={hintGlyph} className="stroke-progress-picture">{picture}<RepeatBadge repeat={word?.repeat}/></HintChar>
        : <span className="stroke-progress-picture" aria-hidden={onReveal ? undefined : true}>{onReveal ? <RecallRevealTarget multiCharacter={Boolean(word)} onReveal={onReveal}>{picture}<RepeatBadge repeat={word?.repeat}/></RecallRevealTarget> : <>{picture}<RepeatBadge repeat={word?.repeat}/></>}</span>}
      {/* Completion is a direct tile child so wrapping reading/pills cannot move its corner. */}
      {resultHasSuccessTick(result) && <Check className="word-strip-done" aria-hidden="true"/>}
      {/* Word position shares the reading row; no rank on the draw card. */}
      {/* Reading and speaker stay separate from the completed-stroke status below. */}
      {word ? <span className="stroke-progress-head">
        {word.reading && <span className="word-strip-reading">
          <span className="pinyin word-strip-pinyin" aria-hidden="true">{word.reading}</span>
          {word.glyph && <GlyphReadingSpeaker spoken={word.glyph} reading={word.reading} variant="tile" onError={word.onError}/>}
        </span>}
        {identity}<TilePosition fact={fact}/>
      </span> : reading ? <span className="stroke-progress-head">
        <span className="word-strip-reading">{isMultiReading(reading.reading)
          ? <MultiReadingSpeakers spoken={reading.spoken} reading={reading.reading} variant="tile" textClassName="pinyin word-strip-pinyin" onError={reading.onError}/>
          : <><span className="pinyin word-strip-pinyin" aria-hidden="true">{reading.reading}</span><GlyphReadingSpeaker spoken={reading.spoken} reading={reading.reading} variant="tile" onError={reading.onError}/></>}</span>
        {identity}
      </span> : <span className="stroke-progress-head">{identity}</span>}
      {fact && <TileMeaning fact={fact}/>}
      {/* Narrow cards give the selector count its own row instead of squeezing the reading. */}
      {word && <span className="stroke-progress-position-row"><TilePosition fact={fact}/></span>}
      <span className={`stroke-pinyin${!result && !mayWrap ? ' is-short-status' : ''}`} aria-hidden="true">{result ? subLine : <span className={mayWrap ? undefined : 'stroke-status-text'}>{subLine}</span>}</span>
      <StrokeChunks done={next} total={total} scores={scores} onInspect={onInspect}/>
    </div>
  );
}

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
/** The breakdown the Decomposition tab opens: `info` is its source note (shown beside the tab
 *  while it is open, like the Strokes tab's own note) and `body` fills the drawer. */
export type PanelDrawer = { info: ReactNode; body: ReactNode };
export type PracticePanel = '' | 'strokes' | 'decomposition' | 'etymology';
type StrokeSidePanel = { floating: boolean; onFloatingChange: (floating: boolean) => void; onClose: () => void };
type StrokeInspection = { index: number };
function StrokeGuide({ inspection, strokeActivity = 0, side, etymology = null, cardKey, embedded = false, decomposition = null, panel, onPanelChange, locked = false, derivedSource = null, strokes, onPlay, activeStroke, componentIndices = [], scores = [], groups, selectedGroup, onGroupSelect, mapped = false, playing = false, interactive = true, mode = 'watch', outlineSource }: { inspection?: StrokeInspection | null; strokeActivity?: number; decomposition?: PanelDrawer | null; panel: PracticePanel; onPanelChange: (panel: PracticePanel) => void; locked?: boolean; derivedSource?: string | null; outlineSource?: OutlineSource | undefined; selectedGroup: string; onGroupSelect: (id: string) => void; mapped?: boolean; strokes: StrokeInfo[]; onPlay: (index: number) => void; activeStroke: number | null; componentIndices?: number[]; scores?: (number | null)[]; groups: PracticeStrokeGroup[]; playing?: boolean; interactive?: boolean; mode?: PracticeMode; /** Unified record card: the exact etymology request(s) for the Etymology tab (a list = one block per character of a word). */ etymology?: EtymologyRequest | EtymologyRequest[] | null; /** The card's identity, so an Etymology tile link can ask the next card to open on Etymology. */ cardKey?: string | undefined; /** Rendered as the record card's shared drawer (below Details or Practice) rather than inside the writing card. */ embedded?: boolean; /** Record card only: the guide is the side stroke panel (Strokes only, no tabs). The caller mounts it only while it is shown; `floating` lays it over the writing square instead of its own column, and `onClose` hides it. */ side?: StrokeSidePanel | undefined }) {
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
/** One character's tracing/recall progress inside a word: the next undrawn stroke, the
 *  scores and status line, and the mode they were drawn in. Reported by WritingPractice
 *  (onProgress) and handed back (savedProgress) so switching characters keeps each one. */
export type PracticeProgress = { character: string; mode: PracticeMode; start: number; total: number; scores: (number | null)[]; mistakes: (number | null)[]; prefix: number; message: string };
// `strip` renders under the mode tabs (word practice's character strip); it is called with the
// live progress tile renderer (null while loading) so the focused character's tile is that tile. `savedProgress`
// re-arms the quiz where an earlier visit to this character stopped (same mode only);
// `onProgress` reports every change so the strip can show per-character progress. `progressInk`
// is the practised glyph's identity ink (styles.css `.card-ink-*`), worn by the standalone
// progress tile's frame so its border matches the hanzi's colour (held back in Recall until the character is finished).
// `onResetAll` is word practice only (more than one character): the button clears every
// character's stored progress and increments `resetSignal`; every mounted writer then re-arms.
export function WritingPractice({ inferredQuery, view, etymology = null, cardKey, decomposition = null, character, onStrokeCount, component, radicalSelection, mode: selectedMode, onModeChange, enrichment, singleGroup = false, groupingSource = DEFAULT_GROUPING_SOURCE, strip, savedProgress, onProgress, progressInk, reading, fact, onResetAll, resetSignal = 0, characterNav, panel: panelOverride, onPanelChange }: { inferredQuery?: InferredOrderQuery | undefined; decomposition?: PanelDrawer | null; fact?: TileFact | undefined; reading?: SingleReading | undefined; enrichment?: CharacterEnrichment | null; singleGroup?: boolean; groupingSource?: string; mode?: PracticeMode | undefined; onModeChange?: ((mode: PracticeMode) => void) | undefined; character: string; onStrokeCount?: (count: number) => void; component?: ComponentOccurrence | null; radicalSelection?: RadicalForm | undefined; strip?: ((focusTile: ((word: ProgressTileWord) => ReactNode) | null) => ReactNode) | undefined; savedProgress?: PracticeProgress | undefined; onProgress?: ((progress: PracticeProgress) => void) | undefined; progressInk?: string | undefined; onResetAll?: (() => void) | undefined; resetSignal?: number | undefined; characterNav?: { hasPrev: boolean; hasNext: boolean; onPrev: () => void; onNext: () => void } | undefined; /** Unified record card: which face is shown. The writer stays mounted on Details (hidden) so the shared Strokes drawer keeps its recorded strokes and progress survives a Details ↔ Practice switch. Absent = the standalone practice window. */ view?: CardView | undefined; etymology?: EtymologyRequest | EtymologyRequest[] | null; cardKey?: string | undefined; /** Optional shared drawer state: a word's character positions use one selection so changing focus keeps the same tab open. */ panel?: PracticePanel | undefined; onPanelChange?: ((panel: PracticePanel) => void) | undefined }) {
  const { theme, preferences, setPreferences } = useWorkspace();
  const { celebrate, effect: celebration } = usePerfectCelebration(preferences.confetti !== false);
  const [localMode, setLocalMode] = useState<PracticeMode>('trace');
  const mode = selectedMode ?? localMode;
  const changeMode = (next: PracticeMode) => { setLocalMode(next); onModeChange?.(next); };
  const practiceRoot = useRef<HTMLElement | null>(null);
  const target = useRef<HTMLDivElement>(null);
  // The drawing square fills the card width (aligned with the tabs and buttons).
  // Hanzi Writer maps touches in real pixels, so the writer is created at the
  // measured size (padding scaled from the 300px design) instead of being
  // CSS-stretched; overlays keep their 300-unit viewBox and scale with it.
  const board = useRef<HTMLDivElement>(null);
  const [boardSize, setBoardSize] = useState(300);
  // Resize handle: dragging only changes the CSS width (no writer rebuild per
  // frame); on release the size is saved as a preference and measured once,
  // which recreates the writer at the new size. Reset preferences restores 380px.
  const resizing = useRef(false);
  const canvasSize = practiceCanvasSize(preferences.practiceCanvasSize);
  const startResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const node = board.current; if (!node) return;
    event.preventDefault();
    resizing.current = true;
    // While dragging, the square is quiet: Play pauses (Resume continues in place
    // if the size ends up unchanged) and speech/recordings stop. The drawing follows
    // the drag live: Hanzi Writer's SVG has no viewBox (its paths are in pixels of the
    // size it was built at), so we give it one matching that build size; the SVG is
    // already CSS-stretched to the square, so the character, drawn strokes and the
    // 300-unit overlays all scale together each frame without a writer rebuild.
    if (playing && !stepMode) pause();
    stopAllAudio();
    const drawing = target.current?.querySelector('svg');
    if (drawing && !drawing.hasAttribute('viewBox')) {
      const w = Number(drawing.getAttribute('width')) || boardSize, h = Number(drawing.getAttribute('height')) || boardSize;
      drawing.setAttribute('viewBox', `0 0 ${w} ${h}`);
    }
    node.classList.add('is-resizing');
    const startX = event.clientX, startY = event.clientY, start = node.clientWidth;
    const max = node.parentElement?.clientWidth ?? start;
    const min = practiceCanvasMinimum(max);
    let size = start;
    const move = (e: PointerEvent) => {
      size = Math.min(max, Math.max(min, start + Math.max(e.clientX - startX, e.clientY - startY)));
      node.style.setProperty('--writer-size', `${size}px`);
    };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      resizing.current = false;
      node.classList.remove('is-resizing');
      setPreferences({ ...preferences, practiceCanvasSize: Math.round(size) });
      requestAnimationFrame(() => { const w = Math.round(node.clientWidth); if (w > 0) setBoardSize(w); });
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  const resetSize = () => { const { practiceCanvasSize: _drop, ...rest } = preferences; setPreferences(rest); };
  useLayoutEffect(() => {
    const node = board.current; if (!node) return;
    // Share the rendered square width with the collapsed progress card without React updates
    // or feeding the card's width back into canvas sizing (which would oscillate at maximum).
    const syncCardWidth = () => node.closest<HTMLElement>('.practice-body')?.style.setProperty('--practice-canvas-width', `${node.getBoundingClientRect().width}px`);
    const commit = () => { if (resizing.current) return; const w = Math.round(node.clientWidth); if (w > 0) setBoardSize(prev => Math.abs(prev - w) > 2 ? w : prev); };
    syncCardWidth();
    commit();
    if (typeof ResizeObserver === 'undefined') return;
    // A square that fills its column changes width on every frame while the card itself is
    // being resized. Rebuilding the writer for each of those widths made the square flash
    // between the drawing and its loading state, so the rebuild waits until the width has
    // settled. Meanwhile the existing drawing is stretched with a viewBox of its build size,
    // exactly as the square's own resize grip does.
    let settle: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      syncCardWidth();
      if (resizing.current) return;
      const drawing = target.current?.querySelector('svg');
      if (drawing && !drawing.hasAttribute('viewBox')) {
        const w = Number(drawing.getAttribute('width')), h = Number(drawing.getAttribute('height'));
        if (w > 0 && h > 0) drawing.setAttribute('viewBox', `0 0 ${w} ${h}`);
      }
      clearTimeout(settle); settle = setTimeout(commit, 220);
    };
    const observer = new ResizeObserver(measure); observer.observe(node);
    return () => { clearTimeout(settle); observer.disconnect(); };
  }, []);
  const writer = useRef<HanziWriter | null>(null);
  const animationRun = useRef(0);
  // Replacement/reset/quiz starts invalidate old completion callbacks. Native
  // Pause/Resume deliberately retain this token to continue the existing run.
  const [ready, setReady] = useState(false);
  // Counts finished writer builds. A rebuild can resolve so fast that ready's false→true
  // flip is batched away, so the mode effect keys on this to re-arm every new writer.
  const [writerBuild, setWriterBuild] = useState(0);
  const [messageText, setMessageText] = useState('Loading stroke order…');
  // The finished round's accuracy band, colouring the completion word ("Perfect!" / "Complete.")
  // like the tile's score; every other status message clears it.
  const [messageGrade, setMessageGrade] = useState<AccuracyGrade | null>(null);
  const setMessage = (text: string, grade: AccuracyGrade | null = null) => { setMessageText(text); setMessageGrade(grade); };
  const message = messageText;
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  // Arrow preference is remembered; Recall never shows them (guides must not leak into recall).
  const [arrowsPref, setArrows] = useRememberedFlag('tutor-stroke-arrows', false);
  // "Next stroke" switch: the progress tile's picture of the stroke to draw next. Remembered, off
  // on a first visit like the other switches, and never shown in Recall (it would be the answer).
  const [nextPref, setNextPref] = useRememberedFlag('tutor-stroke-next-preview', false);
  // Record card: the stroke tiles are a side panel shown with Next stroke. Remembered: floating
  // over the square, or (default) pinned in its own column beside it.
  const [panelFloating, setPanelFloating] = useRememberedFlag('tutor-stroke-panel-floating', false);
  // The panel's own open state. The Next stroke switch moves it along (on shows the panel, off
  // hides it), but the panel's edge tab and its arrow open and close it alone, as a glimpse of
  // the coming strokes that leaves the switch and the progress tile's picture untouched.
  const [sidePanelOpen, setSidePanelOpen] = useRememberedFlag('tutor-stroke-panel-open', false);
  const toggleNext = () => { const next = !nextPref; setNextPref(next); setSidePanelOpen(next); };
  // One remembered open drawer choice across Watch/Trace/Recall. Recall temporarily collapses
  // until the round is finished or revealed, without erasing that choice.
  const [panelPref, setPanelPref] = useRememberedChoice<PracticePanel>('tutor-practice-panel', '', ['', 'strokes', 'decomposition', 'etymology']);
  // Explicitly revealed Recall answers are scoped to this exact character; a fresh quiz relocks.
  const [recallReveal, setRecallReveal] = useState('');
  // A grid/quick-card Trace or Recall action lands here with Practice already selected.
  // Scroll once after the detail window's own mount effects; ordinary Usage → Practice tab
  // switches keep their position. Trace opens Strokes even if the remembered drawer was closed;
  // Recall keeps that choice but collapses the drawer until finish or Reveal.
  const practiceEntry = useRef(view === 'practice');
  const openStrokesOnEntry = useRef(view === 'practice' && mode !== 'recall');
  useEffect(() => {
    if (openStrokesOnEntry.current && panelOverride === undefined) setPanelPref('strokes');
    // On a record card the stroke tiles follow Next stroke, so a direct Trace entry switches it on.
    if (openStrokesOnEntry.current) { setNextPref(true); setSidePanelOpen(true); }
    if (!practiceEntry.current) return;
    let frame = 0;
    const align = () => {
      if (!practiceEntry.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!practiceEntry.current) return;
        alignDetailSection(practiceRoot.current);
      });
    };
    align();
    // Rank/script facts and the drawer can settle after the first paint, changing how far the
    // writer sits below the detail header. Re-align on those size changes, briefly; any manual
    // scroll ends the entry adjustment immediately so the window never follows the learner.
    const body = practiceRoot.current?.closest('.detail-sheet-body');
    const content = body?.firstElementChild;
    const observer = typeof ResizeObserver !== 'undefined' && content ? new ResizeObserver(align) : null;
    if (content) observer?.observe(content);
    const stop = () => { observer?.disconnect(); clearTimeout(timer); };
    const timer = setTimeout(stop, 2000);
    body?.addEventListener('wheel', stop, { passive: true });
    body?.addEventListener('touchstart', stop, { passive: true });
    return () => {
      stop();
      cancelAnimationFrame(frame);
      body?.removeEventListener('wheel', stop);
      body?.removeEventListener('touchstart', stop);
    };
  }, []); // Entry-only behavior: mode/tab changes must not scroll or reopen the drawer.
  useEffect(() => {
    if (view === undefined || view === 'practice') return;
    practiceEntry.current = false;
  }, [view]);
  const arrows = arrowsPref && mode !== 'recall';
  const [medians, setMedians] = useState<MedianPoint[][]>([]);
  // Non-Hanzi-Writer outline provenance (reviewed supplementary source), shown in the Strokes (i).
  const [outlineSource, setOutlineSource] = useState<OutlineSource | undefined>();
  const [inferredOrder, setInferredOrder] = useState<InferredStrokeOrder | null>(null);
  // Set when the shown names are a derived (assembled, unverified) sequence; names its source.
  const [derivedSource, setDerivedSource] = useState<string | null>(null);
  // Animation speed is chosen in Preferences (default 0.5×) and read live here.
  const speed = strokeSpeed(preferences.animationSpeed);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  // Per-mode handwriting strictness (Hanzi Writer leniency) from Preferences.
  const strictness = leniency(mode === 'recall' ? preferences.recallLeniency : preferences.traceLeniency);
  const [groupSelection, setGroupSelection] = useState({ character, id: '' });
  const selectedGroup = groupSelection.character === character ? groupSelection.id : '';
  const [retry, setRetry] = useState(0);
  const [strokes, setStrokes] = useState<StrokeInfo[]>([]);
  const [activeStroke, setActiveStroke] = useState<number | null>(null);
  const [strokeActivity, setStrokeActivity] = useState(0);
  const [scores, setScores] = useState<(number | null)[]>([]);
  // Mistakes made on each hand-drawn stroke (null when shown/clicked), kept beside `scores` so a
  // finished tile can say "(1 mistake)" exactly instead of working it back from a percentage.
  const [mistakes, setMistakes] = useState<(number | null)[]>([]);
  // A shown prefix is completed visually, but is not a scored learner answer.
  // Keep it separate from the next stroke index used by direction arrows.
  const [tracePrefix, setTracePrefix] = useState(0);
  // Step-by-step playback: which stroke the next Step press draws, and whether
  // each stroke's Chinese name is spoken aloud.
  const [stepIndex, setStepIndex] = useState(0);
  // Retain the next undrawn stroke when switching from Step to full playback.
  const [stepMode, setStepMode] = useState(false);
  // Stroke-name speech stays silent until the listener asks for it; the
  // preference is remembered across visits (muted on first load).
  const [muted, setMuted] = useState(true);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const mutedLoaded = useRef(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem('tutor-stroke-audio');
      if (saved !== null) setMuted(saved === 'muted');
    } catch { /* storage may be unavailable */ }
    mutedLoaded.current = true;
  }, []);
  // Save only after the stored value has been applied: on mount the save effect used to run
  // in the same commit as the load (still holding the initial `true`) and overwrote it.
  const savedMuted = useRef<boolean | null>(null);
  useEffect(() => {
    if (!mutedLoaded.current) return;
    if (savedMuted.current === null) { savedMuted.current = muted; const stored = (() => { try { return localStorage.getItem('tutor-stroke-audio'); } catch { return null; } })(); if (stored !== null && (stored === 'muted') !== muted) return; }
    savedMuted.current = muted;
    try { localStorage.setItem('tutor-stroke-audio', muted ? 'muted' : 'unmuted'); } catch { /* ignore */ }
  }, [muted]);
  // Progress carried across a same-character writer rebuild (see the build effect).
  const lastBuild = useRef('');
  const restoreRef = useRef<{ start: number; scores: (number | null)[]; mistakes: (number | null)[]; prefix: number; message: string; mode: PracticeMode } | null>(null);
  // The character the live writer was built for; progress is reported only for it, so a
  // render that already carries a new character never files the old one's scores under it.
  const builtFor = useRef('');
  // Each mapped group also carries its place in the recorded breakdown, so its heading can
  // name a look-alike part by the owning character's declared radical (王 in 理 → 玉 yù).
  const breakdownRoot = catalog.trees[character];
  const groups = practiceStrokeGroups(character, strokes.length, enrichment, singleGroup, groupingSource)
    .map(group => group.path && breakdownRoot ? { ...group, ...occurrenceContext(breakdownRoot, character, group.path) } : group);
  const groupRef = useRef(groups);
  groupRef.current = groups;
  const paintStrokes = () => {
    const groups = target.current?.querySelectorAll('svg > g > g');
    groups?.[1]?.querySelectorAll('path').forEach((path, i) => { (path as SVGPathElement).style.stroke = componentInk(strokeGroupAt(groupRef.current, i)?.palette); });
  };
  useEffect(() => { if (ready) paintStrokes(); }, [ready, enrichment, groupingSource, singleGroup, strokes.length]);
  useEffect(() => {
    let active = true;
    // A rebuild of the same character (new square size after a resize drag, or a theme
    // change) keeps the learner's tracing/recall progress: remember the next undrawn
    // stroke, the scores and the status line so the mode effect can re-arm the quiz there
    // (the native quizStartStrokeNum redraws exactly that prefix). A new character, form
    // or retry starts fresh.
    const buildKey = `${character}|${radicalSelection?.key ?? ''}|${retry}`;
    restoreRef.current = buildKey === lastBuild.current && ready && mode !== 'watch' && tracePos.current > 0
      ? { start: tracePos.current, scores, mistakes, prefix: tracePrefix, message, mode }
      : null;
    // A character revisited inside a word resumes where its earlier visit stopped.
    if (!restoreRef.current && savedProgress && savedProgress.character === character && savedProgress.start > 0 && savedProgress.mode !== 'watch')
      restoreRef.current = { start: savedProgress.start, scores: savedProgress.scores, mistakes: savedProgress.mistakes, prefix: savedProgress.prefix, message: savedProgress.message, mode: savedProgress.mode };
    // Show the resumed position from the writer's first ready frame: otherwise the tile paints
    // "1 / N" with an empty bar and then sweeps up to the restored stroke.
    tracePos.current = restoreRef.current && restoreRef.current.mode === mode ? restoreRef.current.start : 0;
    builtFor.current = '';
    lastBuild.current = buildKey;
    animationRun.current += 1;
    setReady(false); setPlaying(false); setPaused(false); setMessage('Loading stroke order…');
    setStrokes([]); setMedians([]); setActiveStroke(null); setInferredOrder(null);
    if (target.current) target.current.innerHTML = '';
    // Optional name loading must never delay the drawn paths/basic labels. A
    // failed name chunk or slow sidecar keeps the fallback and playback usable.
    const namesPromise = strokeNames(character, radicalSelection).catch(() => null);
    Promise.all([import('hanzi-writer'), loadPracticeGeometry(character, inferredQuery)]).then(([{ default: Writer }, { data, source, inferredOrder: derived }]) => {
      // The active guard prevents a previous character's load from taking over.
      if (!active || !target.current) return;
      setInferredOrder(derived ?? null);
      const applyNames = (names: StrokeName[] | null) => {
        if (!active) return;
        if (derived) {
          // Sequence names belong to these exact selected paths. Missing names retain
          // the shared explicitly estimated geometry label, never a foreign sequence.
          setDerivedSource(null);
          setStrokes(strokeLabelsForGeometry(data, null).map((stroke, index) => {
            const name = derived.sequence[index]?.name;
            const speech = libraryEntries('Strokes').map(strokeSpeech).find(item => item.name === name && item.reading);
            return name && speech?.reading ? { ...stroke, name, pinyin: speech.reading, estimated: false, source: derived.sourceDerivation ? 'Source-attested inferred form' : 'Derived from character occurrences' } : stroke;
          }));
          return;
        }
        const exact = radicalStrokes(character, radicalSelection);
        // Recorded and ambiguous records carry the source's exact names (ambiguous ones keep
        // their recorded alternatives, e.g. 心's 斜钩 / 卧钩); derived ones show too but are
        // labelled unverified in the Strokes heading. Unrecorded and count-mismatched sequences
        // fail closed at the source layer; the display supplies a marked basic
        // estimate for any stroke still missing a usable name.
        const exactNames = exact ? practiceStrokeNames(exact, data.strokes.length) : null;
        // Source name for the heading's label, or null when the names are recorded (or absent).
        setDerivedSource(exactNames?.derived ? exact?.source ?? 'the stroke source' : null);
        // Only a genuinely unrecorded exact form can take the complementary table.
        // Reject a whole mismatched sequence; never shift labels onto other paths.
        const preferredNames: StrokeName[] | null = exact ? exactNames?.strokes ?? (exact.status === 'unrecorded' ? names : null) : names;
        setStrokes(strokeLabelsForGeometry(data, preferredNames));
      };
      applyNames(null);
      void namesPromise.then(applyNames);
      setMedians(data.medians as MedianPoint[][]);
      setOutlineSource(source);
      onStrokeCount?.(data.strokes.length);
      const style = getComputedStyle(document.documentElement);
      const ink = style.getPropertyValue('--primary').trim();
      const color = document.createElement('canvas').getContext('2d');
      if (color) color.fillStyle = ink;
      if (color) color.fillRect(0, 0, 1, 1);
      const pixel = color?.getImageData(0, 0, 1, 1).data;
      const inkHex = pixel ? `#${Array.from(pixel).slice(0, 3).map(channel => channel.toString(16).padStart(2, '0')).join('')}` : undefined;
      if (color) { color.fillStyle = style.getPropertyValue('--writer-outline').trim(); color.fillRect(0, 0, 1, 1); }
      const outlinePixel = color?.getImageData(0, 0, 1, 1).data;
      const outlineHex = outlinePixel ? `#${Array.from(outlinePixel).slice(0, 3).map(channel => channel.toString(16).padStart(2, '0')).join('')}` : undefined;
      const instance = Writer.create(target.current, character, { width: boardSize, height: boardSize, padding: Math.round(22 * boardSize / 300), showCharacter: mode === 'watch', showOutline: practiceModeOptions(mode).showOutline, charDataLoader: (_glyph, onLoad) => { onLoad(data); }, ...(inkHex ? { strokeColor: inkHex, drawingColor: inkHex, radicalColor: inkHex } : {}), ...(outlineHex ? { outlineColor: outlineHex } : {}), strokeAnimationSpeed: speedRef.current, delayBetweenStrokes: 240, onLoadCharDataSuccess: () => { if (active) { builtFor.current = character; setReady(true); setWriterBuild(n => n + 1); setScores([]); setMistakes([]); requestAnimationFrame(paintStrokes); setMessage(''); } }, onLoadCharDataError: () => { if (active) setMessage('Stroke data couldn’t load. Please try again.'); } });
      writer.current = instance;
      // Capture phase on the container runs before Hanzi Writer's own svg
      // mousedown/touchstart listeners, so re-arming here lets this very drag
      // begin the fresh round.
      const el = target.current;
      // Drawing must always be possible: after a finished round start fresh;
      // if no quiz is listening (Play running/paused or a cancelled run),
      // stop the animation and arm the quiz at the next undrawn stroke.
      const rearmOnDrag = () => {
        setStrokeActivity(n => n + 1);
        if (needsRearm.current) { quizRef.current(0); return; }
        const live = writer.current as unknown as { _quiz?: unknown } | null;
        if (live && !live._quiz) quizRef.current(tracePos.current < strokesRef.current ? tracePos.current : 0);
      };
      el.addEventListener('mousedown', rearmOnDrag, true);
      el.addEventListener('touchstart', rearmOnDrag, true);
      cleanupRearm = () => { el.removeEventListener('mousedown', rearmOnDrag, true); el.removeEventListener('touchstart', rearmOnDrag, true); };
    }).catch((err) => {
      if (!active) return;
      // A glyph with no recorded outline fails closed with an explanation (no retry, no look-alike outline).
      if (err instanceof StrokeDataUnavailable) { setMessage('No handwriting outline is recorded for this form yet.'); return; }
      console.error('writer load failed', err); setMessage('Writing practice couldn’t load. Please try again.');
    });
    return () => { active = false; animationRun.current += 1; cleanupRearm?.(); cleanupRearm = null; writer.current?.cancelQuiz(); writer.current = null; };
  }, [character, retry, theme, radicalSelection?.key, boardSize, inferredQuery?.recordId, inferredQuery?.family, inferredQuery?.formKey]);
  // Hanzi Writer has no public speed setter; update the live options before each run.
  const applySpeed = (instance: HanziWriter) => { (instance as unknown as { _options: { strokeAnimationSpeed: number } })._options.strokeAnimationSpeed = speedRef.current; };
  // One wording for "which stroke is happening now", shared by full playback and single-stroke playback.
  const strokeMessage = (i: number) => `Stroke ${i + 1} of ${strokes.length}: ${strokes[i]?.pinyin ?? ''} — ${strokes[i]?.direction ?? ''}`;
  // Watch offers Step for the next stroke; Trace and Recall have no Step, so
  // they point back to Reset instead of naming a control that is not there.
  const afterDrawMessage = (drawnTo: number) => drawnTo + 1 >= strokes.length
    ? 'All strokes drawn. Press Reset to start over.'
    : mode === 'watch'
      ? `Drawn through stroke ${drawnTo + 1}. Press Step for stroke ${drawnTo + 2}.`
      : `Drawn through stroke ${drawnTo + 1}. Press Reset to practise the whole character.`;
  const play = () => {
    const instance = writer.current; if (!instance) return;
    // Trace pauses only between strokes and re-arms tracing at the next stroke,
    // so Resume is simply a fresh Play from that position (no native resume).
    if (paused && mode !== 'trace') {
      applySpeed(instance); setPaused(false); setPlaying(true); pausedNow.current = false;
      if (activeStroke !== null) setMessage(strokeMessage(activeStroke));
      // Paused between strokes (animation done, waiting on speech or the pause):
      // continue with the queued next stroke instead of resuming a finished animation.
      const next = pendingNext.current; pendingNext.current = null;
      if (next) next(); else void instance.resumeAnimation();
      return;
    }
    pausedNow.current = false; pendingNext.current = null; pauseAfterStroke.current = false; setPausing(false);
    // Trace continues from the clicked/drawn position (restarting once everything is drawn).
    const tracePlay = mode === 'trace';
    const start = tracePlay ? (tracePos.current < strokes.length ? tracePos.current : 0) : stepMode ? stepIndex : 0;
    // Continue after the completed Step prefix; hiding the whole character here
    // would erase that prefix and visually restart already completed strokes.
    const run = ++animationRun.current;
    applySpeed(instance);
    instance.cancelQuiz(); setPaused(false); setPlaying(true); setActiveStroke(null); setScores([]); setMistakes([]); setStepIndex(0); setStepMode(false); setMessage('Follow each stroke in order.');
    // Trace Play marks already-drawn strokes like hand tracing does: cards before
    // the current stroke are highlighted, the current one is the active card.
    if (tracePlay) setTracePrefix(start);
    // Draw stroke-by-stroke so the guide below can highlight the stroke being drawn.
    if (start === 0) instance.hideCharacter();
    const step = (i: number) => {
      if (animationRun.current !== run) return;
      if (i >= strokes.length) {
        setPlaying(false); setPaused(false); setActiveStroke(null);
        // Trace keeps the finished drawing; the next drag starts a fresh round.
        if (tracePlay) { quiz(strokes.length); setMessage('All strokes played. Draw to trace it yourself.'); return; }
        setMessage('Your turn. Ready to write it from memory?'); return;
      }
      setActiveStroke(i);
      setMessage(strokeMessage(i));
      // Keep the trace position in step with playback so a drag mid-run (or
      // after Pause) continues from here rather than starting over.
      if (tracePlay) { tracePos.current = i; setTracePrefix(i); }
      // Play strokes speaks each stroke name too when stroke audio is on.
      // The next stroke starts only after both this stroke's animation and its
      // spoken name have finished, so names never get cut off or pile up.
      let animDone = false;
      let speechDone = true;
      const advance = () => {
        if (animationRun.current !== run || !animDone) return;
        // Trace Pause lands once this stroke has finished drawing: arm tracing at
        // the next stroke (the drawn prefix stays) and offer Resume.
        if (tracePlay && pauseAfterStroke.current && i + 1 < strokes.length) {
          pauseAfterStroke.current = false; setPausing(false);
          quiz(i + 1); setPaused(true);
          setMessage(`Paused after stroke ${i + 1} of ${strokes.length}. Trace stroke ${i + 2} or press Resume.`);
          return;
        }
        if (!speechDone) return;
        if (pausedNow.current) { pendingNext.current = () => step(i + 1); return; }
        step(i + 1);
      };
      if (speakStrokeName(i, () => { speechDone = true; advance(); })) speechDone = false;
      instance.animateStroke(i, { onComplete: () => { animDone = true; advance(); } });
    };
    step(start);
  };
  const pause = () => {
    if (!writer.current) return;
    if (mode === 'trace') {
      // Finish the stroke being drawn, then pause (handled in Play's advance).
      if (activeStroke === null || activeStroke + 1 >= strokes.length) return;
      pauseAfterStroke.current = true; setPausing(true);
      setMessage(`Pausing after stroke ${activeStroke + 1}…`);
      return;
    }
    void writer.current.pauseAnimation(); setPlaying(false); setPaused(true); pausedNow.current = true;
    setMessage(`Paused. ${activeStroke !== null ? strokeMessage(activeStroke) : ''}`);
  };
  const reset = () => {
    animationRun.current += 1; writer.current?.cancelQuiz(); if (mode === 'watch') void writer.current?.showCharacter(); else void writer.current?.hideCharacter();
    setPlaying(false); setPaused(false); setActiveStroke(null); setScores([]); setMistakes([]); setStepIndex(0); setStepMode(false); setMessage('Ready for a fresh start.');
    if (mode !== 'watch') quiz();
  };
  // A completed round keeps the finished drawing and scores on screen; the
  // square only erases and re-arms when the learner starts dragging the first
  // stroke of a new round (see the pointerdown capture listener below).
  // Play-run pause bookkeeping: pausedNow mirrors the pause for async callbacks;
  // pendingNext holds the next stroke when a pause lands between strokes.
  const pausedNow = useRef(false);
  const pendingNext = useRef<(() => void) | null>(null);
  // Trace Pause request: honoured when the current stroke finishes drawing.
  const pauseAfterStroke = useRef(false);
  const [pausing, setPausing] = useState(false);
  const needsRearm = useRef(false);
  // Trace: next undrawn stroke (clicked prefix or hand-drawn), so Play continues from there.
  const tracePos = useRef(0);
  let cleanupRearm: (() => void) | null = null;
  const quizRef = useRef<(start?: number) => void>(() => {});
  const strokesRef = useRef(0);
  strokesRef.current = strokes.length;
  // Native quizStartStrokeNum displays the exact completed prefix and validates
  // only the remaining strokes; displayed strokes deliberately keep null scores.
  // `restored` (after a same-character rebuild) keeps the earlier scores, shown-prefix
  // marker and status line instead of treating the redrawn prefix as clicked/unscored.
  const quiz = (startStroke = 0, restored?: { scores: (number | null)[]; mistakes: (number | null)[]; prefix: number; message: string }) => {
    const instance = writer.current;
    if (!instance) return;
    // A new Recall attempt (including Reset and draw-again) hides a manually revealed answer.
    if (mode === 'recall' && startStroke === 0) setRecallReveal('');
    tracePos.current = startStroke;
    const run = ++animationRun.current;
    instance.cancelQuiz();
    setPlaying(false); setPaused(false); setActiveStroke(startStroke < strokes.length ? startStroke : null); // includes stroke 1, so a fresh round shows only its arrow
    setStepIndex(0); setStepMode(false); needsRearm.current = false; pauseAfterStroke.current = false; setPausing(false);
    setScores(strokes.map((_, i) => restored?.scores[i] ?? null));
    setMistakes(strokes.map((_, i) => restored?.mistakes[i] ?? null));
    setTracePrefix(mode === 'trace' ? restored ? restored.prefix : startStroke : 0);
    // A restored round counts as a whole attempt when nothing was skipped by clicking.
    const wholeAttempt = startStroke === 0 || (restored !== undefined && restored.prefix === 0);
    if (startStroke >= strokes.length) {
      // No out-of-range quiz: keep the full drawing until Reset or a new drag.
      setActiveStroke(null); needsRearm.current = true;
      void instance.showCharacter({ duration: 0 });
      setMessage(restored ? restored.message : 'All strokes shown. Draw again to start over.');
      return;
    }
    setMessage(restored ? restored.message : startStroke ? `Continue tracing from stroke ${startStroke + 1} of ${strokes.length}.` : 'Draw the character in the square.');
    let completionHandled = false;
    instance.quiz({ ...practiceModeOptions(mode), leniency: strictness, quizStartStrokeNum: startStroke,
      onMistake: () => { if (animationRun.current === run) setMessage(mode === 'recall' ? 'Try that stroke again.' : 'Keep going — follow the highlighted stroke.'); },
      onCorrectStroke: ({ strokeNum, mistakesOnStroke }) => {
        if (animationRun.current !== run) return;
        speakStrokeName(strokeNum);
        tracePos.current = strokeNum + 1;
        const score = strokeScore(mistakesOnStroke, mode);
        setScores(prev => { const next = [...prev]; next[strokeNum] = score; return next; });
        setMistakes(prev => { const next = [...prev]; next[strokeNum] = mistakesOnStroke; return next; });
        setActiveStroke(strokeNum + 1 < strokes.length ? strokeNum + 1 : null);
        setMessage(`Stroke ${strokeNum + 1}: ${score}% accuracy.`);
      },
      onComplete: ({ totalMistakes }) => {
        if (animationRun.current !== run || completionHandled) return;
        completionHandled = true;
        // Celebrate a whole-character attempt only; a clicked completed prefix
        // followed by a perfect suffix is not a fully drawn hanzi.
        if (wholeAttempt && totalMistakes === 0 && (startStroke === 0 || restored?.scores.slice(0, startStroke).every(score => score === 100))) celebrate(100);
        needsRearm.current = true;
        setScores(prev => {
          const total = characterScore(prev);
          // The accuracy itself is shown on the progress tile (it stays there after moving on to
          // another character); the line under the square is one word plus what to do next.
          // "Perfect!" needs a whole hand-drawn attempt; a round that began after clicked
          // strokes is only "Complete.", since part of it was not drawn.
          setMessage(`${completionWord(wholeAttempt ? total : null)} Draw again to start over.`, total === null ? null : accuracyGrade(total));
          return prev;
        });
      },
    });
  };
  quizRef.current = quiz;
  const lastResetSignal = useRef(resetSignal);
  useEffect(() => {
    if (resetSignal === lastResetSignal.current) return;
    lastResetSignal.current = resetSignal;
    // The parent increments this once for Reset all. Every mounted word writer,
    // including a hidden completed one, must clear its live drawing and re-arm.
    reset();
  }, [resetSignal]);
  // Tapping a stroke tile jumps straight to that step: earlier strokes appear
  // instantly (played at max speed) and only the selected stroke animates.
  // Trace tiles use the native quiz offset instead of playback. Recall stays inert.
  const playStroke = (index: number) => {
    const instance = writer.current; if (!instance || !strokes.length) return;
    if (mode === 'recall') return;
    setGroupSelection({ character, id: '' });
    if (mode === 'trace') { quiz(index + 1); return; }
    const run = ++animationRun.current;
    applySpeed(instance);
    instance.cancelQuiz(); setPlaying(true); setPaused(false); setStepMode(true);
    const start = stepMode && index >= stepIndex ? stepIndex : 0;
    if (start === 0) instance.hideCharacter();
    setActiveStroke(index);
    setMessage(strokeMessage(index));
    speakStrokeName(index);
    const setRawSpeed = (value: number) => { (instance as unknown as { _options: { strokeAnimationSpeed: number } })._options.strokeAnimationSpeed = value; };
    const restoreSpeed = () => setRawSpeed(speedRef.current);
    let i = start;
    const drawNext = () => {
      if (animationRun.current !== run) { restoreSpeed(); return; }
      if (i >= index) {
        restoreSpeed();
        instance.animateStroke(index, { onComplete: () => {
          if (animationRun.current !== run) return;
          setPlaying(false); setPaused(false); setActiveStroke(null); setStepIndex(index + 1);
          setMessage(afterDrawMessage(index));
        } });
        return;
      }
      setRawSpeed(200);
      instance.animateStroke(i, { onComplete: () => { if (animationRun.current !== run) return; i += 1; drawNext(); } });
    };
    drawNext();
  };
  // Practice matches and Step playback share stroke-name speech and the live mute setting.
  // Each Step press draws one stroke; after the last stroke it starts over.
  // Returns true when speech actually started, in which case onEnd will fire later.
  const speakStrokeName = (i: number, onEnd?: () => void) => {
    if (mutedRef.current || !strokes[i]?.name) return false;
    return (onEnd ? speakTts(strokes[i].name, undefined, onEnd) : speakTts(strokes[i].name))?.ok === true;
  };
  const step = () => {
    const instance = writer.current; if (!instance || !strokes.length || playing) return;
    // A component highlight is a viewing aid, not a playback position: pressing
    // Step hands control back to the stroke sequence, so the highlight clears
    // first and the next stroke draws — the following group's first stroke, or
    // stroke one again once the last group has been revealed.
    if (selectedGroup) setGroupSelection({ character, id: '' });
    const i = nextStepIndex(stepIndex, strokes.length);
    const run = ++animationRun.current;
    applySpeed(instance);
    instance.cancelQuiz(); setPlaying(true); setPaused(false); setActiveStroke(i); setStepMode(true);
    if (i === 0) instance.hideCharacter();
    setMessage(strokeMessage(i));
    speakStrokeName(i);
    instance.animateStroke(i, { onComplete: () => {
      if (animationRun.current !== run) return;
      setPlaying(false); setPaused(false); setStepIndex(i + 1);
      setMessage(i + 1 >= strokes.length ? 'All strokes drawn. Press Step to start over.' : `Press Step for stroke ${i + 2} of ${strokes.length}.`);
    } });
  };
  // The mode/character/writer build the mode effect last armed, so it can tell a plain
  // Recall → Trace switch on the same live writer from a new character or rebuild.
  const armedFor = useRef<{ mode: PracticeMode; character: string; build: number } | null>(null);
  useEffect(() => {
    if (!ready || !writer.current) return;
    // Switching Recall → Trace on the same writer carries the hand-drawn progress over:
    // Trace re-arms the native quiz at the next undrawn stroke (quizStartStrokeNum redraws
    // exactly that prefix) with the Recall scores kept, so the learner can trace on or
    // press Play from there. Prefix 0 because these strokes were drawn, not clicked.
    // Other switches still start fresh (Trace → Recall must not hand over guided strokes).
    const previous = armedFor.current;
    armedFor.current = { mode, character, build: writerBuild };
    const drawn = tracePos.current;
    const carried = previous?.mode === 'recall' && mode === 'trace' && previous.character === character && previous.build === writerBuild && drawn > 0
      ? { start: drawn, scores, mistakes, prefix: 0, mode, message: drawn >= strokes.length ? 'All strokes drawn. Draw again to start over.' : `Continue tracing from stroke ${drawn + 1} of ${strokes.length}, or press Play.` }
      : null;
    animationRun.current += 1;
    writer.current.cancelQuiz();
    setPlaying(false); setPaused(false); setActiveStroke(null); setStepIndex(0); setStepMode(false); setScores([]); setMistakes([]); setTracePrefix(0);
    const outline = practiceModeOptions(mode).showOutline;
    if (outline) void writer.current.showOutline({ duration: 0 }); else void writer.current.hideOutline({ duration: 0 });
    const restore = carried ?? restoreRef.current; restoreRef.current = null;
    if (mode === 'watch') { void writer.current.showCharacter({ duration: 0 }); setMessage(''); }
    else if (restore && restore.mode === mode) quiz(restore.start, restore);
    else quiz();
  }, [mode, ready, character, writerBuild]);
  useEffect(() => {
    if (!onProgress || !ready || builtFor.current !== character || !strokes.length || mode === 'watch') return;
    onProgress({ character, mode, start: Math.min(tracePos.current, strokes.length), total: strokes.length, scores, mistakes, prefix: tracePrefix, message });
  }, [scores, mistakes, tracePrefix, message, ready, mode, strokes.length]);
  const selected = groups.find(group => group.id === selectedGroup);
  const selectGroup = (id: string) => {
    const group = groups.find(group => group.id === id);
    const instance = writer.current;
    if (mode === 'recall') return;
    // Trace uses the same native prefix continuation as an individual tile;
    // the group's final exact index decides the next stroke, including unknown groups.
    // Clicking an already-completed group deselects it back to the stroke before it.
    if (mode === 'trace') {
      if (!instance || !group?.strokeIndices.length) return;
      setGroupSelection({ character, id: '' });
      const selectedNow = group.strokeIndices.every(i => i < tracePrefix || scores[i] != null);
      quiz(selectedNow ? Math.min(...group.strokeIndices) : Math.max(...group.strokeIndices) + 1);
      return;
    }
    setGroupSelection({ character, id });
    if (!instance || !group?.strokeIndices.length) return;
    const last = Math.max(...group.strokeIndices);
    const run = ++animationRun.current;
    instance.cancelQuiz();
    setPlaying(false); setPaused(false); setActiveStroke(null);
    setStepMode(true); setStepIndex(last + 1);
    setMessage(afterDrawMessage(last));
    // Native showCharacter cancels old animation; reveal the exact completed
    // prefix in the writer state without replaying or inventing any paths.
    void Promise.resolve(instance.showCharacter({ duration: 0 })).then(() => {
      if (animationRun.current !== run) return;
      const renderState = (instance as unknown as { _renderState?: { updateState: (state: unknown) => void } })._renderState;
      renderState?.updateState({ character: { main: { opacity: 1, strokes: Object.fromEntries(strokes.map((_, i) => [i, { opacity: i <= last ? 1 : 0, displayPortion: 1 }])) } } });
    });
  };
  const highlighted = ready && mode !== 'recall' ? selected?.strokeIndices ?? component?.strokeIndices ?? [] : [];
  // Recall hides the answer only while practising; the Details face of the same card shows it.
  const recallMode = mode === 'recall' && (view === undefined || view === 'practice');
  const nextPreview = nextPref && mode !== 'recall';
  // Next undrawn stroke, the same position reported through onProgress (Watch: the Step position).
  const nextStroke = mode === 'watch' ? Math.min(stepIndex, strokes.length) : Math.min(tracePos.current, strokes.length);
  const recallUnlocked = recallMode && strokes.length > 0 && (nextStroke >= strokes.length || recallReveal === character);
  const recallLock = recallMode && !recallUnlocked;
  // Record card: the Next stroke switch shows or hides both the progress tile's picture and the
  // side stroke panel; the panel can also be opened alone from its edge tab. Recall keeps both
  // away until the round is finished or revealed. The standalone
  // practice page keeps its own remembered drawer tabs.
  const sidePanel = view !== undefined;
  const [inspection, setInspection] = useState<StrokeInspection | null>(null);
  useEffect(() => setInspection(null), [character, mode]);
  const inspectStroke = (index: number) => {
    if (recallLock) return;
    setInspection({ index });
    if (sidePanel) setSidePanelOpen(true);
    else setPanel('strokes');
  };
  const sideOpen = sidePanel && sidePanelOpen && !recallLock;
  useStrokesShortcut(practiceRoot, view === 'practice' && ready && strokes.length > 0 && !recallLock, () => setSidePanelOpen(!sidePanelOpen));
  useTracePlaybackShortcut(practiceRoot, view === 'practice' && mode === 'trace');
  const nextSwitchOn = sidePanel ? nextPref && !recallLock : nextPreview;
  const panel = sidePanel ? 'strokes' : panelOverride ?? panelPref;
  const setPanel = sidePanel ? () => {} : onPanelChange ?? setPanelPref;
  // Reveal is an explicit answer action: finish the visual round without inventing scores, unlock
  // this character's drawer, and leave its open/closed setting untouched. A new drag re-arms quiz().
  const revealRecall = () => {
    const instance = writer.current;
    if (!recallMode || !instance || !ready || !strokes.length) return;
    animationRun.current += 1;
    instance.cancelQuiz();
    tracePos.current = strokes.length;
    needsRearm.current = true;
    setPlaying(false); setPaused(false); setActiveStroke(null); setStepMode(false); setTracePrefix(0);
    setScores(strokes.map(() => null)); setMistakes(strokes.map(() => null));
    setRecallReveal(character);
    void instance.showCharacter({ duration: 0 });
    setMessage('Shown. Draw again to start over.');
  };
  // Ignore hidden retained word writers and inactive faces: a hero tap always reveals
  // the character currently selected in Draw, never the entire multi-character record.
  useRecallRevealRequest(cardKey ?? 'standalone-practice', recallLock && ready && (view === undefined || view === 'practice'), () => {
    if (practiceRoot.current?.closest('[hidden]')) return;
    revealRecall();
  });
  // The progress tile stands alone for a single character; in word practice the strip
  // receives it as a renderer and shows it in the focused character's place.
  const progressTile = ready && strokes.length > 0
    ? (word?: ProgressTileWord) => <StrokeProgressTile strokes={strokes} groups={groups} next={nextStroke} scores={scores} mistakes={mistakes} playing={playing} onInspect={recallLock ? undefined : inspectStroke} onReveal={recallLock ? revealRecall : undefined} showStroke={nextPreview} word={word} ink={mode === 'recall' && nextStroke < strokes.length ? undefined : progressInk} glyph={shownGlyph(character)} recall={mode === 'recall'} reading={word ? undefined : reading} fact={fact}/>
    : null;
  // Until the writer is ready a single character gets an invisible tile of the same frame, so the
  // row keeps its height and the writing square never jumps down when the real tile arrives.
  const tileSlot = <div className="stroke-progress-tile is-placeholder" aria-hidden="true"><span className="stroke-progress-picture"/><span className="stroke-progress-head">{'\u00a0'}</span>{fact && <TileMeaning fact={fact}/>}<span className="stroke-pinyin">{'\u00a0'}</span><span className="word-strip-progress"><span/></span></div>;
  // No resize grip: one full-width card carries the progress and the character's own facts.
  const progressRow = <div className="practice-progress-row">{strip ? strip(progressTile) : progressTile?.() ?? tileSlot}</div>;
  // Reveal replaces Play in Recall, retaining the same control layout even after unlocking.
  // Canvas switches: small icon buttons stacked in the square's top-right corner, so they take no
  // row of their own. Each keeps its own icon (tinted while on; aria-pressed) because the label
  // is only the accessible name and tooltip here: direction
  // arrows on the square, the progress tile's next-stroke picture, and spoken stroke names
  // (Names shares Step's mute state).
  const canvasSwitch = (label: string, on: boolean, icon: ReactNode, title: string, onClick: () => void, disabled = false) =>
    <Button variant="ghost" size="sm" className={`stroke-pill canvas-switch${on ? ' is-on' : ''}`} aria-label={label} aria-pressed={on} title={title} disabled={disabled} onClick={onClick}>{icon}</Button>;
  const canvasSwitches = <div className="writer-toggles writer-toggles-overlay">
    {canvasSwitch('Arrows', arrows, <MoveUpRight size={16} aria-hidden="true"/>, mode === 'recall' ? 'Direction arrows stay hidden in Recall' : arrows ? 'Hide direction arrows' : 'Show direction arrows', () => setArrows(!arrows), mode === 'recall' || !ready || !medians.some(median => median.length > 1))}
    {canvasSwitch('Next stroke', nextSwitchOn, <Eye size={16} aria-hidden="true"/>, (sidePanel ? recallLock : mode === 'recall') ? 'The next stroke stays hidden in Recall' : sidePanel ? (nextSwitchOn ? 'Hide the next stroke and the stroke tiles' : 'Show the next stroke and the stroke tiles') : nextPreview ? 'Hide the next-stroke preview' : 'Preview the next stroke in the progress tile', toggleNext, sidePanel ? recallLock : mode === 'recall')}
    {canvasSwitch('Names', !muted, <Volume2 size={16} aria-hidden="true"/>, muted ? 'Speak stroke names aloud' : 'Stop speaking stroke names', () => setMuted(m => !m))}
  </div>;
  // Hidden side panel: a labelled edge tab (a full-width bar where the panel stacks below) says
  // the stroke tiles exist and opens them without changing the Next stroke switch. It floats on the
  // body's right edge, so it reserves no column. Recall shows it only once the round is unlocked.
  const sideReveal = sidePanel && !sideOpen && !recallLock && ready && strokes.length > 0
    ? <button type="button" className="stroke-side-reveal" aria-keyshortcuts="S" aria-label={`Show strokes, ${Math.min(nextStroke, strokes.length)} of ${strokes.length} drawn`} title="Show the stroke tiles (S)" onClick={() => setSidePanelOpen(true)}><ChevronLeft size={18} className="stroke-side-reveal-aside" aria-hidden="true"/><ChevronDown size={18} className="stroke-side-reveal-stacked" aria-hidden="true"/><span className="stroke-side-reveal-label">Strokes<kbd className="detail-shortcut-key" aria-hidden="true">S</kbd></span><span className="stroke-side-reveal-count">{Math.min(nextStroke, strokes.length)}/{strokes.length}</span></button>
    : null;
  const guide = sidePanel && !sideOpen ? sideReveal : <StrokeGuide strokeActivity={strokeActivity} inspection={inspection} side={sidePanel ? { floating: panelFloating, onFloatingChange: setPanelFloating, onClose: () => setSidePanelOpen(false) } : undefined} etymology={view === undefined ? etymology : null} cardKey={view === undefined ? cardKey : undefined} embedded={view !== undefined} decomposition={view === undefined ? decomposition : null} panel={panel} onPanelChange={setPanel} locked={recallLock} outlineSource={outlineSource} derivedSource={derivedSource} selectedGroup={selectedGroup} onGroupSelect={selectGroup} mapped={groups.some(group => group.id !== 'whole')} key={mode} strokes={strokes} onPlay={playStroke} activeStroke={activeStroke} componentIndices={mode === 'trace' ? strokes.flatMap((_, i) => i < tracePrefix || scores[i] != null ? [i] : []) : highlighted} scores={scores} groups={groups} playing={playing} interactive={mode !== 'recall' && (view === undefined || view === 'practice')} mode={mode}/>;
  // Layout: the canvas switches float in the square's top-right corner; Play/Reset stay
  // under the square. `.practice-body` is the grid that styles.css turns into two columns on a
  // record card: card + square on the left with the stroke tiles beside them on wide cards,
  // the card as a full-width banner on medium ones, and one stacked column on small screens.
  // Record card (`view` set): Decomposition and Etymology are the card's own tabs beside
  // Practice (card-faces.tsx), so the guide is the side stroke panel (Strokes only): mounted
  // while Next stroke is on, pinned in the right column or floating over the square, and
  // stacked below the square on small screens. The standalone practice page keeps all three
  // drawer tabs.
  return <><section ref={practiceRoot} className="writing-tool writing-tool-tabbed" hidden={view !== undefined && view !== 'practice'}><PracticeModeTabs mode={mode} onChange={changeMode}/><div className="practice-body">{progressRow}<div className={`writer-stage${characterNav ? ' has-char-nav' : ''}`} data-writer-switches={boardSize <= WRITER_SWITCHES_ABOVE_MAX ? 'above' : 'inside'}>{characterNav && <Button variant="ghost" size="icon" className="writer-char-nav is-prev" disabled={!characterNav.hasPrev} aria-label="Previous character" title="Previous character" onClick={characterNav.onPrev}><ChevronLeft size={20} aria-hidden="true"/></Button>}<div ref={board} className="writer-board writer-board-fill" style={typeof preferences.practiceCanvasSize === 'number' ? { ['--writer-size' as string]: `${canvasSize}px` } : undefined}><div className="writing-grid">{celebration}<div ref={target} className="hanzi-target"/>{canvasSwitches}<button type="button" className="writer-resize-handle" title="Drag to resize · double-click to reset" aria-label="Resize writing square" onPointerDown={startResize} onDoubleClick={resetSize}><svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M10.5 2.5 2.5 10.5M10.5 6.5 6.5 10.5M10.5 10.5h0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg></button>{highlighted.length > 0 && <svg className="component-stroke-overlay" viewBox="0 0 300 300" aria-label={`Highlighted strokes for ${selected?.glyph ?? component?.glyph}`}><g transform="translate(22, 247) scale(0.25, -0.25)">{highlighted.map(index => <path key={index} data-stroke-index={index} d={strokes[index]?.path}/>)}</g></svg>}{ready && arrows && <StrokeDirectionHints medians={medians} activeStroke={activeStroke}/>} {!ready && <div className="writer-message">{message.includes('couldn’t') ? <Button variant="outline" onClick={() => setRetry(n => n + 1)}>Try again</Button> : message.startsWith('No handwriting outline') ? null : 'Loading…'}</div>}</div></div>{characterNav && <Button variant="ghost" size="icon" className="writer-char-nav is-next" disabled={!characterNav.hasNext} aria-label="Next character" title="Next character" onClick={characterNav.onNext}><ChevronRight size={20} aria-hidden="true"/></Button>}</div><WriterStatus message={message} grade={messageGrade}/><div className="writer-controls writer-controls-arranged"><div className="writer-playback">{mode === 'recall' && <Button disabled={!ready || !strokes.length || recallUnlocked} aria-label="Reveal answer and unlock details" onClick={revealRecall}><Eye/><span className="writer-play-label">Reveal</span></Button>}{mode !== 'recall' && <Button data-trace-playback aria-keyshortcuts={mode === 'trace' ? 'Space' : undefined} title={mode === 'trace' ? 'Play / Pause / Resume (Space)' : undefined} disabled={!ready || pausing || (playing && stepMode)} onClick={playing ? pause : play}>{playing ? <Pause/> : <Play/>}<span className="writer-play-label">{playing ? 'Pause' : paused ? 'Resume' : 'Play'}</span></Button>}{mode === 'watch' && <><Button disabled={!ready || playing} variant="outline" title="Draw one stroke at a time" onClick={step}><StepForward/>Step</Button></>}<Button disabled={!ready} variant="outline" title="Reset character" aria-label="Reset character" onClick={reset}><RotateCcw/>Reset</Button>{onResetAll && <Button disabled={!ready} variant="outline" title="Reset every character in this word" aria-label="Reset all characters" onClick={() => onResetAll()}><RotateCcw/>Reset all</Button>}</div></div>{guide}</div>{inferredOrder && !recallLock && <InferredStrokeOrderPanel order={inferredOrder}/>}</section></>;
}
type CharFact = { pinyin: string; meaning: string; kind: ReferenceKind; note: string; word?: { pinyin: string; meaning: string } };

// Vocabulary and the reference catalog each describe characters. Merge the two so the
// practice page can show pinyin and a translation for whatever the reader arrives with.
let factsCache: { version: number; wordCount: number; index: Record<string, CharFact> } | null = null;
function charFacts(): Record<string, CharFact> {
  if (factsCache?.version === catalog.version && factsCache?.wordCount === words.length) return factsCache.index;
  const index: Record<string, CharFact> = {};
  for (const { kind, entries } of referenceCatalog) {
    for (const [hanzi, pinyin, meaning, note] of entries) index[hanzi] = { pinyin, meaning, kind, note };
  }
  for (const word of words) {
    if (word.hanzi.length > 1) continue;
    const known = index[word.hanzi];
    // The character's own record wins (the card and Practice must agree, 和 hé "harmony");
    // the HSK word that is spelt with it rides along as `word` for a separate line. Only a
    // glyph with no catalogue record takes the word's reading and meaning as its own.
    index[word.hanzi] = known
      ? { ...known, word: known.word ?? { pinyin: word.pinyin, meaning: word.meaning } }
      : { pinyin: word.pinyin, meaning: word.meaning, kind: 'Character', note: `${word.type} · ${word.collection}` };
  }
  factsCache = { version: catalog.version, wordCount: words.length, index };
  return index;
}

// Sourced decomposition trees, indexed by character so the practice page can show the
// same provenance-attached structure the Characters page shows — without inferring any.
/** The practised glyph's own recorded tree — radicals and their variant forms included, each by
 *  its exact code point (glyphDecomposition), so a variant never shows its heading's breakdown. */
function decompositionFor(glyph: string): LibraryEntry['decomposition'] {
  return glyphDecomposition(glyph).decomposition;
}

/** One exact character's recorded breakdown drawer. Used by a glyph card and by every
 * character of a vocabulary word, so neither view borrows a word-level or sibling tree. */
export function characterDecompositionPanel(character: string, enrichment: CharacterEnrichment | null): PanelDrawer | null {
  const decomposition = decompositionFor(character);
  return decomposition && decompositionHasContent(decomposition.root, enrichment)
    ? { info: null, body: <div className="decomposition-section"><RecordedDecomposition character={character} tree={decomposition.root} source={decomposition.source} status={decomposition.status} record={enrichment}/></div> }
    : null;
}


/** How a record card (Glyphs / Vocabulary details) hosts this practice as its Practice face.
 *  The card owns the heading, form selector and Details content; this component then renders
 *  only the writing card (hidden on Details), the shared Strokes | Decomposition | Etymology
 *  drawer and the card's own `footer` actions (Print sheet and `rowActions` end the Trace | Recall row). */
export type EmbeddedPractice = {
  /** Exact glyph/kind/family identity authorizing only a validated missing-outline fallback. */
  inferredQuery?: InferredOrderQuery | undefined;
  view: CardView;
  /** The card's identity for the drawer (heading ID, so form switches keep one card). */
  cardKey: string;
  /** The card's own breakdown and etymology request(s), shown in both faces. */
  decomposition: PanelDrawer | null;
  etymology: EtymologyRequest | EtymologyRequest[] | null;
  /** Actions after Print sheet at the end of the Trace | Recall row (Find similar). */
  rowActions?: ReactNode;
  /** Footer actions (Web search); no footer row without them. */
  footer?: ReactNode;
  /** The exact vocabulary record practised (never re-resolved from its spelling). */
  word?: (typeof words)[number] | undefined;
  /** The exact record is a Components record (labels and identity ink follow it). */
  component?: boolean;
  /** Switch the practised character of a word (the card replaces its URL position). */
  onFocus?: ((index: number) => void) | undefined;
  /** The characters finished in Recall (joined, distinct), so the card's hidden headword can
   *  reveal every occurrence of each one. Empty outside Recall. */
  onRecallRevealed?: ((characters: string) => void) | undefined;
};

/** One character of an embedded vocabulary word. Each position owns its exact enrichment,
 * breakdown and etymology request; the parent decides whether every Details drawer is visible
 * or only the selected Practice character. Keeping these writers mounted preserves each
 * character's progress while switching faces or positions without adding history entries. */
function WordCharacterPractice({ embedded, character, mode, onModeChange, groupingSource, strip, savedProgress, onProgress, onResetAll, resetSignal, characterNav, panel, onPanelChange }: {
  embedded: EmbeddedPractice;
  character: string;
  mode: PracticeMode;
  panel: PracticePanel;
  onPanelChange: (panel: PracticePanel) => void;
  onModeChange?: ((mode: PracticeMode) => void) | undefined;
  groupingSource: string;
  strip?: ((focusTile: ((word: ProgressTileWord) => ReactNode) | null) => ReactNode) | undefined;
  savedProgress?: PracticeProgress | undefined;
  onProgress: (progress: PracticeProgress) => void;
  onResetAll?: (() => void) | undefined;
  resetSignal?: number | undefined;
  characterNav?: { hasPrev: boolean; hasNext: boolean; onPrev: () => void; onNext: () => void } | undefined;
}) {
  const decomposition = decompositionFor(character);
  const enrichment = useCharacterEnrichment(character, decomposition?.root);
  const etymology = Array.isArray(embedded.etymology)
    ? embedded.etymology.find(request => request.glyph === character) ?? null
    : embedded.etymology;
  return <WritingPractice view={embedded.view} etymology={etymology} cardKey={embedded.cardKey}
    decomposition={characterDecompositionPanel(character, enrichment)} character={character}
    enrichment={enrichment} groupingSource={groupingSource} mode={mode} onModeChange={onModeChange}
    strip={strip} savedProgress={savedProgress} onProgress={onProgress} onResetAll={onResetAll} resetSignal={resetSignal}
    characterNav={characterNav}
    panel={panel} onPanelChange={onPanelChange}/>;
}

export function StrokesPage({ embedded, initialCharacter = '我', focus: requestedFocus = 0, family, variant, mode = 'trace', onModeChange, groupingSource = DEFAULT_GROUPING_SOURCE }: { embedded?: EmbeddedPractice | undefined;  groupingSource?: string; onGroupingSourceChange?: (source: string) => void; mode?: PracticeMode | undefined; onModeChange?: ((mode: PracticeMode) => void) | undefined; initialCharacter?: string; focus?: number; family?: number | undefined; variant?: string | undefined }) {
  const rawChars = Array.from(initialCharacter);
  const isWord = rawChars.length > 1;
  // Multi-character practice strips punctuation, quotes, spaces, and other non-Han
  // characters that have no handwriting data, keeping only drawable Hanzi tiles.
  const hanChars = isWord ? rawChars.filter(ch => /\p{Script=Han}/u.test(ch)) : rawChars;
  const textChars = hanChars.length > 0 ? hanChars : rawChars;
  // Practice lists each distinct character once (爸爸爱看… offers 爸 a single time): writing,
  // strokes, breakdown and etymology are the same for a repeated character. The URL `focus`
  // stays a position in the text, so existing links keep working; it resolves to the
  // character's first occurrence here and is written back as that position.
  const wordChars = textChars.filter((glyph, index) => textChars.indexOf(glyph) === index);
  const focus = Math.max(0, wordChars.indexOf(textChars[requestedFocus] ?? ''));
  const { preferences, vocabularyVersion, ensureVocabulary } = useWorkspace();
  useEffect(() => { ensureVocabulary?.(); }, [ensureVocabulary]);
  const wordFact = useMemo(() => embedded?.word ?? (isWord ? words.find(w => w.hanzi === initialCharacter) : undefined), [embedded?.word, isWord, initialCharacter, vocabularyVersion]);
  const navigate = useNavigate();
  const character = wordChars[focus] ?? wordChars[0] ?? '我';
  // Switching characters within the same word stays on the same card: replace the
  // history entry and keep grid/record/grouping search state intact so Back and Close
  // never treat another character in the word as a separate card.
  const setCharacter = (distinctIndex: number) => {
    const i = Math.max(0, textChars.indexOf(wordChars[distinctIndex] ?? ''));
    if (embedded) { embedded.onFocus?.(i); return; }
    navigate({
      to: '/strokes',
      search: prev => {
        const { focus: _focus, ...rest } = prev as Record<string, unknown>;
        return { ...rest, character: initialCharacter, mode, ...(i > 0 ? { focus: i } : {}) };
      },
      replace: true,
      resetScroll: false,
    });
  };
  const [sheet, setSheet] = useState(false);
  const [audioError, setAudioError] = useState(false);
  // Word practice: each character's progress by its position in the word (StrokesPage is
  // keyed by the word, so this lives exactly as long as this word's practice).
  const [wordProgress, setWordProgress] = useState<Record<number, PracticeProgress>>({});
  // Reset all must reach every mounted writer, including characters currently hidden by the selector.
  const [resetAllVersion, setResetAllVersion] = useState(0);
  const resetAll = () => { setWordProgress({}); setResetAllVersion(version => version + 1); };
  // A single-character record reports through the same exact progress contract so its hero
  // can restore hints on completion and withdraw them on Reset, just like a whole word.
  const [singleProgress, setSingleProgress] = useState<PracticeProgress>();
  // Practice character positions share one drawer selection. Opening Strokes/Decomposition/
  // Etymology and then moving to another character keeps that tab open; Recall still locks it.
  // Usage shows the same single drawer for the dropdown's character, so it shares the choice.
  const [wordPanel, setWordPanel] = useRememberedChoice<PracticePanel>('tutor-practice-panel', '', ['', 'strokes', 'decomposition', 'etymology']);
  // The shared word drawer is owned here rather than by its hidden sibling writers. Apply the
  // same direct-Trace default after this hook has loaded the remembered choice, just once.
  const openWordStrokesOnEntry = useRef(Boolean(isWord && embedded?.view === 'practice' && mode !== 'recall'));
  useEffect(() => { if (openWordStrokesOnEntry.current) setWordPanel('strokes'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The shared detail window owns the trail: a link followed inside this page (a
  // Decomposition part) is recorded by the window itself, so the chain back through
  // Practice to the originating card stays intact and the Back dropdown can offer it.
  useWorkspace().catalogVersion;
  const requestedForm = family ? radicalForm(family, variant) : undefined;
  const radicalSelection = requestedForm?.character === character ? requestedForm : undefined;
  const familyId = radicalSelection ? family : radicalForms(character).length === 1 ? radicalForms(character)[0]?.family.id : undefined;
  const fact = charFacts()[character];
  // Exact recorded script; unknown forms are not silently labelled simplified.
  const script = glyphScript(character);
  // A practiced radical announces itself through its family (radicalForms) or a
  // "Radical #N" note in the record; the pill and the heading tag both use it.
  const radId = familyId || Number(fact?.note.match(/\bRadical #(\d+)\b/i)?.[1]) || null;
  const decomposition = decompositionFor(character);
  const enrichment = useCharacterEnrichment(character, decomposition?.root);
  const ownInfo = glyphPresentation(character, fact?.kind ?? 'Character', fact?.pinyin, fact?.meaning);
  // Only an explicit family-qualified variant (URL family + variant) can take a reviewed
  // contextual identity; practising the plain character 王 keeps its own reading.
  const fallback = radicalVariantFallback(character, fact?.pinyin, familyId, radicalSelection?.key);
  // Variants without their own record inherit the family reading, audio and meaning —
  // the same translation the reference detail card shows (e.g. 訁 follows 讠/言).
  const variantMeaning = familyId ? radicalVariantMeaning(character, ownInfo.meaning, familyId) : null;
  const info = fallback ? { ...ownInfo, reading: fallback.pinyin, speech: fallback.spoken, ...(fallback.meaning ? { meaning: `${fallback.meaning}; component form of ${fallback.headingGlyph}` } : {}) } : variantMeaning ? { ...ownInfo, meaning: variantMeaning } : ownInfo;
  // A character keeps its own translation (never a word's); plainCharacter still decides
  // whether the separate "HSK word" line repeats a reading already shown.
  const plainCharacter = fact?.kind === 'Character' && !fallback && !variantMeaning && !cardReadingSplit(character, fact.pinyin, fact.meaning);
  const practiceMeaning = info.meaning;
  // The progress card follows the library's authored first-sense rule, not the
  // full primary-reading translation retained by the heading and print sheet.
  const progressMeaning = glyphLead(fact?.kind ?? 'Character', character, info.reading, info.meaning).lead;
  const wordReadingShown = plainCharacter && Boolean(fact?.word) && info.reading.split('/').some(part => part.trim().normalize('NFC') === fact?.word?.pinyin.trim().normalize('NFC'));
  // Glyphs such as 丷 have both a Characters and a Components record; Practice is per glyph,
  // so it labels the record the learner opened it from (the Components tab), not a guess.
  const openedFromComponents = embedded ? embedded.component === true : (() => { const origin = practiceOrigin(); if (!origin) return false; const url = new URL(origin, 'http://x'); return url.pathname === '/characters' && url.searchParams.get('tab') === 'Components'; })();
  // Pure component forms live only in the Components library; label them as the library does
  // (exact record membership, never shape) so Practice and the detail card agree.
  const kindLabel = pureComponentForm(character) || openedFromComponents ? 'Component' : info.label;
  const reading = info.reading?.split(' / ')[0] || null;
  const recording = info.speech ? characterRecording(info.speech, reading) : null;
  const audioAvailable = usePronunciationAvailability(Boolean(recording), reading);
  const listen = async () => { if (info.speech) setAudioError(Boolean(await playCharacter(info.speech, preferences.slow, reading))); };
  // A single character in a simplified/traditional group (Include traditional on) shows
  // both form tiles instead of one large glyph, like the detail card; each tile opens
  // Practice for that exact form. Word practice keeps its own character picker.
  // Component forms (opened from Components, or existing only there) group within Components
  // records, so their tiles show component ranks; ordinary characters group within Characters.
  const scriptKind = openedFromComponents || pureComponentForm(character) || scriptFormRecords(character).length < 2 ? 'Components' : 'Characters';
  // Component forms also offer their radical-family card forms (刀 刂 ⺈, component-families.ts),
  // independent of the Traditional preference, matching the Components card and details.
  const componentCardTiles = scriptKind === 'Components' && (openedFromComponents || pureComponentForm(character));
  const scriptTiles = !isWord && (componentCardTiles ? cardFormRecords(character, 'Components', preferences.includeTraditional).length > 1 : preferences.includeTraditional && scriptFormRecords(character, scriptKind).length > 1);
  // Traditional pill follows the exact practised record, not the first glyph-index hit
  // (門 resolves to its Common radical record there): a radical family form is
  // Traditional when it is the family's historical Kangxi heading (same rule as the
  // purple form tile); otherwise use the record's script in the library it was opened from.
  const kindScript = libraryEntries(scriptKind).find(e => e.hanzi === character)?.script;
  const traditionalPill = familyId
    ? historicalRadicalHeading(character, familyId) || script === 'Traditional'
    : (kindScript ?? script) === 'Traditional';
  // The reading card's single hanzi wears the same identity ink as the library cards
  // (styles.css `.card-ink-*` / `--card-ink`): purple traditional, gold sourced radical,
  // foreground component, green character. Stroke records keep the plain text colour, as
  // their library cards do.
  const traditionalRecord = traditionalPill || script === 'Traditional';
  // A form that is both a radical and Traditional (訁, 糹, 戶…) carries both classes so the
  // title glyph takes the merged --trad-radical ink, matching its form tile.
  const radicalInk = Boolean(radId) || kindLabel === 'Radical';
  // A selected radical-family substitute (西 under 襾) wears its own olive ink, matching its form tile.
  const substituteInk = Boolean(familyId && radicalSelection && isRadicalSubstitute(familyId, radicalSelection.key));
  const practiceInk = substituteInk ? 'card-ink-substitute' : traditionalRecord ? (radicalInk ? 'is-traditional is-radical' : 'is-traditional') : radicalInk ? 'card-ink-radical' : kindLabel.startsWith('Component') ? 'card-ink-component' : kindLabel === 'Stroke' ? '' : 'card-ink-character';
  // Radicals split their strokes by their own decomposition exactly like characters (止 → 上 1,2,4 +
  // 丨 3, owner's choice). Only the exact glyph's own enrichment is used, and useCharacterEnrichment
  // has already validated it against this glyph's tree and the very stroke geometry the writer
  // draws (SHA-256 checksums), so a variant never borrows its heading's mapping and a form drawn from
  // supplementary outlines fails closed to one group. Without a validated mapping the recorded
  // stroke sequence stays one group.
  const showEnrichment = Boolean(enrichment);
  const recall = mode === 'recall';
  // Form switch (right side of the title card): radical-family forms, or script/component
  // card forms when there is more than one; a simplified-only record shows no tiles.
  // Words have no traditional records yet, so word practice never shows tiles.
  // A one-form radical family shows no switch: the title's single hanzi already is that form.
  const familyForms = familyId ? radicalFamily(familyId) : undefined;
  const forms = isWord ? undefined
    : familyId ? familyForms && orderedRadicalForms(familyForms).length > 1 ? <RadicalForms familyId={familyId} selectedKey={radicalSelection?.key ?? radicalForms(character).find(match => match.family.id === familyId)?.form.key} destination="practice" mode={mode} hideLabel layout="switch" hideGlyph={recall}/> : undefined
    : scriptTiles ? <ScriptForms glyph={character} kind={scriptKind} destination="practice" mode={mode} hideLabel grouping={componentCardTiles ? 'card' : 'script'} layout="switch" hideGlyph={recall}/>
    : undefined;
  const characterReading = info.speech && isMultiReading(info.reading)
    ? <MultiReadingSpeakers spoken={info.speech} reading={info.reading} variant="practice" prefix={info.componentName ? 'Component name · ' : undefined} onError={message => setAudioError(Boolean(message))}/>
    : <>{info.reading ? <span className="pinyin">{info.componentName ? `Component name · ${info.reading}` : info.reading}</span> : <span className="pinyin">{info.readingFallback}</span>}<Button variant="ghost" size="icon" className={`practice-listen${audioAvailable ? '' : ' audio-tts-only'}`} disabled={!audioAvailable} aria-label={audioAvailable ? `Listen to ${character}` : `No audio available for ${character}`} title={audioAvailable ? recording ? 'Listen to pronunciation' : 'Mandarin speech · no recording for this character' : undefined} onClick={listen}><AudioPlaybackIcon text={info.speech} reading={reading}/></Button></>;
  // Rank (for glyphs) or HSK/identity pills (for words) lead the top row before the kind pill,
  // reusing UsageLabel and WordIdentityPills so Practice matches the library and detail cards.
  // Traditional is named by the form switch when shown, so its pill appears only without tiles.
  const rankKind: LibraryKind = familyId ? 'Radicals' : openedFromComponents || pureComponentForm(character) ? 'Components' : 'Characters';
  const rankEntry = familyId
    ? libraryEntries('Radicals').find(entry => entry.kangxiIndex === familyId)
    : libraryEntries(rankKind).find(entry => entry.hanzi === character);
  const practiceRank = usageOrder.loaded && rankEntry ? usageRank(rankEntry, rankKind, preferences.includeTraditional, kindRankSource(rankKind, preferences.rankSource)) : null;
  const characterPills = <span className="practice-pills">{practiceRank != null && <UsageLabel rank={practiceRank} kind={rankKind} source={kindRankSource(rankKind, preferences.rankSource)} glyph={character} includeTraditional={preferences.includeTraditional} compact/>}{traditionalPill && !forms && <HintPill className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</HintPill>}{radId ? <HintPill className="word-hsk-id" title="Official Kangxi radical index">Radical #{radId}</HintPill> : <span className="practice-kind">{kindLabel}</span>}</span>;
  const wordPills = wordFact ? <span className="practice-pills"><WordIdentityPills word={wordFact}/></span> : undefined;
  const strip = wordChars.length > 1 ? (focusTile: ((word: ProgressTileWord) => ReactNode) | null) => <WordCharacterStrip characters={wordChars} repeats={repeats} focus={focus} hideGlyphs={recall} mode={mode} progress={wordProgress} onSelect={setCharacter} focusTile={focusTile} onError={message => setAudioError(Boolean(message))}/> : undefined;
  // Repeated characters (爸爸…): how often each distinct character occurs, for the "×2" badge.
  const repeatUnit = wordFact && vocabularyKind(wordFact) === 'word' ? 'word' : hanChars.length !== rawChars.length || textChars.length > 4 ? 'sentence' : 'word';
  const repeats = wordChars.map(glyph => { const n = textChars.filter(other => other === glyph).length; return n > 1 ? { count: n, note: repeatNote(n, repeatUnit) } : undefined; });
  // Recall: a finished character is revealed at every place it occurs in the hidden headword.
  // Single-character records use the same callback, allowing their shared detail hero to
  // restore its quick-card target only after the whole (one-character) round is complete.
  const recallRevealed = recall
    ? isWord
      ? wordChars.filter((glyph, index) => { const p = wordProgress[index]; return Boolean(p && p.mode === 'recall' && p.character === glyph && p.total && p.start >= p.total); }).join('')
      : singleProgress?.mode === 'recall' && singleProgress.character === character && singleProgress.total > 0 && singleProgress.start >= singleProgress.total ? character : ''
    : '';
  const onRecallRevealed = embedded?.onRecallRevealed;
  useEffect(() => { onRecallRevealed?.(recallRevealed); }, [recallRevealed]); // eslint-disable-line react-hooks/exhaustive-deps
  const pairing = usePhrasePairing(initialCharacter, wordFact?.pinyin, isWord && !recall, true);
  const titleText = isWord ? initialCharacter : shownGlyph(character);
  const recallComplete = recall && recallHeadwordComplete(titleText, recallRevealed);
  // Details belongs to the writing footer, not the quick-card popup. Keep explicit
  // component/family identities; otherwise use the exact recorded glyph destination.
  const detailGlyph = rankEntry && (family || openedFromComponents || pureComponentForm(character))
    ? { tab: rankKind, id: rankEntry.id, ...(radicalSelection ? { variant: radicalSelection.key } : {}) }
    : libraryDestination(character, preferences.includeTraditional);
  const ownDecomposition = characterDecompositionPanel(character, enrichment);
  // Every multi-character vocabulary record (word, phrase or idiom) practises one character at
  // a time, and its Strokes | Decomposition | Etymology drawer always belongs to that ONE
  // character (the strip / character selector above the square picks it) — never a list of
  // all characters. Words keep every character's writer mounted (hidden) so progress survives
  // switching; phrases and idioms can be long sentences, so they mount only the selected
  // character and restore its progress from `wordProgress`.
  const perCharacterWord = embedded?.word && isWord ? embedded.word : undefined;
  const keepWriters = perCharacterWord ? vocabularyKind(perCharacterWord) === 'word' : false;
  const writing = perCharacterWord && embedded ? <div className="word-character-guides">{wordChars.map((glyph, index) => {
    const selected = index === focus;
    if (!selected && !keepWriters) return null;
    return <section key={`${glyph}-${index}`} className="word-character-guide" data-character={glyph} aria-label={`Character ${index + 1}: ${glyph}`} hidden={!selected}>
      <WordCharacterPractice embedded={embedded} character={glyph} mode={mode} onModeChange={onModeChange} groupingSource={groupingSource}
        panel={wordPanel} onPanelChange={setWordPanel} strip={selected ? strip : undefined} savedProgress={wordProgress[index]} onProgress={progress => setWordProgress(prev => ({ ...prev, [index]: progress }))}
        onResetAll={selected ? resetAll : undefined} resetSignal={resetAllVersion}
        characterNav={selected && wordChars.length > 1 ? { hasPrev: focus > 0, hasNext: focus < wordChars.length - 1, onPrev: () => setCharacter(Math.max(0, focus - 1)), onNext: () => setCharacter(Math.min(wordChars.length - 1, focus + 1)) } : undefined}/>
    </section>;
  })}</div> : <WritingPractice inferredQuery={embedded?.inferredQuery} view={embedded?.view} etymology={embedded?.etymology ?? null} cardKey={embedded?.cardKey} decomposition={embedded ? embedded.decomposition : ownDecomposition} key={isWord ? focus : undefined} resetSignal={resetAllVersion} character={character} enrichment={showEnrichment ? enrichment : null} groupingSource={groupingSource} radicalSelection={radicalSelection} mode={mode} onModeChange={onModeChange} strip={strip} savedProgress={isWord ? wordProgress[focus] : undefined} onProgress={isWord ? progress => setWordProgress(prev => ({ ...prev, [focus]: progress })) : setSingleProgress} onResetAll={isWord ? resetAll : undefined} characterNav={wordChars.length > 1 ? { hasPrev: focus > 0, hasNext: focus < wordChars.length - 1, onPrev: () => setCharacter(Math.max(0, focus - 1)), onNext: () => setCharacter(Math.min(wordChars.length - 1, focus + 1)) } : undefined} progressInk={isWord ? undefined : practiceInk} fact={isWord ? undefined : { identity: <>{traditionalPill && <HintPill className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</HintPill>}{radId && <RadicalPill number={radId} title="Sourced Kangxi radical identity"/>}</>, meaning: progressMeaning || undefined, rank: practiceRank != null ? <UsageLabel rank={practiceRank} kind={rankKind} source={kindRankSource(rankKind, preferences.rankSource)} glyph={character} includeTraditional={preferences.includeTraditional} compact/> : undefined }} reading={!isWord && info.speech && info.reading ? { spoken: info.speech, reading: info.reading, onError: message => setAudioError(Boolean(message)) } : undefined}/>;
  const printSheet = sheet && <PracticeSheet text={initialCharacter} pinyin={wordFact?.pinyin ?? info.reading} meaning={wordFact?.meaning ?? info.meaning} kind={wordFact ? vocabularyKind(wordFact) : rankKind} onClose={() => setSheet(false)}/>;
  // Record card: no heading of its own (the card's hero is shared by Details and Practice).
  // The practice scope class keeps every writing style; the footer row is the card's own.
  // Print sheet (then the card's Find similar) ends every Trace | Recall row under this practice.
  const rowActions = <><PracticePrintButton onPrint={() => setSheet(true)}/>{embedded?.rowActions}</>;
  if (embedded) return <PracticeRowActions.Provider value={rowActions}>
    <div className="practice-page-content practice-embedded">
      {embedded.view === 'practice' && audioError && <p role="status" className="meaning-missing">Audio isn’t available in this browser.</p>}
      <div className="practice-layout practice-layout-single">{writing}</div>
    </div>
    <PracticeFooterRow>{embedded.footer}</PracticeFooterRow>
    {printSheet}
  </PracticeRowActions.Provider>;
  return <PracticeRowActions.Provider value={rowActions}><div className="page-enter practice-page-content">
    <SentenceHints backLabel={recall ? 'Practice' : `Practice (${isWord ? initialCharacter : character})`}>
      <PracticeHeader glyphBadge={!isWord && substituteInk && !recall ? <RadicalSubstituteHint familyId={familyId}/> : undefined} glyph={titleText} glyphNode={recall && !recallComplete ? undefined : <PracticeTitleGlyphs text={titleText} word={wordFact} pairing={pairing} isWord={isWord}/>} glyphClassName={isWord ? 'card-ink-character' : `${practiceInk}${script === 'Traditional' ? ' traditional-character' : ''}`} hideGlyph={recall && !recallComplete} revealed={recallRevealed}
        reading={isWord ? <WordReading word={wordFact} pinyin={pairing.pinyinText} onError={setAudioError}/> : characterReading}
        meaning={isWord ? wordFact?.meaning || <span className="meaning-missing">Word practice</span> : fact?.word && fact.word.meaning !== info.meaning && !wordReadingShown ? <>{practiceMeaning ? <MeaningText text={practiceMeaning}/> : <span className="meaning-missing">No English meaning recorded yet</span>}<span className="practice-hsk-word">HSK word{fact.word.pinyin !== info.reading ? <> (<span className="pinyin">{fact.word.pinyin}</span>)</> : null}: {fact.word.meaning}</span></> : practiceMeaning || <span className="meaning-missing">No English meaning recorded yet</span>}
        pills={isWord ? wordPills : characterPills} forms={forms}
        after={audioError ? <p role="status" className="meaning-missing">Audio isn’t available in this browser.</p> : undefined}/>
    </SentenceHints>
    {!isWord && !recall && <ComponentFormReference glyph={character}/>}
    {/* One centred column: the breakdown no longer has its own column but opens in the Strokes
        panel's drawer via the Decomposition pill (never for radical practice, which has none). */}
    <div className="practice-layout practice-layout-single">{writing}
      {/* Footer action row: the link back to the record's details. */}
      <PracticeFooterRow>
        {isWord ? wordFact && <CardDetailsAction hanzi={initialCharacter} renderLink={content => <Link to="/vocabulary" search={{ tab: vocabularyKind(wordFact), word: wordFact.id }}>{content}</Link>}/>
          : detailGlyph && <CardDetailsAction hanzi={character} renderLink={content => <Link to="/characters" search={detailGlyph}>{content}</Link>}/>}
      </PracticeFooterRow>
      {printSheet}</div></div></PracticeRowActions.Provider>;
}

// Word practice's character strip, inside the writing card under the mode tabs.
// Inputs: the word's characters, the focused position, the live mode and each position's
// reported progress. A tile shows the character's shared primary reading, exact-reading
// audio and primary meaning (a word reading is never split onto its characters), and a
// bar for the strokes drawn in the current mode, with a tick once the character is done.
// Every tile shows the stroke you are on after its reading ("1 / 5") and no count once
// the character is finished: Recall blanks
// the hanzi (pinyin and progress stay): the total is the character's own recorded stroke count — the same
// number the Simplified/Traditional form tiles show — so nothing new about the answer leaks.
// Once the writer is ready, the focused character's tile is the live stroke progress tile
// (`focusTile`: next stroke picture, its reading and count on the title line), so a word never
// shows a separate progress tile; while loading the focused tile keeps the plain look.
// `onError` routes a failed reading to the header's audio note (the same place the word's own
// speaker reports), so a tile never grows with an inline message.
function WordCharacterStrip({ characters, repeats, focus, hideGlyphs, mode, progress, onSelect, focusTile, onError }: { characters: string[]; repeats: (TileRepeat | undefined)[]; focus: number; hideGlyphs: boolean; mode: PracticeMode; progress: Record<number, PracticeProgress>; onSelect: (index: number) => void; focusTile: ((word: ProgressTileWord) => ReactNode) | null; onError: (message: string | null) => void }) {
  const hideMeaningHanzi = useMeaningHanziHidden();
  const facts = charFacts();
  const { preferences } = useWorkspace();
  const records = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
  // Character selector (owner's choice: at every width, never a row of tiles). The closed
  // control IS the practised character's unified card: live stroke progress plus that
  // character's own record (reading, rank, translation), spanning the whole row. The menu
  // lists the same cards, smaller, for every distinct character. The choice drives the writer
  // and its Strokes | Decomposition | Etymology drawer alike.
  // The card keeps one height for the whole word: the other characters' translations are
  // stacked hidden in its translation cell (TileFact.sizers), never measured by script.
  const meaningOf = (c: string) => { const record = records.get(c); return record ? glyphLead('Characters', record.hanzi, record.pinyin, record.meaning).lead : undefined; };
  const [open, setOpen] = useState(false);
  const count = characters.length;
  // `menu` renders a tile for the dropdown list: never the live/loading tile, the practised
  // one is marked selected, and choosing closes the menu.
  const tile = (c: string, i: number, menu: boolean) => {
      const reading = facts[c]?.pinyin;
      // Match every other character card: multi-reading records lead with their validated
      // primary reading, whose own recording/TTS control and primary meaning stay paired.
      const primary = reading ? primaryReadings(c, reading).pinyin : null;
      const single = primary && !isMultiReading(primary) ? primary : null;
      const repeat = repeats[i];
      const record = records.get(c);
      const ink = record ? glyphCardInk('Characters', record.script, isRadicalGlyph(record, 'Characters')) : 'card-ink-character';
      // Exact record pills follow the reading/speaker, like decomposition; Recall withholds them until completion.
      const radical = record ? glyphPresentation(c, 'Characters').characterRadical : undefined;
      const identity = (record?.script === 'Traditional' || radical) ? <span className="identity-pill-group">{record?.script === 'Traditional' && <HintPill className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</HintPill>}{radical && <RadicalPill number={radical.number} title="Sourced Kangxi radical identity"/>}</span> : null;
      const rank = record && usageOrder.loaded ? usageRank(record, 'Characters', preferences.includeTraditional, kindRankSource('Characters', preferences.rankSource)) : null;
      const cardFact: TileFact = { identity, meaning: meaningOf(c), rank: rank != null ? <UsageLabel rank={rank} kind="Characters" source={kindRankSource('Characters', preferences.rankSource)} glyph={c} includeTraditional={preferences.includeTraditional} compact/> : undefined, position: `Character ${i + 1} of ${characters.length}`, sizers: characters.filter((other, j) => j !== i).map(meaningOf).filter((text): text is string => Boolean(text)) };
      if (!menu && i === focus && focusTile) return <Fragment key={`${c}-${i}`}>{focusTile({ repeat, fact: cardFact, reading: single, label: `Character ${i + 1}`, glyph: c, ink, hidden: hideGlyphs, onError })}</Fragment>;
      const p = progress[i]?.mode === mode && progress[i]?.character === c ? progress[i] : undefined;
      const done = Boolean(p && p.total && p.start >= p.total);
      // Strokes drawn out of the total: the live writer's count once this character has
      // reported, otherwise its recorded count, so an untouched tile still reads "1 / 8".
      const total = p?.total ?? record?.strokes;
      const drawn = Math.min(p?.start ?? 0, total ?? 0);
      const drawnNote = total ? `${drawn} of ${total} strokes drawn` : '';
      // The focused tile while its writer loads keeps the same frame with an empty picture
      // (no hanzi), so switching characters never flashes the glyph or changes the height.
      const loading = !menu && i === focus;
      // Recall hides the hanzi until that character is finished, then shows what was written.
      const revealed = !hideGlyphs || done;
      const hidden = !revealed || loading;
      const shownInk = revealed ? ink : '';
      // Every tile shares the progress tile's frame (picture left; reading, speaker and count on
      // the title line; a status line; bar), so the row keeps one height and one look.
      // A finished character keeps its accuracy here, so a word's characters can be compared.
      const result = done && p ? finishedResult(p.scores, p.mistakes) : null;
      // Dropdowns report completed strokes here, not the live writer's next-stroke count
      // in the header. Finished cards still show their accuracy instead.
      const status = result ? <ResultText result={result}/> : loading ? '' : drawn > 0 ? `${drawn} of ${total} drawn` : 'not started';
      // The frame is a plain box: the whole tile stays the select target through an invisible
      // button laid under the head (styles.css .word-strip-select), and the reading's speaker is
      // a real control above it, so hearing one character never selects another.
      return <div key={`${c}-${i}`} className={`word-strip-tile stroke-progress-tile is-word${shownInk ? ` ${shownInk}` : ''}${loading || (menu && i === focus) ? ' is-selected' : ''}${revealed ? '' : ' is-blank'}${done ? ' is-done' : ''}`}>
        <span className="stroke-progress-picture" aria-hidden="true">{hidden ? !revealed && !loading ? <span className="stroke-progress-unknown">?</span> : null : <span lang="zh-CN" className="word-strip-glyph">{c}</span>}<RepeatBadge repeat={repeat}/></span>
        <span className="stroke-progress-head">
          {single && <span className="word-strip-reading">
            <span className="pinyin word-strip-pinyin" aria-hidden="true">{single}</span>
            <GlyphReadingSpeaker spoken={c} reading={single} variant="tile" onError={onError}/>
          </span>}
          {revealed && identity}{!menu && <TilePosition fact={cardFact}/>}
        </span>
        {resultHasSuccessTick(result) && <Check className="word-strip-done" aria-hidden="true"/>}
        {/* The menu lists a short one-line translation; the closed card keeps the whole one. */}
        {menu ? cardFact.meaning && <span className="stroke-progress-meaning is-brief" title={hideMeaningHanzi ? maskMeaningHanzi(cardFact.meaning) : cardFact.meaning}><span className="glyph-usage-meaning"><MeaningText text={cardFact.meaning}/></span></span> : <TileMeaning fact={cardFact}/>}
        {!menu && <span className="stroke-progress-position-row"><TilePosition fact={cardFact}/></span>}
        <span className="stroke-pinyin" aria-hidden="true">{status}</span>
        <StrokeChunks done={drawn} total={total} scores={p?.scores ?? []}/>
        <button type="button" className="word-strip-select" aria-pressed={i === focus} aria-label={`Practice character ${i + 1}${revealed ? ` ${c}` : ''}${single ? ` (${single})` : ''}${result ? `, ${resultLabel(result)}` : ''}${drawnNote ? `, ${drawnNote}` : ''}${repeat ? `, ${repeat.note}` : ''}`} title={(!revealed ? `Practise character ${i + 1}${drawnNote ? ` · ${drawnNote}` : ''}` : `Practise ${c}`) + (repeat ? ` · ${repeat.note}` : '')} onClick={() => { setOpen(false); if (i !== focus) onSelect(i); }}/>
      </div>;
  };
  return <div className="word-strip is-picker" role="group" aria-label="Characters in this word">
    <Popover open={open} onOpenChange={setOpen}>
      <div className={`word-strip-picker${open ? ' is-open' : ''}`}>
        {/* The trigger lies under the card (which lets clicks through), so the card's own
            speaker and quick-card target stay separate controls and no button is nested. */}
        <PopoverTrigger asChild>
          <button type="button" className="word-strip-picker-trigger" aria-haspopup="listbox" aria-label={`Character ${focus + 1} of ${count} is selected. Choose another character`} title={`Choose another character${repeats[focus] ? ` · ${repeats[focus].note}` : ''}`}/>
        </PopoverTrigger>
        {tile(characters[focus] ?? '', focus, false)}
        <span className="word-strip-picker-arrow" aria-hidden="true"><ChevronDown size={18}/></span>
      </div>
      <PopoverContent align="start" sideOffset={6} className="word-strip-picker-menu practice-progress-row">
        <div className="word-strip" role="listbox" aria-label="Characters in this word">{characters.map((c, i) => tile(c, i, true))}</div>
      </PopoverContent>
    </Popover>
  </div>;
}

// The practised word's own reading and speaker: the word's recorded audio first, then the
// shared pronunciation pipeline (src/lib/audio.ts) for that exact word reading.
/** The Practice "Write <glyph>" headword: reciprocal hanzi ↔ pinyin hover pairing for
 *  multi-character words/phrases, plus quick-card targets when Glyph quick cards are on. */
function PracticeTitleGlyphs({ text, word, pairing, isWord }: { text: string; word: (typeof words)[number] | undefined; pairing: ReturnType<typeof usePhrasePairing>; isWord: boolean }) {
  const hints = useLessonHints();
  const phrase = word ? vocabularyKind(word) === 'phrase' || vocabularyKind(word) === 'idiom' : isWord;
  const own = word ? toSentenceWord(word) : null;
  const contexts = useMemo(() => (hints?.enabled && phrase ? hints.wordsFor(text, false, text, pairing.wordGuard) : null), [hints, phrase, text, pairing.wordGuard]);
  const chars = Array.from(text);
  if (!isWord) return hints?.enabled && isHanziChar(text) ? <HintChar glyph={text} word={own}/> : <>{text}</>;
  if (!hints?.enabled) return <>{chars.map(pairing.glyph)}</>;
  return <>{chars.map((ch, i) => isHanziChar(ch)
    ? <HintChar key={i} glyph={ch} word={phrase ? contexts?.[i] ?? null : own} {...pairing.glyphProps(i)}/>
    : pairing.glyph(ch, i))}</>;
}

function WordReading({ word, pinyin, onError }: { word: (typeof words)[number] | undefined; pinyin?: ReactNode; onError: (failed: boolean) => void }) {
  const { preferences } = useWorkspace();
  const request = word ? { ...characterAudioRequest(word.hanzi, word.pinyin), audio: word.audio ?? null } : null;
  const available = usePronunciationAvailability(Boolean(request && audioCandidates(request).some(candidate => candidate.kind === 'recording')), word?.pinyin, request?.text);
  if (!word || !request) return null;
  return <><span className="pinyin">{pinyin ?? word.pinyin}</span><Button variant="ghost" size="icon" className={`practice-listen${available ? '' : ' audio-tts-only'}`} disabled={!available} aria-label={available ? `Listen to ${word.hanzi}` : `No audio available for ${word.hanzi}`} title={available ? 'Listen to pronunciation' : undefined} onClick={async () => onError(Boolean(audioMessage(await playPronunciation(request, preferences.slow))))}><AudioPlaybackIcon text={request.text} reading={request.reading}/></Button></>;
}
