import { type CSSProperties, type ReactNode } from 'react';
import type { CharacterScript } from '@/lib/learning-preferences';
import { DetailExampleReference } from './detail-example-reference';
import { MeaningText } from './meaning-text';
import { SourceInfo } from './source-info';
import { CopyHanzi } from './copy-hanzi';

/** Shared heading for every detail form: the main hanzi hero on the left, with pinyin, audio
 *  controls and identity pills consecutively along its top-right line, the bookmark alone at
 *  the far right, and the translation directly below (wrapping cleanly without the pinyin).
 *  Long phrases or narrow viewports wrap the right-hand info block cleanly underneath the hero
 *  so the translation never gets squeezed. */
export function RecordDetailTitle({ hanzi, hideCopy = false, glyphContent, pinyin, meaning, meaningNote, script, audio, chartLink, pinyinContent, meaningContent, readingsInMeaning = false, pinyinFallback = 'Pinyin not recorded', meaningFallback = 'No English meaning recorded yet', forms, formSwitch, glyphClassName = '', pill, source, glyphAside, stateControl, layout = 'record' }: {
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
  /** Usage/grammar note shown directly below the translation line in the same font (detail cards only). */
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
  const copyStamp = !hideCopy && /[\p{Script=Han}]/u.test(hanzi) ? <CopyHanzi text={hanzi}/> : null;
  // Identity pills sit immediately after the pinyin + audio controls; the bookmark stays alone
  // at the far right of the top row.
  const identityPills = (traditional || pill) && <span className="catalog-detail-pills">
    {traditional && <span className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</span>}
    {pill && <span className="catalog-detail-pill">{pill}</span>}
  </span>;
  const audioControls = (audio || chartLink) && <span className="catalog-detail-audio-group">{audio}{chartLink}</span>;
  const pillsGroup = (traditional || pill || stateControl) && <span className={`catalog-detail-pills${stateControl ? ' has-state-control' : ''}`}>
    {traditional && <span className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</span>}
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
        {forms ?? <strong lang="zh-CN" data-single-glyph={singleGlyph ? '' : undefined} className={[traditional ? 'traditional-character' : '', glyphClassName].filter(Boolean).join(' ') || undefined}>{glyphContent ?? hanzi}{copyStamp}</strong>}
        {source && <SourceInfo inline className="detail-footnote">{source}</SourceInfo>}
        <div className="glyph-usage-facts">
          {!readingsInMeaning && <span className="catalog-detail-pinyin-row">
            <span className="catalog-detail-reading">{pinyinContent ?? <><span className="pinyin">{pinyin || pinyinFallback}</span>{audio}{chartLink}</>}</span>
          </span>}
          {!meaningContent && <h2><MeaningText text={meaning || meaningFallback}/></h2>}
          {(meaningContent || readingsInMeaning) && (meaningContent ?? <h2><MeaningText text={meaning || meaningFallback}/></h2>)}
        </div>
      </DetailExampleReference>
    </div>
    {formSwitch && <div className="catalog-detail-forms">{formSwitch}</div>}
  </div>;
   return <div className="catalog-detail-title">
    <div className="catalog-detail-head" style={headStyle}>
      {/* Hero row: the main hanzi (with optional aside) on the left; beside it, pinyin + audio +
          identity pills (+ optional record-specific source ⓘ) consecutively on the top line, the
          bookmark alone at the far right, and the translation directly underneath. */}
      <div className="catalog-detail-glyph-row">
        {forms ?? <strong lang="zh-CN" data-single-glyph={singleGlyph ? '' : undefined} className={[traditional ? 'traditional-character' : '', glyphClassName].filter(Boolean).join(' ') || undefined}>{glyphContent ?? hanzi}{copyStamp}</strong>}
        {glyphAside}
        <div className="catalog-detail-info">
          {(!readingsInMeaning || identityPills || source || stateControl) && <div className="catalog-detail-top-row">
            {(!readingsInMeaning || identityPills || source) && <div className="catalog-detail-pinyin-row">
              {/* Pinyin and its audio controls stay together, followed directly by identity pills and any record-specific source ⓘ. */}
              {!readingsInMeaning && <span className="catalog-detail-reading">{pinyinContent ?? <><span className="pinyin">{pinyin || pinyinFallback}</span>{audioControls}</>}</span>}
              {identityPills}
              {source && <SourceInfo inline className="detail-footnote">{source}</SourceInfo>}
            </div>}
            {stateControl && <span className="catalog-detail-state">{stateControl}</span>}
          </div>}
          {meaningContent ?? <h2><MeaningText text={meaning || meaningFallback}/></h2>}
          {meaningNote && <p className="catalog-detail-meaning-note">{meaningNote}</p>}
        </div>
      </div>
    </div>
    {/* Kept outside the head so the head's large-glyph sizing never reaches the switch tiles. */}
    {formSwitch && <div className="catalog-detail-forms">{formSwitch}</div>}
   </div>;
}
