import { type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { detailTrail } from '@/lib/detail-trail';
import { openDetailsHint } from '@/lib/tile-hints';
import type { CharactersSearch } from './characters-page';
import type { VocabularySearch } from '@/routes/vocabulary';
import { RecordDetailTitle } from './record-detail-title';

/** Where the title's details link leads: the practised record's own library card — a Glyphs
 *  card (tab + exact record id, plus the family form key for a radical variant, which the
 *  radical card focuses) or a Vocabulary word/phrase. Built by the caller from exact record
 *  membership, never from shape. */
export type PracticeDetails = { to: '/characters'; search: CharactersSearch } | { to: '/vocabulary'; search: VocabularySearch };

// Practice detail heading, shared by character, word and stroke practice.
// The outer DetailSheet owns Back/Close; RecordDetailTitle owns hero, reading and selector.
// Inputs: exact glyph/interactive glyph content, recorded reading and meaning, identity
// pills and the shared form selector. The printable sheet is a footer action
// (practice-sheet.tsx PracticePrintAction), so the heading carries only the record's own
// content. Recall keeps the hero on the page but blurs it past reading (see
// .practice-title-glyph.is-blurred) while keeping reading and meaning; the form tiles blur
// with the same ratio (see FormSwitchGlyph).
export function PracticeHeader({ glyph, glyphNode, glyphClassName = '', hideGlyph = false, reading, meaning, pills, forms, after, details }: { details?: PracticeDetails | undefined; glyph: string; glyphNode?: ReactNode; glyphClassName?: string; hideGlyph?: boolean; reading: ReactNode; meaning: ReactNode; pills?: ReactNode; forms?: ReactNode; after?: ReactNode }) {
  return <header className={`practice-header${forms ? ' has-forms' : ''}`}>
    <h1 className="practice-title sr-only">Write{' '}<span className={`practice-title-glyph${hideGlyph ? ' sr-only' : ''}`}>{glyph}</span></h1>
    {/* Reuse the record heading and selector, rather than maintaining another visible
        Write-heading layout. Recall retains an empty glyph box, never the answer. */}
    <RecordDetailTitle hanzi={glyph}
      glyphContent={hideGlyph ? <span className="practice-title-glyph is-blurred" aria-hidden="true">{glyphNode ?? glyph}</span> : <span className="practice-title-glyph">{glyphNode ?? glyph}</span>}
      glyphClassName={hideGlyph ? '' : glyphClassName}
      pinyinContent={reading}
      {...(typeof meaning === 'string' ? { meaning } : { meaningContent: <h2>{meaning}</h2> })}
      pill={pills} formSwitch={forms} layout="practice"
      glyphAside={details ? <PracticeDetailsLink details={details} glyph={glyph} hideGlyph={hideGlyph}/> : undefined}/>
    {after}
  </header>;
}

// The details arrow beside the title: the same plain top-right open-details arrow the library
// cards use (styles.css .card-open-arrow in the shared --record-arrow-ink), never the framed
// square glyph. Recall names no glyph in its hint so the answer stays hidden until the learner
// chooses to open the card. Clicking leaves this practice page as the only details-trail step,
// so the window's Back returns here (as Decomposition links do).
function PracticeDetailsLink({ details, glyph, hideGlyph }: { details: PracticeDetails; glyph: string; hideGlyph: boolean }) {
  const kind = details.to === '/vocabulary' ? (details.search.tab ?? 'word') : (details.search.tab ?? 'Characters');
  const hint = hideGlyph ? 'Click to open details' : openDetailsHint(glyph, kind);
  const note = () => detailTrail.replace({ label: hideGlyph ? 'Practice' : `Practice (${glyph})`, href: window.location.href });
  const common = { className: 'practice-details-link', title: hint, 'aria-label': hint, onClick: note, children: <ArrowUpRight aria-hidden="true"/> };
  return details.to === '/characters'
    ? <Button asChild variant="ghost" size="icon" className="card-open-arrow"><Link to="/characters" search={details.search} {...common}/></Button>
    : <Button asChild variant="ghost" size="icon" className="card-open-arrow"><Link to="/vocabulary" search={details.search} {...common}/></Button>;
}
