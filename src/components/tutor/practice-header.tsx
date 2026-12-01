import { type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { MoreHorizontal, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { detailTrail } from '@/lib/detail-trail';
import { openDetailsHint } from '@/lib/tile-hints';
import type { CharactersSearch } from './characters-page';
import type { VocabularySearch } from '@/routes/vocabulary';
import { DetailsIcon } from './practice-icons';
import { RecordDetailTitle } from './record-detail-title';

/** Where the title's details link leads: the practised record's own library card — a Glyphs
 *  card (tab + exact record id, plus the family form key for a radical variant, which the
 *  radical card focuses) or a Vocabulary word/phrase. Built by the caller from exact record
 *  membership, never from shape. */
export type PracticeDetails = { to: '/characters'; search: CharactersSearch } | { to: '/vocabulary'; search: VocabularySearch };

// Practice detail heading, shared by character, word and stroke practice.
// The outer DetailSheet owns Back/Close; RecordDetailTitle owns hero, reading and selector.
// Inputs: exact glyph/interactive glyph content, recorded reading and meaning, identity
// pills and the shared form selector. Only Print has a local menu; the outer sheet
// owns Back/Close. Recall keeps the hero on the page but blurs it past reading (see
// .practice-title-glyph.is-blurred) while keeping reading and meaning; the form tiles blur
// with the same ratio (see FormSwitchGlyph).
export function PracticeHeader({ glyph, glyphNode, glyphClassName = '', hideGlyph = false, reading, meaning, pills, forms, onPrint, printDisabled = false, after, details }: { details?: PracticeDetails | undefined; glyph: string; glyphNode?: ReactNode; glyphClassName?: string; hideGlyph?: boolean; reading: ReactNode; meaning: ReactNode; pills?: ReactNode; forms?: ReactNode; onPrint: () => void; printDisabled?: boolean; after?: ReactNode }) {
  return <header className={`practice-header${forms ? ' has-forms' : ''}`}>
    <div className="practice-header-top">

      <Button variant="outline" size="sm" className="practice-print-button" disabled={printDisabled} onClick={onPrint}><Printer/>Print sheet</Button>
      {/* Phones keep the same action behind a compact overflow menu. */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="practice-more-button" aria-label="More actions"><MoreHorizontal/></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end"><DropdownMenuItem disabled={printDisabled} onSelect={onPrint}><Printer/>Print sheet</DropdownMenuItem></DropdownMenuContent>
      </DropdownMenu>
    </div>
    {/* Reuse the record heading and selector, rather than maintaining another visible
        Write-heading layout. Recall retains an empty glyph box, never the answer. */}
    <h1 className="practice-title sr-only">Write{' '}<span className={`practice-title-glyph${hideGlyph ? ' sr-only' : ''}`}>{glyph}</span></h1>
    <RecordDetailTitle hanzi={glyph}
      glyphContent={hideGlyph ? <span className="practice-title-glyph is-blurred" aria-hidden="true">{glyphNode ?? glyph}</span> : <span className="practice-title-glyph">{glyphNode ?? glyph}</span>}
      glyphClassName={hideGlyph ? '' : glyphClassName}
      pinyinContent={reading}
      {...(typeof meaning === 'string' ? { meaning } : { meaningContent: <h2>{meaning}</h2> })}
      pill={pills} formSwitch={forms}
      glyphAside={details ? <PracticeDetailsLink details={details} glyph={glyph} hideGlyph={hideGlyph}/> : undefined}/>
    {after}
  </header>;
}

// The details icon beside the title. Recall names no glyph in its hint so the answer stays
// hidden until the learner chooses to open the card. Clicking leaves this practice page as
// the only details-trail step, so the window's Back returns here (as Decomposition links do).
function PracticeDetailsLink({ details, glyph, hideGlyph }: { details: PracticeDetails; glyph: string; hideGlyph: boolean }) {
  const kind = details.to === '/vocabulary' ? (details.search.tab ?? 'word') : (details.search.tab ?? 'Characters');
  const hint = hideGlyph ? 'Click to open details' : openDetailsHint(glyph, kind);
  const note = () => detailTrail.replace({ label: hideGlyph ? 'Practice' : `Practice (${glyph})`, href: window.location.href });
  const common = { className: 'detail-arrow-link practice-details-link', title: hint, 'aria-label': hint, onClick: note, children: <DetailsIcon aria-hidden="true"/> };
  return details.to === '/characters'
    ? <Link to="/characters" search={details.search} {...common}/>
    : <Link to="/vocabulary" search={details.search} {...common}/>;
}
