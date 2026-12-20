import { useMemo, type ReactNode } from 'react';
import { soundMeaningParts, radicalPartRoles, type PartRoles } from '@/lib/phonetic-semantic';
import { glyphIndex } from '@/lib/character-library';
import type { RadicalLink } from '@/lib/radical-identities';
import { useEtymologyView, useInheritedEtymology } from './etymology-section';
import { DecompositionGlyphFact, RadicalIdentityCards } from './radical-identity';
import { SourceInfo } from './source-info';

const SOURCE_NAMES: Record<PartRoles['sourceId'], string> = { howell: 'Howell', shuowen: 'Shuowen Jiezi' };

/**
 * Sound and meaning parts in a Characters detail card's facts row, immediately after Radical.
 * Each part uses the Radical fact's exact-record decomposition card, including its recorded
 * reading, speaker and meaning wrapped below. Howell's own wording sits on a separate
 * "In this character" line; it remains the meaning fallback only when no exact record exists.
 * A sound part labels that same recorded reading and speaker "Pronunciation clue".
 *
 * Inputs: the card's exact record ID and glyph, plus the existing Radical card and its
 * exact displayed glyphs. A matching role shares that card under a combined label;
 * nonmatching parts keep their own cards. The note loads lazily through the Etymology
 * tab's shared hooks. Roles come only from Howell's "A# + B" formula and Shuowen's 从X Y聲
 * formula (lib/phonetic-semantic.ts); nothing is guessed from the drawn breakdown. A simplified
 * character uses its traditional form's note only for the one-to-one pairs Etymology accepts.
 * Differing sources stay on separately labelled lines and the fact stays hidden in Recall.
 */
export function SoundMeaningFact({ recordId, glyph, radicalCard, radicalLabel, radicalGlyphs = [], radicals = [] }: {
  recordId: string; glyph: string; radicalCard?: ReactNode; radicalLabel?: ReactNode; radicalGlyphs?: string[]; radicals?: RadicalLink[];
}) {
  const view = useEtymologyView({ recordId, glyph }, true);
  const { form, inherited } = useInheritedEtymology(view, true);
  const own = view?.status === 'exact-headword' ? view : null;
  const source = own ?? inherited ?? null;
  const rows = useMemo(() => source ? soundMeaningParts(source.entries) : [], [source]);
  // Only the exact forms already displayed in Radical can absorb a source-stated role.
  // Keep differing source rows separate rather than hiding the whole role block.
  const { soundMatches, meaningMatches, sounds, meanings } = radicalPartRoles(rows, radicalCard ? radicalGlyphs : []);
  const borrowed = rows.length && !own && form ? form.glyph : null;
  const multiple = rows.length > 1;
  const soundLabel = rows.length === 1 && rows[0]?.abbreviated ? 'Abbreviated sound part' : 'Sound part';
  const sourceLabel = (row: PartRoles) => `${SOURCE_NAMES[row.sourceId]}${multiple && row.abbreviated ? ' · abbreviated sound part' : ''}`;
  // Each role keeps its own explanation even when two labels share one glyph card.
  const soundInfo = <SourceInfo inline className="detail-footnote" label="About sound parts">
    The sound part gives a clue to the character’s historical pronunciation. Modern Mandarin may have changed, so the sounds and tones need not match today.<br/>
    This role comes from the historical notes on the Etymology tab. A sound part can also contribute meaning; an abbreviated sound part is written in a shortened form inside the character.<br/>
    “Pronunciation clue” uses the part’s recorded modern reading and speaker. “In this character”, when shown, preserves Lawrence J. Howell’s wording for the idea this part contributes.
  </SourceInfo>;
  const meaningInfo = <SourceInfo inline className="detail-footnote" label="About meaning parts">
    The meaning part gives a clue to the character’s meaning or semantic category, such as water, speech or plants. It is not the character’s complete definition.<br/>
    This role comes from the historical notes on the Etymology tab. The full form is shown here; inside the character it may be a narrower form, such as 水 written as 氵. It is not necessarily the dictionary radical.<br/>
    “In this character”, when shown, preserves Lawrence J. Howell’s wording for this part. The dictionary meaning above it is separate.
  </SourceInfo>;
  const borrowedNote = borrowed && <span className="sound-meaning-borrowed">From its traditional form <span lang="zh-CN" className="traditional-character">{borrowed}</span></span>;
  // A combined Radical card receives the same role presentation by its exact glyph. This
  // replaces only the card React node; it never duplicates the glyph or merges side forms.
  const radicalDetails: Record<string, { context?: string; pronunciationLabel?: string }> = {};
  for (const radical of radicals) {
    const sound = soundMatches.find(row => row.sound === radical.glyph);
    const meaning = meaningMatches.find(row => row.meaning === radical.glyph);
    const context = meaning?.gloss ?? sound?.soundGloss;
    if (context || sound) radicalDetails[radical.glyph] = { ...(context ? { context } : {}), ...(sound ? { pronunciationLabel: 'Pronunciation clue:' } : {}) };
  }
  const shownRadicalCard = radicalCard && radicals.length > 0 && (soundMatches.length > 0 || meaningMatches.length > 0)
    ? <RadicalIdentityCards radicals={radicals} details={radicalDetails}/>
    : radicalCard;
  return <>
    {radicalCard && <div className="sound-meaning-fact sound-meaning-radical">
      <dt className="catalog-rank-label">{radicalLabel ?? 'Radical'}{soundMatches.length > 0 && <> + <strong>{soundLabel}</strong>{soundInfo}</>}{meaningMatches.length > 0 && <> + <strong>Meaning part</strong>{meaningInfo}</>}</dt>
      <dd>{shownRadicalCard}{multiple && [...new Set([...soundMatches, ...meaningMatches])].map(row => <span key={row.sourceId} className="sound-meaning-source">{sourceLabel(row)}</span>)}{!sounds.length && borrowedNote}</dd>
    </div>}
    {sounds.length > 0 && <div className="sound-meaning-fact sound-meaning-sound">
      <dt className="catalog-rank-label">{soundLabel}{soundInfo}</dt>
      <dd>{sounds.map(row => <div key={row.sourceId} className="sound-meaning-line">
        {multiple && <span className="sound-meaning-source">{sourceLabel(row)}</span>}
        <DecompositionGlyphFact glyph={row.sound} self={row.sound === glyph} pronunciationLabel="Pronunciation clue:" {...(row.soundGloss ? { context: row.soundGloss } : {})}/>
      </div>)}
      {borrowedNote}</dd>
    </div>}
    {meanings.length > 0 && <div className="sound-meaning-fact sound-meaning-meaning">
      <dt className="catalog-rank-label">Meaning part{meaningInfo}</dt>
      <dd>{meanings.map(row => {
        const meaning = row.meaning!;
        const recorded = Boolean(glyphIndex()[meaning]);
        return <div key={row.sourceId} className="sound-meaning-line">
          {multiple && <span className="sound-meaning-source">{SOURCE_NAMES[row.sourceId]}</span>}
          <DecompositionGlyphFact glyph={meaning} self={meaning === glyph} {...(!recorded && row.gloss ? { meaning: row.gloss } : {})} {...(recorded && row.gloss ? { context: row.gloss } : {})}/>
        </div>;
      })}</dd>
    </div>}
  </>;
}
