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
  if (meaningElement(el)?.style.fontSize || pinyinElement(el)?.style.fontSize) return;
  if (meaningClipped(el)) shrinkUntilUnclipped(el);
  else shrinkTrailingLine(el);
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
    resetSmallCardMetadata(cards.map(c => c.el));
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
    for (const c of cards) if (!c.fit) finishFit(c.el);
    layoutSmallCardMetadata(cards.map(c => c.el));
    syncSmallCardHeadBands(cards.map(c => c.el));
  }
}

/** Small grid cards put the shared bookmark in the header band of their right-edge strip
 * (styles.css .small-card-bookmark) and start the chevron's clickable area where that band
 * ends. The header can wrap to a second line on a narrow card, so the band is measured from
 * the header's own box instead of assumed from its min-height. A card whose header collapsed
 * into the reading line keeps the CSS token band. */
export function syncSmallCardHeadBands(bodies: readonly HTMLElement[]) {
  for (const body of bodies) {
    const card = body.closest<HTMLElement>('.glyph-parent-card');
    if (!card || !card.querySelector(':scope > .small-card-bookmark')) continue;
    const header = smallCardHeader(body);
    if (!header || header.hasAttribute('data-header-empty')) continue;
    const edge = parseFloat(getComputedStyle(card).paddingTop) || 0;
    const height = header.getBoundingClientRect().height;
    if (height > 0) card.style.setProperty('--small-card-head-band', `${Math.round(edge + height)}px`);
  }
}

/** Keep rank and pills in React's header DOM; only their visual position changes.
 * Measure after the shared body fit, then place the complete metadata beside the
 * reading only when every card in that visual row can keep it on one line. No cloning,
 * reparenting, pronunciation changes or per-card React updates are involved. */
const SMALL_CARD_METADATA = ':scope > .component-reuse-label, :scope > .pinyin-character-ranks, :scope > .word-hsk-id, :scope > .sentence-style-pill';
function smallCardHeader(body: HTMLElement): HTMLElement | null {
  return body.closest('.glyph-usage-example, .glyph-parent-card')?.querySelector<HTMLElement>(':scope > .example-card-meta') ?? null;
}

/** The movable metadata is deliberately direct header content: paired ranks move as
 * one unit. Phrase/idiom categories travel with their ranks; other cards' contextual
 * topics and the details arrow keep their own places; a Same-as note becomes the
 * card's footer (CSS) whenever the header would otherwise be empty. */
export function smallCardMetadataItems(header: HTMLElement): HTMLElement[] {
  const selector = header.closest('.detail-sentence-card')
    ? `${SMALL_CARD_METADATA}, :scope > .example-card-topic`
    : SMALL_CARD_METADATA;
  return Array.from(header.querySelectorAll<HTMLElement>(selector));
}

export function resetSmallCardMetadata(bodies: readonly HTMLElement[]) {
  for (const body of bodies) {
    const header = smallCardHeader(body);
    if (!header) continue;
    delete header.dataset['metadataInline'];
    delete header.dataset['headerEmpty'];
    for (const item of smallCardMetadataItems(header)) {
      item.style.removeProperty('--small-metadata-left');
      item.style.removeProperty('--small-metadata-top');
    }
  }
}

export function layoutSmallCardMetadata(bodies: readonly HTMLElement[]) {
  const candidates = bodies.map(body => {
    const header = smallCardHeader(body);
    const metadata = header ? smallCardMetadataItems(header) : [];
    const reading = body.querySelector<HTMLElement>('.example-pinyin-row, .sentence-pinyin');
    const facts = reading?.closest<HTMLElement>('.glyph-usage-facts, .sentence-reading');
    const readingBox = reading?.getBoundingClientRect();
    const available = facts?.getBoundingClientRect();
    const widths = metadata.map(item => item.getBoundingClientRect().width);
    const gap = header ? parseFloat(getComputedStyle(header).columnGap) || 6 : 6;
    const needed = widths.reduce((sum, width) => sum + width + gap, 0);
    // Phrase/idiom readings can take a full-width line below Hanzi and still have
    // room for metadata. Judge that line's actual space, not the Hanzi's stacking.
    const stackedHeader = body.hasAttribute('data-stacked') && !body.closest('.detail-sentence-card');
    // A contextual label already reserves this header row: keep its pills and
    // ranks there rather than crowding the reading and leaving a half-empty header.
    const occupiedHeader = header && Array.from(header.children).some(child =>
      !metadata.includes(child as HTMLElement) && !child.classList.contains('detail-arrow-link') &&
      !child.classList.contains('exact-glyph-label') && Boolean(child.textContent?.trim()));
    const blocked = occupiedHeader || stackedHeader || (metadata.length > 0 && (
      !reading || !readingBox || !available || readingBox.width <= 0 ||
      lineCount(reading) > 1 || readingBox.right + needed > available.right + 1
    ));
    return { body, header, metadata, reading, widths, gap, top: rowKey({ el: body, shrinkText: false }), stacked: blocked };
  });
  const headersOnly = synchronizedRowStacks(candidates);
  // Three passes — write the header state, read every final position, write the offsets —
  // so a long list is laid out once here instead of once per card.
  const placed = candidates.filter((candidate, index) => {
    const { body, header, metadata, reading } = candidate;
    if (headersOnly[index] || !header || !metadata.length || !reading) return false;
    if (!body.closest('.glyph-parent-card')) return false;
    header.dataset['metadataInline'] = '';
    const onlyMetadataAndArrow = Array.from(header.children).every(child => metadata.some(item => item === child) || child.classList.contains('detail-arrow-link')
      // The Same-as note leaves the header for the card footer once the rank sits beside the reading.
      || child.classList.contains('exact-glyph-label'))
      && Array.from(header.childNodes).every(node => node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim());
    if (onlyMetadataAndArrow) header.dataset['headerEmpty'] = '';
    return true;
  });
  // Removing an empty header may move the reading up; measure its final position.
  const boxes = placed.map(({ body, reading }) => {
    const card = body.closest<HTMLElement>('.glyph-parent-card')!;
    return { readingBox: reading!.getBoundingClientRect(), origin: card.getBoundingClientRect(), clientLeft: card.clientLeft, clientTop: card.clientTop };
  });
  for (const [index, { metadata, widths, gap }] of placed.entries()) {
    const box = boxes[index];
    if (!box) continue;
    let left = box.readingBox.right - box.origin.left - box.clientLeft + gap;
    for (const [itemIndex, item] of metadata.entries()) {
      item.style.setProperty('--small-metadata-left', `${left}px`);
      item.style.setProperty('--small-metadata-top', `${box.readingBox.top + box.readingBox.height / 2 - box.origin.top - box.clientTop}px`);
      left += (widths[itemIndex] ?? 0) + gap;
    }
  }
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

/**
 * Shrink the translation until a last line of one or two words joins the line above, keeping the
 * first size that removes it. The trigger is measured once, at the view's size, so the search
 * only ever aims at the line the user is asking about.
 */
function shrinkTrailingLine(open: HTMLElement) {
  const meaning = meaningElement(open);
  if (!meaning) return;
  resetMeaningFont(open);
  const lines = lineCount(meaning);
  if (lines < 2) return;
  const trailing = trailingWordsOnLastLine(meaning);
  if (trailing === null || trailing > MAX_TRAILING_WORDS) return;
  for (const step of MEANING_FONT_STEPS) {
    resetMeaningFont(open);
    if (!applyMeaningFont(open, step)) continue;
    if (lineCount(meaning) < lines) return;
  }
  resetMeaningFont(open);
}

/** Words on the translation's last line, or null when either measurement is unavailable. */
function trailingWordsOnLastLine(el: HTMLElement): number | null {
  const words = (el.textContent ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;
  const lastWidth = lastLineWidth(el);
  if (lastWidth === null) return null;
  const widths: number[] = [];
  for (let count = 1; count <= MAX_TRAILING_WORDS && count <= words.length; count += 1) {
    const width = inlineWidth(el, words.slice(-count).join(' '));
    if (width === null) return null;
    widths.push(width);
  }
  return trailingWordCount(lastWidth, widths);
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

/** Width the same text would need on one line, in the translation's own font. */
function inlineWidth(el: HTMLElement, text: string): number | null {
  try {
    const style = getComputedStyle(el);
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
    document.body.appendChild(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width;
  } catch {
    return null;
  }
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
