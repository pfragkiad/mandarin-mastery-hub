import { type ReactNode } from 'react';
import { RecordDetailTitle } from './record-detail-title';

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
export function PracticeHeader({ glyph, glyphNode, glyphClassName = '', hideGlyph = false, reading, meaning, pills, forms, after }: { glyph: string; glyphNode?: ReactNode; glyphClassName?: string; hideGlyph?: boolean; reading: ReactNode; meaning: ReactNode; pills?: ReactNode; forms?: ReactNode; after?: ReactNode }) {
  return <header className={`practice-header${forms ? ' has-forms' : ''}`}>
    <h1 className="practice-title sr-only">Write{' '}<span className={`practice-title-glyph${hideGlyph ? ' sr-only' : ''}`}>{glyph}</span></h1>
    {/* Reuse the record heading and selector, rather than maintaining another visible
        Write-heading layout. Recall retains an empty glyph box, never the answer. */}
    <RecordDetailTitle hanzi={glyph}
      glyphContent={hideGlyph ? <span className="practice-title-glyph is-blurred" aria-hidden="true">{glyphNode ?? glyph}</span> : <span className="practice-title-glyph">{glyphNode ?? glyph}</span>}
      glyphClassName={hideGlyph ? '' : glyphClassName}
      pinyinContent={reading}
      {...(typeof meaning === 'string' ? { meaning } : { meaningContent: <h2>{meaning}</h2> })}
      pill={pills} formSwitch={forms} layout="practice"/>
    {after}
  </header>;
}
