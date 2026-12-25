import { HintPill } from './click-hint';
import { AudioControlGroup } from './audio-control-group';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import type { CharacterScript } from '@/lib/learning-preferences';
import { DetailExampleReference } from './detail-example-reference';
import { MeaningText } from './meaning-text';
import { SourceInfo } from './source-info';
import { CopyHanzi } from './copy-hanzi';

/** Reading wrappers may already be wrapped or display:contents. Their current box width
 * is not their one-line requirement: sum the actual reading/audio/badge parts instead. */
export function detailInlineWidth(element: HTMLElement): number {
  // Keep fractional CSS pixels: rounding each item separately can accept a line
  // that is a fraction too wide, creating the unwanted intermediate pill row.
  if (!element.matches('.catalog-detail-reading, .multi-reading, .multi-reading-part')) return element.getBoundingClientRect().width;
  const children = Array.from(element.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
  const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
  return children.reduce((width, child) => width + detailInlineWidth(child), 0) + gap * Math.max(0, children.length - 1);
}

/** Shared heading for every detail form: the main hanzi hero on the left, with pinyin, audio
 *  controls and identity pills consecutively along its top-right line, the bookmark alone at
 *  the far right, and the translation directly below (wrapping cleanly without the pinyin).
 *  Long phrases or narrow viewports wrap the right-hand info block cleanly underneath the hero
 *  so the translation never gets squeezed.
 *  When the identity pills no longer fit on the reading line (they would wrap under the
 *  pinyin, above the translation), they move as one group below the translation instead.
 *  Usage notes follow the entire hero row, below both the hanzi and any wrapped pills. */
export function RecordDetailTitle({ hanzi, metadataSummary, metadataDetails, metadataCollapsed = true, hideCopy = false, glyphContent, pinyin, meaning, meaningNote, script, audio, chartLink, pinyinContent, meaningExtra, meaningContent, readingsInMeaning = false, pinyinFallback = 'Pinyin not recorded', meaningFallback = 'No English meaning recorded yet', forms, formSwitch, glyphClassName = '', pill, source, glyphAside, stateControl, category, compactHero = false, layout = 'record' }: {
  /** Compact sourced facts without topics; the full existing facts remain in the disclosure. */
  metadataSummary?: ReactNode;
  metadataDetails?: ReactNode;
  /** Facts start folded on every face; opening never changes the face or writing session. */
  metadataCollapsed?: boolean;
  /** Phrases and idioms: a smaller hanzi hero, so the reading and translation keep room beside
   *  it; idioms (always four characters) sit between the phrase size and the full word size. */
  compactHero?: false | 'phrase' | 'idiom';
  /** Fixed category control immediately before the bookmark; never part of wrapping identity pills. */
  category?: ReactNode;
  /** Recall masks the answer; never expose it through clipboard controls. */
  hideCopy?: boolean;
  /** Entry state, e.g. its bookmark; always last in the right-aligned identity group. */
  stateControl?: ReactNode;
  /** Shown right after the main hanzi and its source ⓘ (e.g. the memory-picture preview). */
  glyphAside?: ReactNode;
  /** 'practice' (Practice headings) puts the identity pills and the details arrow on their own
   *  line above the hanzi — pills left, arrow right — and the reading with its translation to
   *  the right of the hanzi, the translation below the pinyin. */
  layout?: 'record' | 'practice';
  /** Practice-style form switch (RadicalForms layout="switch") shown on its own row below the
   *  meaning, while the single hanzi above shows the selected form. Radical detail cards use it. */
  formSwitch?: ReactNode;
  /** Identity ink for the single hanzi (e.g. card-ink-radical for a radical form's gold). */
  glyphClassName?: string;
  /** Record-specific source or gloss note (e.g. per-reading dictionary attribution or BabelStone
   *  identifier), shown behind an ⓘ in the top-right pills row rather than on the hanzi hero. */
  source?: ReactNode;
  /** Replaces the pinyin text + single speaker, e.g. one speaker per reading (MultiReadingSpeakers). */
  pinyinContent?: ReactNode;
  /** Follows the translation at the end of its text, on the same line (the shared "+N meanings"
   *  pill): the heading leads with the record's primary sense, and the pill opens the form
   *  listing the further senses. */
  meaningExtra?: ReactNode;
  /** Replaces the single meaning line, e.g. one meaning per reading (了 le / liǎo). */
  meaningContent?: ReactNode;
  /** The meaningContent already labels each reading with its own speaker (ReadingMeanings
   *  `speaker`), so the separate pinyin line is omitted rather than repeating the readings. */
  readingsInMeaning?: boolean;
  /** Identity pill (e.g. Radical #N) pinned to the top right of the heading, beside the main hanzi. */
  pill?: ReactNode;
  /** Radical family tiles: when given they replace the single hanzi, sitting between pinyin and meaning (as in Practice). */
  forms?: ReactNode;
  hanzi: string;
  /** Replaces the plain hanzi text inside the main glyph (e.g. phrase characters wrapped for hover pairing). */
  glyphContent?: ReactNode;
  pinyin?: string | null;
  meaning?: string | null;
  /** Grey italic usage/grammar note spanning the heading below the hero and wrapped pills. */
  meaningNote?: ReactNode;
  script?: CharacterScript | undefined;
  audio?: ReactNode;
  /** Sound chart link (SoundChartLink) placed just after the speaker, single readings only. */
  chartLink?: ReactNode;
  pinyinFallback?: string;
  meaningFallback?: string;
}) {
  const traditional = script === 'Traditional';
  const headStyle = { '--detail-chars': String(hanzi.length || 1) } as CSSProperties;
  // A tile holding one glyph is always drawn as a square box (styles.css
  // .catalog-detail-glyph-row > strong[data-single-glyph]): its side follows the glyph size,
  // never the glyph's advance width, so a narrow form (an Ext-D part, a stroke) is never
  // squeezed into a rectangle. Multi-character headwords keep the wide box. The string
  // content decides the count when it replaces the plain hanzi text, because a numbered
  // BabelStone tile shows either one private-use glyph or its `{id}` label.
  const singleGlyph = Array.from(typeof glyphContent === 'string' ? glyphContent : hanzi).length === 1;
  // Numbered BabelStone IDs/PUA drawings are not copyable lexical hanzi.
  // Keep the stamp's spacing even while Recall removes the clipboard control.
  const copyable = /[\p{Script=Han}]/u.test(hanzi);
  const copyStamp = !hideCopy && copyable ? <CopyHanzi text={hanzi}/> : null;
  // Pills-fit check (record layout): compares the reading line's free width with the pills'
  // one-line width, measured where they currently sit, so the decision is the same whether
  // they are beside the reading or already below the translation and never flips back and
  // forth. Re-measured on every render and whenever the line, reading or pills resize.
  const rowRef = useRef<HTMLDivElement>(null);
  const pillsRef = useRef<HTMLSpanElement>(null);
  const [pillsBelow, setPillsBelow] = useState(false);
  const canMovePills = layout === 'record' && !readingsInMeaning && Boolean(traditional || pill);
  useLayoutEffect(() => {
    if (!canMovePills) { setPillsBelow(false); return; }
    const measure = () => {
      const row = rowRef.current; const pills = pillsRef.current;
      if (!row || !pills) return;
      const gapOf = (el: Element) => parseFloat(getComputedStyle(el).columnGap) || 0;
      const lineWidth = (el: Element, skip?: Element) => {
        const items = Array.from(el.children).filter((c): c is HTMLElement => c instanceof HTMLElement && c !== skip);
        return items.reduce((sum, c) => sum + detailInlineWidth(c), 0) + gapOf(el) * Math.max(0, items.length - 1);
      };
      const others = lineWidth(row, pills);
      const needed = others + (others > 0 ? gapOf(row) : 0) + lineWidth(pills);
      const style = getComputedStyle(row);
      const available = row.getBoundingClientRect().width - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0) - (parseFloat(style.borderLeftWidth) || 0) - (parseFloat(style.borderRightWidth) || 0);
      // Narrow layouts give the corner its own row (or put all data under the tile).
      // Do not use that newly freed space to move identity pills back above the
      // translation: narrowing has one transition, not a second reversal.
      setPillsBelow(cornerAboveReading || infoBelow || needed > available);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    for (const el of [rowRef.current, pillsRef.current, ...(rowRef.current ? Array.from(rowRef.current.children) : [])]) if (el) observer.observe(el);
    return () => observer.disconnect();
  });
  // Reserved top-right corner: the category tag + bookmark always sit on the hero's first line.
  // While the reading block fits beside the hanzi they end its top line; once that block has
  // wrapped underneath (long phrase, narrow card) they are rendered in the hero row itself,
  // right-aligned, so they never drop below the hanzi. The corner's
  // width is also published as --detail-state-reserve so the hanzi shrinks to leave it room.
  const headRef = useRef<HTMLDivElement>(null);
  const heroRowRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<HTMLSpanElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [summaryBelow, setSummaryBelow] = useState(false);
  const [metadataOpen, setMetadataOpen] = useState(!metadataCollapsed);
  useEffect(() => { setMetadataOpen(!metadataCollapsed); }, [metadataCollapsed, hanzi]);
  // Move only the lowest-priority summary first, not the reading/translation. Measure the
  // actual translation lines and intrinsic summary width independently of its current slot.
  useLayoutEffect(() => {
    if (!metadataDetails) return;
    const measure = () => {
      const info = infoRef.current; const summary = summaryRef.current;
      if (!info || !summary) return;
      const translation = info.querySelector<HTMLElement>('h2, .reading-meanings');
      const lineHeight = translation ? parseFloat(getComputedStyle(translation).lineHeight) : 0;
      const twoLines = Boolean(translation && lineHeight > 0 && translation.offsetHeight > lineHeight * 1.5);
      const items = Array.from(summary.children).filter((item): item is HTMLElement => item instanceof HTMLElement);
      const gap = parseFloat(getComputedStyle(summary).columnGap) || 0;
      const needed = items.reduce((width, item) => width + item.scrollWidth, 0) + gap * Math.max(0, items.length - 1);
      // The summary is below the reading/translation rows, so it may use the
      // full info width beneath the view selector and bookmark's reserved column.
      setSummaryBelow(infoBelow || twoLines || needed > info.clientWidth);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    for (const element of [infoRef.current, summaryRef.current, infoRef.current?.querySelector('h2, .reading-meanings')]) if (element) observer.observe(element);
    void document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  });
  const [infoBelow, setInfoBelow] = useState(false);
  const [cornerAboveReading, setCornerAboveReading] = useState(false);
  // The pills after the audio controls don't all fit on the first line beside the corner: they
  // then move together onto one line of their own under the reading (styles.css
  // .is-reading-wrapped), spanning the full block width, instead of wrapping one by one.
  const [readingWrapped, setReadingWrapped] = useState(false);
  const hasState = Boolean(category || stateControl);
  useLayoutEffect(() => {
    if (layout !== 'record' || !hasState) return;
    const measure = () => {
      const head = headRef.current; const row = heroRowRef.current; const info = infoRef.current; const state = stateRef.current;
      if (!head || !row || !info || !state) return;
      const hero = row.firstElementChild instanceof HTMLElement ? row.firstElementChild : null;
      if (!hero || hero === info) return;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      head.style.setProperty('--detail-state-reserve', `${Math.min(160, state.offsetWidth + gap)}px`);
      head.style.setProperty('--detail-hero-height', `${hero.offsetHeight}px`);
      // Uncapped corner width: translation and identity pills stop short of it;
      // the lower metadata summary is deliberately exempt from that reservation.
      head.style.setProperty('--detail-state-column', `${state.offsetWidth + gap}px`);
      // One rule for both arrangements: the reading block sits beside the hanzi exactly when
      // the hanzi (and any aside) leave it its 200px starting width, as the row's own wrapping
      // decides while the corner is inside that block. Never read back from where the block
      // currently sits, or the heading could stay stacked after the card has grown wider.
      const lead = Array.from(row.children).filter((c): c is HTMLElement => c instanceof HTMLElement && c !== info && c !== state);
      const infoBasis = parseFloat(getComputedStyle(info).flexBasis) || 200;
      const needed = lead.reduce((sum, c) => sum + c.offsetWidth + gap, 0) + infoBasis;
      // The reading and its audio controls must also stay on one line beside the hanzi, next to
      // the reserved corner: if the audio group would wrap under the pinyin, the whole block
      // (reading, translation, pills) goes below the hanzi instead. Summed from the parts' own
      // widths, so the answer is the same wherever the block currently sits.
      const reading = info.querySelector<HTMLElement>('.catalog-detail-reading');
      // Several readings arrive as one wrapping group (readings, separators, "+N readings"
      // badge): measure its own parts, or the group's wrapped width would always seem to fit.
      const group = reading?.children.length === 1 ? reading.querySelector<HTMLElement>(':scope > .multi-reading') : null;
      const measured = group ?? reading;
      const allParts = measured ? Array.from(measured.children).filter((c): c is HTMLElement => c instanceof HTMLElement) : [];
      // Only the pinyin and its audio controls must share the first line with the corner
      // (owner 2026-12-22): the pills after them ("Secondary reading", "+N readings") may wrap
      // onto their own line beside the hanzi, so they never push the block below it.
      const lastAudio = allParts.reduce((last, part, index) => part.matches('.catalog-detail-audio-group') ? index : last, -1);
      const parts = lastAudio >= 0 ? allParts.slice(0, lastAudio + 1) : allParts;
      const readingGap = measured ? parseFloat(getComputedStyle(measured).columnGap) || 0 : 0;
      const readingWidth = parts.reduce((sum, c) => sum + c.offsetWidth, 0) + readingGap * Math.max(0, parts.length - 1);
      const leadWidth = lead.reduce((sum, c) => sum + c.offsetWidth + gap, 0);
      const readingNeeded = parts.length > 1 ? leadWidth + readingWidth + gap + state.offsetWidth : 0;
      // Split senses need room for their audio label AND readable translation, not just the 200px basis.
      const labels = Array.from(info.querySelectorAll<HTMLElement>('.reading-meaning-label'));
      const labelWidth = labels.reduce((width, label) => Math.max(width, label.scrollWidth), 0);
      const splitNeeded = labels.length ? leadWidth + labelWidth + 14 + 160 + gap + state.offsetWidth : 0;
      // Paired reading lines (PairedReadings: 发 fā … → 發 / fà / fǎ hair → 髮) stay beside the
      // hanzi while their widest reading label still leaves a readable translation column.
      const paired = Array.from(info.querySelectorAll<HTMLElement>('.paired-reading-label'));
      const pairedWidth = paired.reduce((width, label) => Math.max(width, label.scrollWidth), 0);
      const pairedNeeded = paired.length ? leadWidth + pairedWidth + 14 + 160 + gap + state.offsetWidth : 0;
      const below = labels.length > 1 || (hero.offsetHeight > 0 && Math.max(needed, readingNeeded, splitNeeded, pairedNeeded) > row.clientWidth + 0.5);
      // A single-glyph card can keep its data beside the tile by giving the corner
      // its own first line. Measure both rows independently, not their combined width.
      // Long headwords and split reading/meaning layouts retain the full-width fallback.
      const cornerAbove = below && singleGlyph && !forms && !labels.length && !paired.length
        && leadWidth + lead.reduce((width, item) => width + (parseFloat(getComputedStyle(item).marginInlineEnd) || 0), 0)
          + Math.max(160, readingWidth, state.offsetWidth) <= row.clientWidth + 0.5;
      setCornerAboveReading(cornerAbove);
      setInfoBelow(below && !cornerAbove);
      // Summed from the parts' own widths, so the answer never depends on the current arrangement.
      const audioGroups = allParts.filter(part => part.matches('.catalog-detail-audio-group')).length;
      const allWidth = allParts.reduce((sum, c) => sum + c.offsetWidth, 0) + readingGap * Math.max(0, allParts.length - 1);
      setReadingWrapped(!below && audioGroups === 1 && lastAudio < allParts.length - 1 && leadWidth + allWidth + gap + state.offsetWidth > row.clientWidth + 0.5);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    for (const el of [heroRowRef.current, infoRef.current, stateRef.current, heroRowRef.current?.firstElementChild, ...Array.from(infoRef.current?.querySelector('.catalog-detail-reading')?.children ?? []), ...Array.from(infoRef.current?.querySelector('.catalog-detail-reading > .multi-reading')?.children ?? [])]) if (el) observer.observe(el);
    return () => observer.disconnect();
  });
  const stateCorner = hasState && <span ref={stateRef} className="catalog-detail-state">{category}{stateControl}</span>;
  // Identity pills sit immediately after the pinyin + audio controls; the bookmark stays alone
  // at the far right of the top row.
  const identityPills = (traditional || pill) && <span ref={pillsRef} className={`catalog-detail-pills${pillsBelow && canMovePills ? ' is-below' : ''}`}>
    {traditional && <HintPill className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</HintPill>}
    {pill && <span className="catalog-detail-pill">{pill}</span>}
  </span>;
  const audioControls = (audio || chartLink) && <AudioControlGroup>{audio}{chartLink}</AudioControlGroup>;
  const summary = metadataDetails && <div ref={summaryRef} className="record-metadata-summary">
    {metadataSummary}
    {metadataDetails && <CollapsibleTrigger asChild><Button variant="ghost" size="sm" className="record-metadata-trigger">Facts<ChevronDown className={metadataOpen ? 'is-open' : ''}/></Button></CollapsibleTrigger>}
  </div>;
  const pillsGroup = (traditional || pill || stateControl) && <span className={`catalog-detail-pills${stateControl ? ' has-state-control' : ''}`}>
    {traditional && <HintPill className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</HintPill>}
    {pill && <span className="catalog-detail-pill">{pill}</span>}
    {stateControl}
  </span>;
  // Practice arrangement (layout="practice"): the identity pills carry their own line above the
  // hanzi, and the hanzi + reading/meaning
  // reuse the shared DetailExampleReference (.glyph-usage-reference / .glyph-usage-facts) so
  // spacing and two-line wrapping match the detail example cards everywhere else.
  if (layout === 'practice') return <div className="catalog-detail-title is-practice">
    <div className="catalog-detail-head" style={headStyle}>
      <div className="catalog-detail-identity-row">
        {pillsGroup}
        {glyphAside}
      </div>
      <DetailExampleReference className="catalog-detail-glyph-row">
        {forms ?? <strong lang="zh-CN" data-single-glyph={singleGlyph ? '' : undefined} data-copy-space={copyable ? '' : undefined} className={[traditional ? 'traditional-character' : '', glyphClassName].filter(Boolean).join(' ') || undefined}>{glyphContent ?? hanzi}{copyStamp}</strong>}
        {source && <SourceInfo inline className="detail-footnote">{source}</SourceInfo>}
        <div className="glyph-usage-facts">
          {!readingsInMeaning && <span className="catalog-detail-pinyin-row">
            <span className="catalog-detail-reading">{pinyinContent ?? <><span className="pinyin">{pinyin || pinyinFallback}</span>{audio}{chartLink}</>}</span>
          </span>}
          {!meaningContent && <h2><MeaningText text={meaning || meaningFallback} qualifierPills="senses"/>{meaningExtra}</h2>}
          {(meaningContent || readingsInMeaning) && (meaningContent ?? <h2><MeaningText text={meaning || meaningFallback} qualifierPills="senses"/>{meaningExtra}</h2>)}
        </div>
      </DetailExampleReference>
    </div>
    {formSwitch && <div className="catalog-detail-forms">{formSwitch}</div>}
  </div>;
   return <Collapsible open={metadataOpen} onOpenChange={setMetadataOpen} className={`catalog-detail-title${compactHero ? ` is-compact-hero is-${compactHero}-hero` : ''}`}>
    <div className="catalog-detail-head" style={headStyle} ref={headRef}>
      {/* Hero row: the main hanzi (with optional aside) on the left; beside it, pinyin + audio +
          identity pills (+ optional record-specific source ⓘ) consecutively on the top line, the
          bookmark alone at the far right, and the translation directly underneath. */}
      <div className={`catalog-detail-glyph-row${infoBelow && hasState ? ' has-state-corner' : ''}${cornerAboveReading ? ' has-corner-above-reading' : ''}`} ref={heroRowRef}>
        {forms ?? <strong lang="zh-CN" data-single-glyph={singleGlyph ? '' : undefined} data-copy-space={copyable ? '' : undefined} className={[traditional ? 'traditional-character' : '', glyphClassName].filter(Boolean).join(' ') || undefined}>{glyphContent ?? hanzi}{copyStamp}</strong>}
        {glyphAside}
        {infoBelow && stateCorner}
        <div className="catalog-detail-info" ref={infoRef}>
          {(!readingsInMeaning || identityPills || source || stateControl || category) && <div className={`catalog-detail-top-row${readingWrapped && !infoBelow ? ' is-reading-wrapped' : ''}`}>
            {(!readingsInMeaning || identityPills || source) && <div className="catalog-detail-pinyin-row" ref={rowRef}>
              {/* Pinyin and its audio controls stay together, followed directly by identity pills and any record-specific source ⓘ. */}
              {!readingsInMeaning && <span className="catalog-detail-reading">{pinyinContent ?? <><span className="pinyin">{pinyin || pinyinFallback}</span>{audioControls}</>}</span>}
              {!(pillsBelow && canMovePills) && identityPills}
              {source && <SourceInfo inline className="detail-footnote">{source}</SourceInfo>}
            </div>}
            {!infoBelow && stateCorner}
          </div>}
          {meaningContent ?? <h2><MeaningText text={meaning || meaningFallback} qualifierPills="senses"/>{meaningExtra}</h2>}
          {pillsBelow && canMovePills && identityPills}
          {!summaryBelow && summary}
        </div>
      </div>
      {summaryBelow && summary}
      {meaningNote && <p className="catalog-detail-meaning-note">{meaningNote}</p>}
    </div>
    {metadataDetails && <CollapsibleContent className="record-metadata-drawer">{metadataDetails}</CollapsibleContent>}
    {/* Kept outside the head so the head's large-glyph sizing never reaches the switch tiles. */}
    {formSwitch && <div className="catalog-detail-forms">{formSwitch}</div>}
   </Collapsible>;
}
