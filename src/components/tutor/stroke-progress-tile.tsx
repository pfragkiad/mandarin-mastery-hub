/** Practice progress read-out. Inputs come from the writer; only thumbnail fitting
 * is local. Completion, Recall masking and independent speakers keep their existing behavior. */
import { MeaningText } from './meaning-text';
import { progressPictureSize, strokeStatusMayWrap } from '@/lib/stroke-progress-layout';
import { finishedResult, mistakeNote, strokeAccuracyGrade, resultHasSuccessTick, type CharacterResult } from '@/lib/stroke-score';
import { useId, useLayoutEffect, useRef } from 'react';
import type { PracticeStrokeGroup } from '@/lib/practice-stroke-groups';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RecallRevealTarget } from './recall-reveal';
import { SmallGridMeaning } from './small-grid-meaning';
import { HintChar, useLessonHints } from './lesson-hints';
import { GlyphReadingSpeaker, MultiReadingSpeakers, isMultiReading } from './reading-speakers';
import type { StrokeInfo, SingleReading, TileFact, TileRepeat, ProgressTileWord } from './writing-practice-types';
import { StrokeGlowFilter, StrokePicture } from './stroke-picture';

// A finished character's result on its progress tile: the total accuracy in its grade colour,
// or "shown" when no stroke was hand-drawn. `resultLabel` is the same result for screen readers.
// A scored result reads "92% accuracy (1 mistake)"; only the percentage wears the grade colour,
// and a mistake-free round reads just "100% accuracy".
export function ResultText({ result }: { result: CharacterResult }) {
  return result.kind === 'score' ? <><span className={`accuracy-grade stroke-grade-${strokeAccuracyGrade(result.percent)}`}>{result.percent}%</span>{` accuracy${mistakeNote(result.mistakes)}`}</> : <>shown</>;
}
export const resultLabel = (result: CharacterResult) => result.kind === 'score' ? `${result.percent}% accuracy${mistakeNote(result.mistakes)}` : 'shown';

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

// The unified practice card's library facts (the small grid card's content, so one card carries
// both the progress and the character's own record): `meaning` is the recorded translation,
// `rank` its usage label, `position` a word's "Character 2 of 7". `sizers` are the meanings of
// the word's other characters, stacked hidden in the same cell so the card keeps ONE height
// for every character of the word.

/** "Character 1 of 4": shares the reading line, pushed to its far right (saves the old top row). */
export function TilePosition({ fact }: { fact?: TileFact | undefined }) {
  return fact?.position ? <span className="stroke-progress-position">{fact.position}</span> : null;
}
/**
 * Stroke progress as one chunk per recorded stroke: drawn strokes filled, the stroke you are on
 * outlined, the rest empty. Inputs: `done` = strokes drawn so far, `total` = the character's
 * recorded stroke count (unknown → an empty plain track, never a guessed number of chunks).
 */
export function StrokeChunks({ done, total, scores = [], onInspect }: { done: number; total: number | undefined; scores?: (number | null)[]; onInspect?: ((index: number) => void) | undefined }) {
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
export function RepeatBadge({ repeat }: { repeat: TileRepeat | undefined }) {
  return repeat ? <span className="tile-repeat-badge" title={repeat.note} aria-hidden="true">×{repeat.count}</span> : null;
}

export function repeatNote(count: number, unit: string) {
  return `Appears ${count === 2 ? 'twice' : count === 3 ? 'three times' : `${count} times`} in this ${unit}`;
}
export function TileMeaning({ fact }: { fact: TileFact }) {
  if (!fact.meaning && !fact.sizers?.length) return null;
  return <span className="stroke-progress-meaning">
    {fact.meaning && <SmallGridMeaning text={fact.meaning}/>}
    {fact.sizers?.map((text, i) => <span key={i} className="glyph-usage-meaning is-sizer" aria-hidden="true"><MeaningText text={text}/></span>)}
  </span>;
}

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

export function StrokeProgressTile({ strokes, groups, next, showStroke, word, ink, glyph, recall, reading, fact: ownFact, scores = [], mistakes = [], playing = false, onInspect, onReveal }: { onReveal?: (() => void) | undefined; fact?: TileFact | undefined; reading?: SingleReading | undefined; strokes: StrokeInfo[]; groups: PracticeStrokeGroup[]; next: number; showStroke: boolean; word?: ProgressTileWord | undefined; ink?: string | undefined; glyph?: string | undefined; recall?: boolean | undefined; scores?: (number | null)[]; mistakes?: (number | null)[]; playing?: boolean; onInspect?: ((index: number) => void) | undefined }) {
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
