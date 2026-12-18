import { useMemo } from 'react';
import { soundMeaningParts, type PartRoles } from '@/lib/phonetic-semantic';
import { useEtymologyView, useInheritedEtymology } from './etymology-section';
import { HowellGlyph } from './howell-entry';
import { SentenceHints } from './sentence-section';
import { SourceInfo } from './source-info';

const SOURCE_NAMES: Record<PartRoles['sourceId'], string> = { howell: 'Howell', shuowen: 'Shuowen Jiezi' };

/**
 * "Sound and meaning parts" fact in a Characters detail card's facts row: which part the
 * recorded etymology notes name as hinting at the sound and which at the meaning.
 *
 * Inputs: the card's exact record ID and glyph. State: none of its own — the note is loaded
 * lazily through the Etymology tab's shared hooks, so the card opens as before and the fact
 * simply appears (it is the row's last item, so nothing else moves).
 *
 * Rules (lib/phonetic-semantic.ts): roles come only from Howell's "A# + B" formula and
 * Shuowen's 从X Y聲 formula; nothing is guessed from the drawn breakdown, so the meaning part
 * is shown as the source writes it (水, not 氵) and a character without such a statement
 * renders nothing. A simplified character without its own note uses its traditional form's
 * note only for the one-to-one pairs the Etymology tab already accepts, and says so.
 * Each part reuses the Etymology tab's exact-form tile (link + recorded pinyin + speaker).
 */
export function SoundMeaningFact({ recordId, glyph }: { recordId: string; glyph: string }) {
  const view = useEtymologyView({ recordId, glyph }, true);
  const { form, inherited } = useInheritedEtymology(view, true);
  const own = view?.status === 'exact-headword' ? view : null;
  const source = own ?? inherited ?? null;
  const rows = useMemo(() => source ? soundMeaningParts(source.entries) : [], [source]);
  if (!rows.length) return null;
  const borrowed = !own && form ? form.glyph : null;
  return <div className="sound-meaning-fact">
    <dt className="catalog-rank-label">Sound and meaning parts<SourceInfo inline className="detail-footnote" label="About sound and meaning parts">
      Many characters pair a part that hints at the sound with a part that hints at the meaning. These roles are stated in the historical notes on the Etymology tab and describe how the character was first built.<br/><br/>
      The meaning part is shown in its full form, which is often drawn as a narrower side form inside the character (水 as 氵). The modern Mandarin sound may have drifted from the sound part, and in Howell’s notes the sound part also carries meaning.
    </SourceInfo></dt>
    <dd><SentenceHints backLabel={glyph}>
      {rows.map(row => <span key={row.sourceId} className="sound-meaning-line">
        {rows.length > 1 && <span className="sound-meaning-source">{SOURCE_NAMES[row.sourceId]}</span>}
        <span className="sound-meaning-part"><span className="sound-meaning-role">{row.abbreviated ? 'Abbreviated sound part' : 'Sound'}</span><HowellGlyph glyph={row.sound} self={row.sound === glyph} marked={false} openTab={null}/></span>
        {row.meaning && <span className="sound-meaning-part"><span className="sound-meaning-role">Meaning</span><HowellGlyph glyph={row.meaning} self={row.meaning === glyph} marked={false} openTab={null}/>{row.gloss && <span className="sound-meaning-gloss">{row.gloss}</span>}</span>}
      </span>)}
      {borrowed && <span className="sound-meaning-borrowed">From its traditional form <span lang="zh-CN" className="traditional-character">{borrowed}</span></span>}
    </SentenceHints></dd>
  </div>;
}
