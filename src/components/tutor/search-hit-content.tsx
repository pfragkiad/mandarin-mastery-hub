import { HintPill } from './click-hint';
import { vocabularyKind, type Word } from '@/lib/mandarin';
import { formatHskLevel } from '@/lib/data-contract';
import type { SearchHit } from '@/lib/site-search';
import { exactReadingLead, glyphLead, wordLead } from '@/lib/vocabulary-meaning';
import { MeaningText } from './meaning-text';
import { useOptionalWorkspace, useWorkspace } from './workspace';
import { characterAudioRequest, primaryReading } from '@/lib/catalog-store';
import { WordIdentityPills } from './word-identity-pills';
import { ExamplePronunciation } from './example-pronunciation';
import { CharacterMeaningsBadge, GlyphReadingSpeaker, MoreReadingsBadge, MultiReadingSpeakers, splitReadings, WordMeaningsBadge, hasReadingOptions } from './reading-speakers';

/** A word row's own speaker. Compact search rows carry no recording: take the exact same
 * record's attachment once the library has it (by ID); a one-character word may otherwise play
 * that exact character reading's recording, as it does everywhere else. */
function WordHitSpeaker({ word }: { word: Word }) {
  const { items } = useWorkspace();
  const audio = word.audio ?? items.find(item => item.id === word.id)?.audio ?? null;
  return <ExamplePronunciation request={{ ...characterAudioRequest(word.hanzi, word.pinyin), audio: audio ?? null }} label={word.hanzi}/>;
}

/** Shared result contents for Start and global search. Script is copied from
 * the exact result record; the type badge stays separate from Traditional.
 * Every row leads like the record's own card: a word with its first sense, a glyph with its
 * primary reading and translation (the hit already carries that text).
 * `interactive` (Search everything, whose rows are not links) adds what cards have beside the
 * reading: the exact reading's speaker, the "+N meanings" / "+N readings" pill, and dictionary
 * references in the translation shown as tone-marked pinyin with their own speaker. Start's
 * rows are single links, so they keep plain text. */
export function SearchHitContent({ hit, interactive = false }: { hit: SearchHit; interactive?: boolean }) {
  const workspace = useOptionalWorkspace();
  const record = hit.kind === 'Word' ? hit.word : hit;
  const traditional = record.script === 'Traditional';
  const hskLevel = hit.kind === 'Word' ? hit.word.entry?.hskLevel ?? null : null;
  // Only ordinary words print their recorded part of speech. Phrases and idioms never do:
  // their type is the placeholder "Example Phrase" (derived sentences) or a borrowed label, and
  // the meaning line is one clamped row, so the prefix would eat the translation's space.
  const kind = hit.kind === 'Word' ? vocabularyKind(hit.word) : hit.kind;
  const pos = hit.kind === 'Word' && kind === 'word' && hit.word.type && hit.word.type !== 'Unspecified' ? hit.word.type : null;
  // Secondary-reading result (了 liǎo): the row shows that exact reading, its audio and first meaning.
  const matched = hit.kind === 'Character' ? hit.matchedReading : undefined;
  const matchedMeaning = hit.kind === 'Character' ? hit.matchedMeaning : undefined;
  const lead = hit.kind === 'Word' ? wordLead(hit.word) : matched ? exactReadingLead(hit.hanzi, matched, hit.meaning) : glyphLead(hit.kind, hit.hanzi, hit.pinyin, hit.meaning);
  const wordSpeaker = interactive && hit.kind === 'Word' ? <WordHitSpeaker word={hit.word}/> : null;
  return <>
    {/* Badges come first so float:right pins them on line 1 while hanzi, pinyin and meaning flow inline beside and below them. */}
    <span className="search-hit-badges">
      {hskLevel != null && <HintPill className="word-hsk-id hsk-level-pill" title="HSK 3.0 level in the syllabus">HSK {formatHskLevel(hskLevel)}</HintPill>}
      {hit.kind === 'Word' ? <WordIdentityPills word={hit.word} hsk={false} traditional={workspace?.preferences.includeTraditional !== false || traditional}/> : traditional && <span className="word-hsk-id traditional-pill">Traditional</span>}
      {matchedMeaning && <span className="word-hsk-id phrase-style-pill secondary-meaning-pill">Secondary meaning</span>}{matched && <HintPill className="word-hsk-id phrase-style-pill sound-secondary-pill" title={`${matched} is a secondary reading of ${record.hanzi}; its primary reading is ${primaryReading(record.hanzi)}.`}>Secondary reading</HintPill>}
      <span className="word-hsk-id hit-kind">{kind}</span>
    </span>
    <strong lang="zh-CN" className={traditional ? 'traditional-character' : undefined}>{record.hanzi}</strong>
    {matched ? <span className="search-hit-reading"><span className="pinyin">{matched}</span>{interactive && <><GlyphReadingSpeaker spoken={record.hanzi} reading={matched} variant="example"/><MoreReadingsBadge count={splitReadings(record.pinyin).length - 1} spoken={record.hanzi} reading={record.pinyin} currentReading={matched} currentMeaning={matchedMeaning}/></>}</span>
      : !interactive ? <span className="pinyin">{record.pinyin}</span>
      : hit.kind === 'Word' ? <span className="search-hit-reading"><span className="pinyin">{hit.word.pinyin}</span>{hit.word.pinyin && wordSpeaker}<MoreReadingsBadge word={hit.word} count={0} spoken={hit.word.hanzi} reading={hit.word.pinyin}/>{lead.more > 0 && <WordMeaningsBadge hanzi={hit.word.hanzi} pinyin={hit.word.pinyin} meaning={hit.word.meaning} more={lead.more} speaker={wordSpeaker}/>}</span>
      : hit.pinyin ? <span className="search-hit-reading">{hasReadingOptions(hit.hanzi, hit.pinyin)
        ? <MultiReadingSpeakers currentMeaning={matchedMeaning} spoken={hit.hanzi} reading={hit.pinyin} variant="example"/>
        : <><span className="pinyin">{hit.pinyin}</span><GlyphReadingSpeaker spoken={hit.hanzi} reading={hit.pinyin} variant="example"/></>}</span> : null}
    {/* Words show their recorded part of speech before the meaning, and their recorded HSK
        level as a pill, so same-headword entries (点 HSK 1 noun vs HSK 2 verb) differ at a glance. */}
    <span className="hit-meaning" title={record.meaning}>{pos && <span className="hit-pos">({pos}) </span>}{interactive ? <MeaningText text={matchedMeaning?.text ?? lead.lead}/> : matchedMeaning?.text ?? lead.lead}{interactive && hit.kind !== 'Word' && <CharacterMeaningsBadge glyph={hit.hanzi} reading={hit.pinyin} meaning={hit.meaning} kind={hit.kind} specificReading={matched ?? matchedMeaning?.reading} currentMeaning={matchedMeaning}/>}</span>
  </>;
}
