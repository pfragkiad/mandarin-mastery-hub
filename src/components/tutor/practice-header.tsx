import { type ReactNode } from 'react';
import { RecordDetailTitle } from './record-detail-title';
import { RecallRevealTarget, requestRecallReveal } from './recall-reveal';

// Practice detail heading, shared by character, word and stroke practice.
// The outer DetailSheet owns Back/Close; RecordDetailTitle owns hero, reading and selector.
// Inputs: exact glyph/interactive glyph content, recorded reading and meaning, identity
// pills and the shared form selector. The printable sheet is a footer action
// (practice-sheet.tsx PracticePrintAction), so the heading carries only the record's own
// content. Recall keeps the hero on the page but blurs it past reading (see
// .practice-title-glyph.is-blurred) while keeping reading and meaning; the form tiles blur
// with the same ratio (see FormSwitchGlyph).
// The heading carries no top-right arrow: Practice is already the practised record's own
// writing card, so leaving it happens through the sheet's Back/Close only.
export function PracticeHeader({ glyph, glyphNode, glyphBadge, glyphClassName = '', hideGlyph = false, revealed, reading, meaning, pills, forms, after }: { glyph: string; glyphNode?: ReactNode; glyphBadge?: ReactNode; glyphClassName?: string; hideGlyph?: boolean; revealed?: string | undefined; reading: ReactNode; meaning: ReactNode; pills?: ReactNode; forms?: ReactNode; after?: ReactNode }) {
  return <header className={`practice-header${forms ? ' has-forms' : ''}`}>
    <h1 className="practice-title sr-only">Write{' '}<span className={`practice-title-glyph${hideGlyph ? ' sr-only' : ''}`}>{glyph}</span></h1>
    {/* Reuse the record heading and selector, rather than maintaining another visible
        Write-heading layout. Recall retains an empty glyph box, never the answer. */}
    <RecordDetailTitle hanzi={glyph} glyphBadge={!hideGlyph ? glyphBadge : undefined}
      glyphContent={hideGlyph ? <RecallRevealTarget multiCharacter={Array.from(glyph).filter(char => /\p{Script=Han}/u.test(char)).length > 1} onReveal={() => requestRecallReveal('standalone-practice')}>{glyphNode ? <span className="practice-title-glyph is-blurred" aria-hidden="true">{glyphNode}</span> : <RecallHeadword text={glyph} revealed={revealed ?? ''}/>}</RecallRevealTarget> : <span className="practice-title-glyph">{glyphNode ?? glyph}</span>}
      glyphClassName={hideGlyph ? '' : glyphClassName}
      pinyinContent={reading}
      {...(typeof meaning === 'string' ? { meaning } : { meaningContent: <h2>{meaning}</h2> })}
      pill={pills} formSwitch={forms}/>
    {after}
  </header>;
}

/** Full Recall completion is record-wide: every distinct Han character must be finished.
 *  Repeated characters count once; punctuation never substitutes for an unfinished character. */
export function recallHeadwordComplete(text: string, revealed: string) {
  const han = Array.from(text).filter(char => /\p{Script=Han}/u.test(char));
  const shown = new Set(Array.from(revealed));
  return han.length > 0 && han.every(char => shown.has(char));
}

/** Recall's hidden headword. Everything is blurred past reading until a character is finished;
 *  `revealed` (the distinct characters written from memory) then shows every occurrence of
 *  each of them at once, so a repeated character (爸爸) never stays half hidden. Punctuation
 *  stays blurred until the whole text is revealed. */
export function RecallHeadword({ text, revealed }: { text: string; revealed: string }) {
  const chars = Array.from(text);
  const han = chars.filter(char => /\p{Script=Han}/u.test(char));
  const shown = new Set(Array.from(revealed));
  if (!han.some(char => shown.has(char))) return <span className="practice-title-glyph is-blurred" aria-hidden="true">{text}</span>;
  const all = recallHeadwordComplete(text, revealed);
  return <span className="practice-title-glyph" aria-hidden="true">{chars.map((char, index) => all || shown.has(char)
    ? <span key={index} className="recall-revealed-glyph">{char}</span>
    : <span key={index} className="practice-title-glyph is-blurred">{char}</span>)}</span>;
}
