import { useMemo, type ReactNode } from 'react';
import { soundMeaningParts, radicalPartRoles, type PartRoles } from '@/lib/phonetic-semantic';
import { glyphIndex } from '@/lib/character-library';
import { useEtymologyView, useInheritedEtymology } from './etymology-section';
import { DecompositionGlyphFact } from './radical-identity';
import { SourceInfo } from './source-info';

const SOURCE_NAMES: Record<PartRoles['sourceId'], string> = { howell: 'Howell', shuowen: 'Shuowen Jiezi' };

/**
 * Sound and meaning parts in a Characters detail card's facts row, immediately after Radical.
 * Each part uses the Radical fact's exact-record decomposition card, including its recorded
 * reading, speaker and meaning wrapped below. A source gloss is only a fallback when the
 * meaning part has no exact catalogue record.
 *
 * Inputs: the card's exact record ID and glyph, plus the existing Radical card and its
 * exact displayed glyphs. A matching role shares that card under a combined label;
 * nonmatching parts keep their own cards. The note loads lazily through the Etymology
 * tab's shared hooks. Roles come only from Howell's "A# + B" formula and Shuowen's 从X Y聲
 * formula (lib/phonetic-semantic.ts); nothing is guessed from the drawn breakdown. A simplified
 * character uses its traditional form's note only for the one-to-one pairs Etymology accepts.
 * Differing sources stay on separately labelled lines and the fact stays hidden in Recall.
 */
export function SoundMeaningFact({ recordId, glyph, radicalCard, radicalLabel, radicalGlyphs = [] }: {
  recordId: string; glyph: string; radicalCard?: ReactNode; radicalLabel?: ReactNode; radicalGlyphs?: string[];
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
  const rolesInfo = <SourceInfo inline className="detail-footnote" label="About sound and meaning parts">
        Many characters pair a part that hints at the sound with a part that hints at the meaning. These roles are stated in the historical notes on the Etymology tab and describe how the character was first built.<br/><br/>
        The meaning part is shown in its full form, which is often drawn as a narrower side form inside the character (水 as 氵). The modern Mandarin sound may have drifted from the sound part, and in Howell’s notes the sound part also carries meaning.
      </SourceInfo>;
  const borrowedNote = borrowed && <span className="sound-meaning-borrowed">From its traditional form <span lang="zh-CN" className="traditional-character">{borrowed}</span></span>;
  return <>
    {radicalCard && <div className="sound-meaning-fact sound-meaning-radical">
      <dt className="catalog-rank-label">{radicalLabel ?? 'Radical'}{soundMatches.length > 0 && <> + <strong>{soundLabel}</strong></>}{meaningMatches.length > 0 && <> + <strong>Meaning part</strong></>}{(soundMatches.length > 0 || meaningMatches.length > 0) && rolesInfo}</dt>
      <dd>{radicalCard}{multiple && [...new Set([...soundMatches, ...meaningMatches])].map(row => <span key={row.sourceId} className="sound-meaning-source">{sourceLabel(row)}</span>)}{!sounds.length && borrowedNote}</dd>
    </div>}
    {sounds.length > 0 && <div className="sound-meaning-fact sound-meaning-sound">
      <dt className="catalog-rank-label">{soundLabel}{rolesInfo}</dt>
      <dd>{sounds.map(row => <div key={row.sourceId} className="sound-meaning-line">
        {multiple && <span className="sound-meaning-source">{sourceLabel(row)}</span>}
        <DecompositionGlyphFact glyph={row.sound} self={row.sound === glyph}/>
      </div>)}
      {borrowedNote}</dd>
    </div>}
    {meanings.length > 0 && <div className="sound-meaning-fact sound-meaning-meaning">
      <dt className="catalog-rank-label">Meaning part</dt>
      <dd>{meanings.map(row => {
        const meaning = row.meaning!;
        return <div key={row.sourceId} className="sound-meaning-line">
          {multiple && <span className="sound-meaning-source">{SOURCE_NAMES[row.sourceId]}</span>}
          <DecompositionGlyphFact glyph={meaning} self={meaning === glyph} {...(!glyphIndex()[meaning] && row.gloss ? { meaning: row.gloss } : {})}/>
        </div>;
      })}</dd>
    </div>}
  </>;
}
