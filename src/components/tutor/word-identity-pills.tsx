import { HintPill } from './click-hint';
import type { Word } from '@/lib/mandarin';
import { vocabularyKind } from '@/lib/mandarin';
import { formatHskLevel, phraseStyle } from '@/lib/data-contract';
import { wordRadicalNumber } from '@/lib/card-ink';
import { RadicalPill } from './radical-pill';
import { recordedWordForms } from '@/lib/word-forms';
import { UsageLabel } from './usage-label';

/**
 * One source for the identity pills a Words/Phrases record wears, shared by the grid card's top
 * row and the word detail card's top-right corner so the two never drift.
 *
 * Inputs: `word` — the record; `hsk` — false when detail facts show HSK instead;
 * `traditional` — whether this group should render the Traditional
 * pill itself (the detail title already renders it from `script`, so the detail passes false).
 *
 * Order matches the grid card: merged HSK level/ID pill (China red), gold Radical #N pill for
 * one-character words that are sourced Kangxi radicals, Traditional, then a phrase's recorded
 * sentence style. Nothing renders for a part that is not recorded.
 */
export function WordIdentityPills({ word, traditional = true, hsk = true }: { word: Word; traditional?: boolean; hsk?: boolean }) {
  const hskIdentity = hsk ? wordHskPill(word) : null;
  const radicalNumber = wordRadicalNumber(word.hanzi);
  const isPhrase = vocabularyKind(word) === 'phrase';
  const idiomRank = word.idiomMeta?.rank;
  const alternatives = word.groupedSources ? recordedWordForms(word).filter(form => form !== word.hanzi) : [];
  const showTraditional = traditional && (word.script === 'Traditional' || alternatives.length > 0);
  const radicalPill = radicalNumber !== undefined ? <RadicalPill number={radicalNumber} title="Sourced Kangxi radical identity of this character"/> : null;
  const traditionalPill = <HintPill className="word-hsk-id traditional-pill" title={word.script === 'Traditional' ? 'Traditional-form record' : `Recorded Traditional forms: ${alternatives.join(' / ')}`}>{word.script === 'Traditional' ? 'Traditional' : 'Traditional forms'}</HintPill>;
  return <>
    {hskIdentity && <HintPill className="word-hsk-id hsk-level-pill" title={hskIdentity.title}>{hskIdentity.label}</HintPill>}
    {idiomRank != null && <UsageLabel rank={idiomRank} scale="idiom" compact title={`How often ${word.hanzi} appears in the THUOCL chengyu corpus.`}/>}
    {/* Radical + Traditional are one group (styles.css .identity-pill-group): they move to
        the next line together, never one alone. */}
    {radicalNumber !== undefined && showTraditional
      ? <span className="identity-pill-group">{radicalPill}{traditionalPill}</span>
      : <>{radicalNumber !== undefined && radicalPill}{showTraditional && traditionalPill}</>}
    {isPhrase && <PhraseStylePill word={word}/>}
  </>;
}

/** Recorded sentence style of a phrase (Conversational / Written) as a card or detail pill.
 *  Unclassified phrases render nothing, so no pill implies a style that was never recorded. */
export function PhraseStylePill({ word }: { word: Word }) {
  const style = phraseStyle(word.entry);
  if (style === 'Unclassified') return null;
  return <SentenceStylePill style={style}/>;
}

/** One recorded style pill for phrase records and individual sentence examples.
 * Example callers supply their own recorded style, never the parent word's. */
export function SentenceStylePill({ style, sentence = false }: { style: 'Conversational' | 'Written'; sentence?: boolean }) {
  return <HintPill className={`word-hsk-id phrase-style-pill${sentence ? ' sentence-style-pill' : ''}`} title={`${style} style, as recorded with the sentence`}>{style}</HintPill>;
}

/**
 * The HSK pill text and tooltip. Words and phrases merge the recorded level and official ID into
 * one "HSK L<level>/#<id>" pill (either part omitted when not supplied); a sentence phrase carries
 * the values recorded for its owning parent word. Other records (session additions) show only
 * an "ID <n>" pill when an official ID exists. Returns null when nothing is recorded.
 */
export function wordHskPill(word: Word): { label: string; title: string } | null {
  const kind = vocabularyKind(word);
  if (kind !== 'word' && kind !== 'phrase') return word.hskId != null ? { label: `ID ${word.hskId}`, title: 'Official ID in the HSK 3.0 syllabus' } : null;
  const level = word.entry?.hskLevel ?? null;
  if (level == null && word.hskId == null) return null;
  const label = `HSK${level != null ? ` L${formatHskLevel(level)}` : ''}${word.hskId != null ? `${level != null ? '/' : ' '}#${word.hskId}` : ''}`;
  const from = word.entry?.sentenceSource?.hskFromWord ?? null;
  const title = from ? `HSK 3.0 level and ID recorded for ${from}, the word this sentence comes from` : 'HSK 3.0 level / official ID in the syllabus';
  return { label, title };
}
