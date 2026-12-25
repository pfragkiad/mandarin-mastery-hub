import { useLayoutEffect, type DependencyList, type RefObject } from 'react';
import { detailResizeActive, onDetailResizeEnd } from './detail-resize';

/**
 * Side-by-side library card bodies: every Glyphs and Vocabulary card.
 *
 * Purpose: CSS lays the card body out with the hanzi box (or the row of form boxes, one row of
 * up to six) on the left and the pinyin+audio line over the translation on its right, which
 * saves two text lines. That only works when everything fits there uncut, so this hook measures
 * the side layout and, when it doesn't fit, marks the body `data-stacked`; CSS then stacks
 * box(es) / pinyin+audio / translation (styles.css "Library card body").
 *
 * Inputs: `ref` — the card's `.word-open` body; `enabled` — false to keep the side layout
 * unmeasured; `deps` — whatever changes the text or box size (record, visible lines, font
 * style, view, number of forms).
 * State: only DOM attributes and one inline font size on the translation, set directly (re-measured
 * on every resize and after web fonts settle), so measuring never rerenders the results grid.
 *
 * Fit means: the boxes aren't squeezed or pushed past the card edge, the pinyin stays on one
 * line with its speaker beside it, and the translation needs at most two lines (so the text
 * column is no taller than the box). The check always starts from the side layout, so the
 * result is stable.
 *
 * Translation font steps: a translation whose last line carries only one or two words costs the
 * card a whole line for almost nothing, so before that line is accepted the hook tries the
 * translation one pixel smaller at a time (MEANING_FONT_STEPS, never below MEANING_FONT_FLOOR)
 * until the short line joins the line above. It is tried first while deciding whether the side
 * layout can be kept at all — one line fewer is often exactly what the side layout needed — and
 * then again in whichever layout won. If no step removes the line, the translation keeps the
 * view's own size. The same steps run before an ellipsis is accepted: a translation still clipped
 * in the chosen layout (clamped lines, or one word wider than its column) is tried smaller first.
 *
 * Options (every library grid card — Glyphs, Words/Phrases and the Start random cards): `shrinkText`
 * adds a last attempt before stacking with pinyin and translation together up to
 * SIDE_TEXT_MAX_SHRINK smaller; `rowSync` stacks a whole grid row once any of its cards stacks
 * (see "Row sync" below).
 *
 * Tricky logic: the CSS base size has to be read with the inline override removed, so every step
 * starts by clearing it; the last line's word count is inferred from its measured width against
 * clones of the last one and two words, because the translation is rendered through MeaningText
 * and its text is split across nested spans.
 */
/** Opt-in extras used by the library grid cards (glyph and word/phrase cards alike). */
export type SideFitOptions = {
  /** Before stacking, also try the pinyin and translation together a few pixels smaller. */
  shrinkText?: boolean;
  /** Stack visual rows together (in libraries and detail-example grids) when one card in the row stacks. */
  rowSync?: boolean;
  /** Custom natural-layout measurement for small example bodies; true means stacked. */
  fit?: (el: HTMLElement) => boolean;
};

export function useSideFit(ref: RefObject<HTMLElement | null>, enabled: boolean, deps: DependencyList, options: SideFitOptions = {}) {
  const { shrinkText = false, rowSync = false } = options;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!enabled) { delete el.dataset['stacked']; resetTextFonts(el); return; }
    const card: FitCard = { el, shrinkText, ...(options.fit ? { fit: options.fit } : {}) };
    let alive = true;
    // Row-synced cards are laid out together per grid (see flushRows); others measure alone.
    const measure = () => { if (!alive || detailResizeActive(el)) return; if (rowSync) { card.dirty = true; scheduleRow(card); } else { fitSelf(card); finishFit(el); } };
    if (rowSync) { rowCards.add(card); sharedObserver()?.observe(el); }
    measure();
    // Fonts already settled when this card was measured change nothing: only re-measure
    // when a font really finished loading since (fontEpoch), not once more per card.
    const epoch = fontEpoch();
    void document.fonts?.ready.then(() => { if (!rowSync || epoch !== fontEpoch()) measure(); });
    // The card's handwritten web font can load lazily AFTER fonts.ready resolved; without
    // this, a card that failed the fit check in the wider fallback font stayed stacked forever.
    document.fonts?.addEventListener('loadingdone', measure);
    const observer = !rowSync && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    const stopResizeEnd = onDetailResizeEnd(el, measure);
    return () => {
      alive = false;
      stopResizeEnd();
      document.fonts?.removeEventListener('loadingdone', measure);
      observer?.disconnect();
      if (rowSync) {
        rowCards.delete(card);
        sharedObserver()?.unobserve?.(el);
        // Show fewer removes the extra cards: reconsider the remaining grid even
        // when none of those cards changes width or triggers ResizeObserver.
        scheduleRow(card);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, shrinkText, rowSync, ...deps]);
}

/** `dirty`, `width`, `own` and `rowStacked` are flushRows' cache for cards with a custom
 *  `fit`: a card whose content and width did not change keeps its measured result, so adding
 *  cards to a long list measures the new cards instead of every card again. */
type FitCard = { el: HTMLElement; shrinkText: boolean; fit?: (el: HTMLElement) => boolean; dirty?: boolean; width?: number; own?: boolean; rowStacked?: boolean };

/** Counts finished web-font loads, so cards can tell whether fonts changed since their fit. */
let fontLoads = 0;
let fontListening = false;
function fontEpoch(): number {
  if (!fontListening && typeof document !== 'undefined' && document.fonts?.addEventListener) {
    fontListening = true;
    document.fonts.addEventListener('loadingdone', () => { fontLoads += 1; });
  }
  return fontLoads;
}

/**
 * One card's own best layout, starting from the side layout: keep it as is, else a smaller
 * translation, else (shrinkText) pinyin and translation together a few pixels smaller, else stack.
 * Returns true when the card had to stack. Leaves the winning font sizes applied.
 */
function fitSelf({ el, shrinkText, fit }: FitCard): boolean {
  if (fit) return fit(el);
  delete el.dataset['stacked'];
  resetTextFonts(el);
  if (sideLayoutFits(el)) return false;
  // The side layout is lost because something is cut or too tall: a smaller translation may
  // need one line fewer and keep it, so try those steps before stacking.
  for (const step of MEANING_FONT_STEPS) {
    // Each step is measured from the view's own size, so clear the previous step first.
    resetTextFonts(el);
    if (!applyMeaningFont(el, step)) continue;
    if (sideLayoutFits(el)) return false;
  }
  if (shrinkText) {
    // Usually the pinyin line is what's too wide beside the box ("wǒ shòu gòu le" + speaker):
    // shrink pinyin and translation by the same few pixels, never more than SIDE_TEXT_MAX_SHRINK.
    resetTextFonts(el);
    const max = sideTextMaxStep(fontPx(pinyinElement(el)));
    for (let step = 1; step <= max; step += 1) {
      resetTextFonts(el);
      applyPinyinFont(el, step);
      applyMeaningFont(el, Math.min(step, Math.max(0, fontPx(meaningElement(el)) - MEANING_FONT_FLOOR)));
      if (sideLayoutFits(el)) return false;
    }
  }
  el.dataset['stacked'] = '';
  resetTextFonts(el);
  return true;
}

/**
 * Second pass in the chosen layout: stacked (or side) translations still clamp in grid cards, so a
 * clipped one tries the smaller steps before the ellipsis is accepted, and a 1-2 word last line
 * tries to join the line above. A size that just saved the side layout is final.
 */
function finishFit(el: HTMLElement) {
  finishFitAll([el]);
}

/**
 * The finishing pass for a whole grid at once. Tricky logic: measuring one card at a time
 * (write a size, read the lines, next card) makes the browser lay the page out again for every
 * read, which took hundreds of milliseconds on a card with many examples. Here every card is
 * read first, then every probe / size is written, then everything is read again, so the page
 * is laid out a handful of times per grid. Each card still gets exactly the result of the
 * one-card pass: a translation's line count depends only on its own width and size.
 */
function finishFitAll(els: readonly HTMLElement[]) {
  const open = els.filter(el => !(meaningElement(el)?.style.fontSize || pinyinElement(el)?.style.fontSize));
  // Read phase: nothing is written until every card has been measured.
  const clipped = open.filter(el => meaningClipped(el));
  const candidates = open.flatMap(el => clipped.includes(el) ? [] : trailingCandidate(el));
  // Write the hidden one-line probes for every card, then read them all together.
  for (const item of candidates) for (const probe of item.probes) document.body.appendChild(probe);
  let unresolved = candidates.filter(item => {
    const widths = item.probes.map(probe => probe.getBoundingClientRect().width);
    return trailingWordCount(item.lastWidth, widths) <= MAX_TRAILING_WORDS;
  });
  for (const item of candidates) for (const probe of item.probes) probe.remove();
  // Keep the first size that removes the short last line; each step starts from the view's size.
  for (const step of MEANING_FONT_STEPS) {
    const tried = unresolved.filter(item => {
      const size = meaningFontSize(item.base, step);
      if (size === null) { item.meaning.style.removeProperty('font-size'); return false; }
      item.meaning.style.fontSize = `${size}px`;
      return true;
    });
    const joined = new Set(tried.filter(item => lineCount(item.meaning) < item.lines));
    unresolved = unresolved.filter(item => !joined.has(item));
  }
  for (const item of unresolved) item.meaning.style.removeProperty('font-size');
  for (const el of clipped) shrinkUntilUnclipped(el);
}

type TrailingCandidate = { meaning: HTMLElement; lines: number; lastWidth: number; base: number; probes: HTMLElement[] };

/** One card's measurements for the short-last-line check (reads only), or nothing when it has
 *  a single line, a single word or no measurable layout. */
function trailingCandidate(open: HTMLElement): TrailingCandidate[] {
  const meaning = meaningElement(open);
  if (!meaning) return [];
  const lines = lineCount(meaning);
  if (lines < 2) return [];
  const words = (meaning.textContent ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return [];
  const lastWidth = lastLineWidth(meaning);
  if (lastWidth === null) return [];
  try {
    const style = getComputedStyle(meaning);
    const probes: HTMLElement[] = [];
    for (let count = 1; count <= MAX_TRAILING_WORDS && count <= words.length; count += 1) probes.push(inlineProbe(style, words.slice(-count).join(' ')));
    return [{ meaning, lines, lastWidth, base: parseFloat(style.fontSize) || 0, probes }];
  } catch {
    return []; // measurement unavailable (tests)
  }
}

/* ---- Row sync -------------------------------------------------------------------------------
 * Tricky logic: whether a card stacks depends on its own text, so neighbours in one row could
 * mix side and stacked bodies. Row-synced cards are therefore laid out per grid in one
 * microtask (before paint, so no flicker): every card first finds its own layout (fitSelf), then
 * cards are grouped into rows by their top edge and, if any card of a row stacked, the others are
 * stacked too with their font steps cleared, and finally each card runs its stacked/side
 * finishing pass. One shared ResizeObserver feeds all of them, so a window resize lays a grid out
 * once rather than once per card. The end state is deterministic, so the observer settles. */
const rowCards = new Set<FitCard>();
const pendingGrids = new Set<Element>();
let flushQueued = false;
let observer: ResizeObserver | null | undefined;

function sharedObserver(): ResizeObserver | null {
  if (observer !== undefined) return observer;
  observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(entries => {
    for (const entry of entries) {
      const card = Array.from(rowCards).find(c => c.el === entry.target);
      if (!card || detailResizeActive(card.el)) continue;
      // A height change is the fit's own result; only a new width can change the fit.
      const width = entry.contentRect.width;
      const previous = card.width;
      card.width = width;
      // The first report after mounting only records the width the card was already fitted at.
      if (card.fit && !card.dirty && card.own !== undefined && (previous === undefined || Math.abs(previous - width) < 0.5)) continue;
      card.dirty = true;
      scheduleRow(card);
    }
  });
  return observer;
}

/**
 * The grid a card lays out with: the parent of its `.word-card`. Start random cards each sit in
 * their own one-card wrapper, so there the real grid is the Start row (.overview-discovery-row)
 * holding glyph and word cards side by side, and they sync across it like library cards.
 */
function gridOf(el: HTMLElement): Element {
  return el.closest('.overview-discovery-row') ?? el.closest('.expandable-character-grid') ?? el.closest('.kangxi-identity-rows') ?? el.closest('.lesson-hint-records') ?? el.closest('.word-card')?.parentElement ?? el;
}

/**
 * Lets a text-changing fitter (use-sense-trim) measure a row-synced card in its side layout
 * and then have the row laid out again. Returns null for cards this module does not row-sync.
 * Why: the stack decision and the sense trim each react to the same resize; without one fixed
 * order the card ended stacked with every sense, or side by side with fewer, depending on
 * whether the window had just been narrowed or widened.
 */
export function sideFitSession(el: HTMLElement): { unstack: () => void; refit: () => void } | null {
  const card = Array.from(rowCards).find(c => c.el === el);
  if (!card || card.fit) return null;
  return {
    unstack: () => { delete el.dataset['stacked']; resetTextFonts(el); },
    refit: () => { card.dirty = true; scheduleRow(card); },
  };
}

function scheduleRow(card: FitCard) {
  pendingGrids.add(gridOf(card.el));
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(flushRows);
}

function flushRows() {
  flushQueued = false;
  const grids = Array.from(pendingGrids);
  pendingGrids.clear();
  for (const grid of grids) {
    if (detailResizeActive(grid)) { pendingGrids.add(grid); continue; }
    const cards = Array.from(rowCards).filter(c => c.el.isConnected && gridOf(c.el) === grid);
    // Cards with a custom fit reuse their measured result while content and width are
    // unchanged; a card that was stacked only for its row is measured again, because its own
    // side layout (and font steps) must come back if the row no longer stacks.
    const own = new Map(cards.map(c => {
      if (c.fit && !c.dirty && !c.rowStacked && c.own !== undefined) return [c, c.own] as const;
      const stacked = fitSelf(c);
      c.dirty = false; c.own = stacked; c.rowStacked = false;
      return [c, stacked] as const;
    }));
    const natural = cards.map(c => ({ top: rowKey(c), stacked: own.get(c) ?? false }));
    // Every grid (libraries and detail-example grids alike) synchronizes stacking
    // per visual row so a tall card in one row does not force other rows to stack.
    const stacked = synchronizedRowStacks(natural);
    for (const [index, c] of cards.entries()) {
      if (!own.get(c) && stacked[index]) { c.el.dataset['stacked'] = ''; resetTextFonts(c.el); c.rowStacked = true; }
    }
    finishFitAll(cards.filter(c => !c.fit).map(c => c.el));
    syncSmallCardHeadBands(cards.map(c => c.el));
  }
}

/** Small grid cards keep rank and pills in a permanent header shared with the bookmark.
 * The chevron starts below that band. Contextual notes can make the header taller, so
 * measure its actual box rather than assuming the rank/pill min-height. */
export function syncSmallCardHeadBands(bodies: readonly HTMLElement[]) {
  for (const body of bodies) {
    const card = body.closest<HTMLElement>('.glyph-parent-card');
    if (!card || !card.querySelector(':scope > .small-card-bookmark')) continue;
    const header = smallCardHeader(body);
    if (!header) continue;
    const edge = parseFloat(getComputedStyle(card).paddingTop) || 0;
    const height = header.getBoundingClientRect().height;
    if (height > 0) card.style.setProperty('--small-card-head-band', `${Math.round(edge + height)}px`);
  }
}

function smallCardHeader(body: HTMLElement): HTMLElement | null {
  return body.closest('.glyph-usage-example, .glyph-parent-card')?.querySelector<HTMLElement>(':scope > .example-card-meta') ?? null;
}

/** Row decision: only visual companions in the same row inherit a stacked layout. */
export function synchronizedRowStacks(cards: readonly { top: number; stacked: boolean }[]): boolean[] {
  const rows = new Set(cards.filter(card => card.stacked).map(card => Math.round(card.top)));
  return cards.map(card => rows.has(Math.round(card.top)));
}

/** Cards of one visual row share their top edge (rounded against sub-pixel layout). */
function rowKey(card: FitCard): number {
  return Math.round((card.el.closest('.word-card, .glyph-usage-example, .glyph-parent-card') ?? card.el).getBoundingClientRect().top);
}

/** At most this share of the view's own size is taken off pinyin + translation to keep the side layout. */
export const SIDE_TEXT_MAX_SHRINK = 0.25;

/** Largest whole-pixel step for the pinyin (18px → 4), never below the floor. */
export function sideTextMaxStep(basePx: number): number {
  return Math.max(0, Math.min(Math.floor(basePx * SIDE_TEXT_MAX_SHRINK), Math.floor(basePx) - MEANING_FONT_FLOOR));
}

function pinyinElement(open: HTMLElement): HTMLElement | null {
  return open.querySelector<HTMLElement>('.pinyin-text');
}

/** Every reading's pinyin (glyph cards with several readings show one .pinyin-text per reading). */
function pinyinElements(open: HTMLElement): HTMLElement[] {
  return Array.from(open.querySelectorAll<HTMLElement>('.pinyin-text, .glyph-usage-facts .pinyin'));
}

function fontPx(el: HTMLElement | null): number {
  return el ? parseFloat(getComputedStyle(el).fontSize) || 0 : 0;
}

function applyPinyinFont(open: HTMLElement, step: number) {
  if (step <= 0) return;
  // Read every size first, then write, so all readings shrink by the same step from their own size.
  const sizes = pinyinElements(open).map(pinyin => [pinyin, fontPx(pinyin)] as const);
  for (const [pinyin, size] of sizes) pinyin.style.fontSize = `${size - step}px`;
}

/** Hand pinyin and translation back to the view's own sizes. */
function resetTextFonts(open: HTMLElement) {
  resetMeaningFont(open);
  for (const pinyin of pinyinElements(open)) pinyin.style.removeProperty('font-size');
}

/** True when the body (already in its side layout) shows the box, pinyin and translation uncut. */
function sideLayoutFits(open: HTMLElement): boolean {
  // Only judge when the side layout actually applies (CSS grid); otherwise leave it alone.
  if (getComputedStyle(open).display !== 'grid') return true;
  // Form boxes stay in one unwrapped, unshrinking row in the side layout, so a row too wide
  // for the card pushes the text column past the body's edge. Measure the body, not individual
  // tiles: word/phrase copy stamps deliberately overhang their boxes, just like glyph stamps.
  // Comparing a word tile's scrollWidth wrongly stacked even 爱 / love; like and its whole row.
  if (open.scrollWidth > open.clientWidth + 1) return false;
  const text = open.querySelector<HTMLElement>('.pinyin-text');
  if (text) {
    if (lineCount(text) > 1) return false;
    // The reading is squeezed narrower than its own letters (icons to its right — speaker, sound
    // link, memory picture — or the card's right-hand icon column took the room): the letters
    // then spill under the speaker, so the side layout does not fit.
    if (text.scrollWidth > text.clientWidth + 1) return false;
    // The speaker wrapped under the reading.
    const speaker = open.querySelector<HTMLElement>('.pinyin .tile-speaker');
    if (speaker && speaker.getBoundingClientRect().top >= text.getBoundingClientRect().bottom - 1) return false;
  }
  // Library grid cards keep each graphical reference value beside its label, stacking the body
  // when the side column cannot.
  if (open.closest('.library-list-view')) {
    for (const line of open.querySelectorAll<HTMLElement>('.babelstone-variant-lines .graphical-structural-variant')) {
      const label = line.querySelector<HTMLElement>('.graphical-structural-words');
      const value = line.querySelector<HTMLElement>('.babelstone-part-ref');
      if (label && value && value.getBoundingClientRect().top >= label.getBoundingClientRect().bottom - 1) return false;
    }
  }
  const meaning = meaningElement(open);
  // Single-tile glyph cards (one form box) may keep a three-line translation beside the box;
  // every other card stacks once the translation would need a third line there.
  const maxLines = open.closest('.catalog-card.few-forms') ? 3 : 2;
  if (meaning && (meaningClipped(open) || lineCount(meaning) > maxLines)) return false;
  return true;
}

/**
 * True when the translation shows an ellipsis: lines hidden by the line clamp (taller than its
 * box), or a single word wider than the column (e.g. "insignificant" beside three form boxes),
 * which the clamp cuts horizontally with an ellipsis instead of wrapping.
 */
function meaningClipped(open: HTMLElement): boolean {
  const meaning = meaningElement(open);
  if (!meaning) return false;
  return meaning.scrollHeight > meaning.clientHeight + 1 || meaning.scrollWidth > meaning.clientWidth + 1;
}

/** Try the smaller translation sizes until nothing is clipped; keep the view's size if none helps. */
function shrinkUntilUnclipped(open: HTMLElement) {
  for (const step of MEANING_FONT_STEPS) {
    resetMeaningFont(open);
    if (!applyMeaningFont(open, step)) continue;
    if (!meaningClipped(open)) return;
  }
  resetMeaningFont(open);
}

/** How many pixels smaller the translation may go, and no smaller than this. */
export const MEANING_FONT_STEPS = [1, 2] as const;
export const MEANING_FONT_FLOOR = 10;
/** A last line of at most this many words is worth shrinking the translation for. */
export const MAX_TRAILING_WORDS = 2;

/** The translation's size at one step below the view's own, or null once the floor is reached. */
export function meaningFontSize(basePx: number, step: number): number | null {
  const size = basePx - step;
  return size >= MEANING_FONT_FLOOR ? size : null;
}

/**
 * How many words sit on the translation's last line, from its measured width: the first of the
 * supplied widths (the last word, then the last two words) that the line fits inside wins, and a
 * line wider than all of them holds more words than measured.
 */
export function trailingWordCount(lastLineWidth: number, lastWordWidths: number[], tolerance = 1): number {
  for (let index = 0; index < lastWordWidths.length; index += 1) {
    if (lastLineWidth <= (lastWordWidths[index] ?? 0) + tolerance) return index + 1;
  }
  return lastWordWidths.length + 1;
}

function meaningElement(open: HTMLElement): HTMLElement | null {
  return open.querySelector<HTMLElement>('.word-meaning, .catalog-entry-meaning, .glyph-usage-meaning');
}

/** Put the translation one step below the view's size; false when that would cross the floor. */
function applyMeaningFont(open: HTMLElement, step: number): boolean {
  const meaning = meaningElement(open);
  if (!meaning) return false;
  if (step <= 0) return true;
  const size = meaningFontSize(parseFloat(getComputedStyle(meaning).fontSize) || 0, step);
  if (size === null) return false;
  meaning.style.fontSize = `${size}px`;
  return true;
}

/** Hand the translation back to the size the view's own CSS gives it. */
function resetMeaningFont(open: HTMLElement) {
  meaningElement(open)?.style.removeProperty('font-size');
}

/** Width of the translation's lowest line box, or null when nothing is laid out. */
function lastLineWidth(el: HTMLElement): number | null {
  try {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = Array.from(range.getClientRects()).filter(rect => rect.width > 0);
    if (!rects.length) return null;
    const step = (parseFloat(getComputedStyle(el).fontSize) || 12) * 0.6;
    const bottom = Math.max(...rects.map(rect => rect.top));
    const onLast = rects.filter(rect => rect.top >= bottom - step);
    return Math.max(...onLast.map(rect => rect.right)) - Math.min(...onLast.map(rect => rect.left));
  } catch {
    return null; // measurement unavailable (tests)
  }
}

/** Hidden probe holding the same text on one line, in the translation's own font; the caller
 *  attaches it, reads its width and removes it again. */
function inlineProbe(style: CSSStyleDeclaration, text: string): HTMLElement {
  const probe = document.createElement('span');
  probe.style.fontFamily = style.fontFamily;
  probe.style.fontSize = style.fontSize;
  probe.style.fontWeight = style.fontWeight;
  probe.style.fontStyle = style.fontStyle;
  probe.style.fontVariant = style.fontVariant;
  probe.style.letterSpacing = style.letterSpacing;
  probe.style.textTransform = style.textTransform;
  probe.style.whiteSpace = 'pre';
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.left = '-9999px';
  probe.textContent = text;
  return probe;
}

/** Rendered line count of an element's inline content (clusters line-box tops). */
export function lineCount(el: HTMLElement): number {
  try {
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = Array.from(range.getClientRects()).filter(rect => rect.width > 0).map(rect => rect.top).sort((a, b) => a - b);
    if (!tops.length) return 1;
    // Rects on one line differ by a few px (nested spans); a new line starts ≥ ~1 line height lower.
    const step = (parseFloat(getComputedStyle(el).fontSize) || 12) * 0.6;
    let lines = 0;
    let last = -Infinity;
    for (const top of tops) if (top - last > step) { lines += 1; last = top; }
    return lines;
  } catch {
    return 1; // measurement unavailable (tests): keep the side layout
  }
}
