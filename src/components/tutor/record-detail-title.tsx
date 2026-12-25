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
  if (!element.matches('.catalog-detail-reading, .multi-reading, .multi-reading-part')) {
    // Pinyin is the one part that may wrap (a sentence reading below the hanzi). Its
    // one-line width is read with wrapping switched off for the measurement only, so the
    // answer is the same whichever arrangement is currently shown.
    if (!element.matches('.pinyin')) return element.getBoundingClientRect().width;
    const saved = element.getAttribute('style');
    element.style.cssText += ';white-space:nowrap;flex:none;width:max-content;max-width:none';
    const width = element.getBoundingClientRect().width;
    if (saved === null) element.removeAttribute('style'); else element.setAttribute('style', saved);
    return width;
  }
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
export function RecordDetailTitle({ hanzi, metadataSummary, metadataDetails, metadataCollapsed = true, hideCopy = false, glyphContent, glyphBadge, pinyin, meaning, meaningNote, script, audio, chartLink, pinyinContent, meaningExtra, meaningContent, readingsInMeaning = false, pinyinFallback = 'Pinyin not recorded', meaningFallback = 'No English meaning recorded yet', forms, formSwitch, glyphClassName = '', pill, source, glyphAside, stateControl, category, compactHero = false, layout = 'record' }: {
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
  /** Independent corner identity hint; never part of the glyph quick-card target. */
  glyphBadge?: ReactNode;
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
  // Identity pills (Traditional + Radical) always follow the reading inside the pinyin row:
  // beside it when the line has room, otherwise on the next line directly below the pinyin
  // and above the translation, exactly like a decomposition tile. The row's own wrapping
  // decides (owner 2026-12-25), so there is no measured state that could differ between
  // narrowing and widening.
  // Reserved top-right corner: the category tag + bookmark always sit on the hero's first line.
  // While the reading block fits beside the hanzi they end its top line; once that block has
  // wrapped underneath (long phrase, narrow card) they are rendered in the hero row itself,
  // right-aligned, so they never drop below the hanzi. The corner's
  // width is also published as --detail-state-reserve so the hanzi shrinks to leave it room.
  const headRef = useRef<HTMLDivElement>(null);
  const heroRowRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<HTMLSpanElement>(null);
  const [metadataOpen, setMetadataOpen] = useState(!metadataCollapsed);
  useEffect(() => { setMetadataOpen(!metadataCollapsed); }, [metadataCollapsed, hanzi]);
  const [infoBelow, setInfoBelow] = useState(false);
  const [cornerAboveReading, setCornerAboveReading] = useState(false);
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
      // One rule for both arrangements: the reading block sits beside the hanzi exactly when
      // the hanzi (and any aside) leave it its 200px starting width, as the row's own wrapping
      // decides while the corner is inside that block. Never read back from where the block
      // currently sits, or the heading could stay stacked after the card has grown wider.
      const lead = Array.from(row.children).filter((c): c is HTMLElement => c instanceof HTMLElement && c !== info && c !== state);
      const infoBasis = parseFloat(getComputedStyle(info).flexBasis) || 200;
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
      // Pinyin, audio and the reading pills ("Secondary reading", "+N readings") are one
      // unbreakable block (owner 2026-12-25): the whole block is what must fit, so there is
      // no intermediate arrangement where only its pills wrap.
      // Natural one-line widths (detailInlineWidth), never the boxes as currently laid out:
      // the same width must give the same arrangement while narrowing and while widening.
      const readingWidth = measured && allParts.length ? detailInlineWidth(measured) : 0;
      // The hanzi tile's own margin (room for its copy stamp) is part of what it occupies.
      const leadWidth = lead.reduce((sum, c) => sum + c.offsetWidth + gap + (parseFloat(getComputedStyle(c).marginInlineEnd) || 0), 0);
      const needed = leadWidth + infoBasis;
      const readingNeeded = readingWidth ? leadWidth + readingWidth + gap + state.offsetWidth : 0;
      // Traditional + Radical pills are one unbreakable block too: wherever it sits, the
      // column beside the hanzi must be able to hold it whole.
      const pillGroup = info.querySelector<HTMLElement>('.catalog-detail-pills');
      const pillItems = pillGroup ? Array.from(pillGroup.children).filter((c): c is HTMLElement => c instanceof HTMLElement) : [];
      const pillsWidth = pillItems.reduce((sum, item) => sum + item.getBoundingClientRect().width, 0)
        + (pillGroup ? parseFloat(getComputedStyle(pillGroup).columnGap) || 0 : 0) * Math.max(0, pillItems.length - 1);
      // Split senses need room for their audio label AND readable translation, not just the 200px basis.
      const labels = Array.from(info.querySelectorAll<HTMLElement>('.reading-meaning-label'));
      const labelWidth = labels.reduce((width, label) => Math.max(width, label.scrollWidth), 0);
      const splitNeeded = labels.length ? leadWidth + labelWidth + 14 + 160 + gap + state.offsetWidth : 0;
      // Paired reading lines (PairedReadings: 发 fā … → 發 / fà / fǎ hair → 髮) stay beside the
      // hanzi while their widest reading label still leaves a readable translation column.
      const paired = Array.from(info.querySelectorAll<HTMLElement>('.paired-reading-label'));
      const pairedWidth = paired.reduce((width, label) => Math.max(width, label.scrollWidth), 0);
      const pairedNeeded = paired.length ? leadWidth + pairedWidth + 14 + 160 + gap + state.offsetWidth : 0;
      // Include the atomic facts row in the existing whole-block fit decision,
      // rather than giving its disclosure a separate wrap or relocation rule.
      // Summed from the row's own items: the row itself stretches to the block's width, so its
      // box (or scrollWidth) would report the stacked full-width arrangement and keep the block
      // below the hanzi after the card has grown wide again.
      const summary = info.querySelector<HTMLElement>('.record-metadata-summary');
      const summaryItems = summary ? Array.from(summary.children).filter((c): c is HTMLElement => c instanceof HTMLElement) : [];
      const summaryWidth = summaryItems.reduce((sum, item) => sum + item.getBoundingClientRect().width, 0)
        + (summary ? parseFloat(getComputedStyle(summary).columnGap) || 0 : 0) * Math.max(0, summaryItems.length - 1);
      // Wrapped under the pinyin the pills share that line with the corner's column.
      const pillsNeeded = pillsWidth ? leadWidth + pillsWidth + gap + state.offsetWidth : 0;
      const below = labels.length > 1 || (hero.offsetHeight > 0 && Math.max(needed, readingNeeded, splitNeeded, pairedNeeded, leadWidth + summaryWidth, pillsNeeded) > row.clientWidth + 0.5);
      // A single-glyph card can keep its data beside the tile by giving the corner
      // its own first line. Measure both rows independently, not their combined width.
      // Long headwords and split reading/meaning layouts retain the full-width fallback.
      const cornerAbove = below && singleGlyph && !forms && !labels.length && !paired.length
        && leadWidth + Math.max(160, readingWidth, state.offsetWidth, summaryWidth, pillsWidth) <= row.clientWidth + 0.5;
      setCornerAboveReading(cornerAbove);
      setInfoBelow(below && !cornerAbove);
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
  const identityPills = (traditional || pill) && <span className="catalog-detail-pills">
    {traditional && <HintPill className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</HintPill>}
    {pill && <span className="catalog-detail-pill">{pill}</span>}
  </span>;
  const audioControls = (audio || chartLink) && <AudioControlGroup>{audio}{chartLink}</AudioControlGroup>;
  const summary = metadataDetails && <div className="record-metadata-summary">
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
        {forms ?? <strong lang="zh-CN" data-single-glyph={singleGlyph ? '' : undefined} data-copy-space={copyable ? '' : undefined} className={[traditional ? 'traditional-character' : '', glyphClassName].filter(Boolean).join(' ') || undefined}>{glyphContent ?? hanzi}{copyStamp}{glyphBadge}</strong>}
        {source && <SourceInfo inline className="detail-footnote">{source}</SourceInfo>}
        <div className="glyph-usage-facts">
          {!readingsInMeaning && <span className="catalog-detail-pinyin-row">
            <span className="catalog-detail-reading">{pinyinContent ?? <><span className="pinyin">{pinyin || pinyinFallback}</span>{audio}{chartLink}</>}</span>
          </span>}
          {!meaningContent && <h2><MeaningText text={meaning || meaningFallback} qualifierPills="senses" tail={meaningExtra}/></h2>}
          {(meaningContent || readingsInMeaning) && (meaningContent ?? <h2><MeaningText text={meaning || meaningFallback} qualifierPills="senses" tail={meaningExtra}/></h2>)}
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
        {forms ?? <strong lang="zh-CN" data-single-glyph={singleGlyph ? '' : undefined} data-copy-space={copyable ? '' : undefined} className={[traditional ? 'traditional-character' : '', glyphClassName].filter(Boolean).join(' ') || undefined}>{glyphContent ?? hanzi}{copyStamp}{glyphBadge}</strong>}
        {glyphAside}
        {infoBelow && stateCorner}
        <div className="catalog-detail-info" ref={infoRef}>
          {(!readingsInMeaning || identityPills || source || stateControl || category) && <div className="catalog-detail-top-row">
            {(!readingsInMeaning || identityPills || source) && <div className="catalog-detail-pinyin-row">
              {/* Pinyin and its audio controls stay together, followed directly by identity pills and any record-specific source ⓘ. */}
              {!readingsInMeaning && <span className="catalog-detail-reading">{pinyinContent ?? <><span className="pinyin">{pinyin || pinyinFallback}</span>{audioControls}</>}</span>}
              {identityPills}
              {source && <SourceInfo inline className="detail-footnote">{source}</SourceInfo>}
            </div>}
            {!infoBelow && stateCorner}
          </div>}
          {/* The meanings pill is MeaningText's tail: bound to the translation's last word. */}
          {meaningContent ?? <h2><MeaningText text={meaning || meaningFallback} qualifierPills="senses" tail={meaningExtra}/></h2>}
          {/* Facts follow the translation block at every width; they wrap in place,
              never relocate independently to the tile’s left edge. */}
          {summary}
        </div>
      </div>
      {meaningNote && <p className="catalog-detail-meaning-note">{meaningNote}</p>}
    </div>
    {metadataDetails && <CollapsibleContent className="record-metadata-drawer">{metadataDetails}</CollapsibleContent>}
    {/* Kept outside the head so the head's large-glyph sizing never reaches the switch tiles. */}
    {formSwitch && <div className="catalog-detail-forms">{formSwitch}</div>}
   </Collapsible>;
}
