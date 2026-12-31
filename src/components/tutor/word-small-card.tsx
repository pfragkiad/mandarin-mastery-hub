import { VocabularyRecord } from './vocabulary-record';
import { catalog, characterAudioRequest } from '@/lib/catalog-store';
import { sourceContextWord, impliedReadingNote } from '@/lib/source-context-word';
import { HintPill } from './click-hint';
import { useEffect, type ReactNode } from 'react';
import { wordLead } from '@/lib/vocabulary-meaning';
import { WordMeaningsBadge } from './reading-speakers';
import { Link } from '@tanstack/react-router';
import type { Word } from '@/lib/mandarin';
import { openDetailsHint } from '@/lib/tile-hints';
import { defaultWordRankSource, WORD_RANK_SOURCES, wordFrequencyStore, wordRank, type WordRankSource } from '@/lib/word-frequency';
import { Button } from '@/components/ui/button';
import { useWorkspace } from './workspace';
import { ExampleCardMeta } from './sentence-section';
import { wordHskPill } from './word-identity-pills';
import { UsageLabel } from './usage-label';
import { DetailExampleReference } from './detail-example-reference';
import { wordTileFit } from './word-card';
import { SoundExampleGlyph } from './sound-example-glyph';
import { CopyHanzi } from './copy-hanzi';
import { TileStampHint } from './tile-stamp-hint';
import { ExamplePronunciation } from './example-pronunciation';
import { SmallGridMeaning } from './small-grid-meaning';
import { toSentenceWord } from './use-sentence-words';
import { sameReading } from './lesson-text';
import { RailBookmark, CardDetailsAction } from './record-card-footer';

/** Shared small word card for reference lists and lesson review/word banks.
 * Lesson text stays recorded as supplied; only an exact matched record provides
 * navigation, HSK, frequency and matching-reading audio. Missing matches stay unlinked.
 * Lesson-only marker classes preserve the existing reveal controls, not styling.
 */
function FullWordSmallCard({ word: recordedWord, lessonText, sameLabel, footer, rankSource, tab = 'word' }: {
  word: Word | null;
  rankSource?: WordRankSource | undefined;
  /** Vocabulary tab the record lives in; Collections passes 'phrase' / 'idiom' so the link opens the right card. */
  tab?: 'word' | 'phrase' | 'idiom';
  lessonText?: { hanzi: string; pinyin: string; meaning: string; type: string };
  sameLabel?: string;
  footer?: ReactNode;
}) {
  const { preferences, ensureWordFrequency, wordFrequencyVersion = 0, saved, toggleSaved } = useWorkspace();
  const word = recordedWord ? sourceContextWord(recordedWord, catalog.characters) : null;
  useEffect(() => { ensureWordFrequency?.(); }, [ensureWordFrequency]);
  const hanzi = lessonText?.hanzi ?? word?.hanzi ?? '';
  const pinyin = lessonText?.pinyin ?? word?.pinyin ?? '';
  // A lesson's own wording stays as written; a word entry leads with its first sense and keeps
  // the rest behind the shared "+N meanings" pill (vocabulary-meaning.ts wordLead).
  const lead = word && !lessonText ? wordLead(word) : null;
  const meaning = lessonText?.meaning ?? lead?.lead ?? word?.meaning ?? '';
  const hsk = word ? wordHskPill(word) : null;
  const source = rankSource ?? defaultWordRankSource(preferences.wordRankSource);
  const ranked = wordFrequencyStore.loaded && wordFrequencyVersion >= 0;
  const hint = openDetailsHint(hanzi, 'word');
  const own = word ? toSentenceWord(word) : undefined;
  const traditional = word?.script === 'Traditional' ? 'traditional-character' : '';
  return <div className={`glyph-usage-example glyph-parent-card small-grid-content${sameLabel ? ' is-exact-glyph' : ''}`}>
    {/* The shared bookmark keeps its header position; the round chevron button is centred
        below it in the same reserved column without moving the tile or reading. */}
    {word && <RailBookmark className="small-card-bookmark" hanzi={hanzi} recordId={word.id} bookmarked={saved.includes(word.id)} onBookmark={() => toggleSaved(word.id)}/>}
    {(word || lessonText?.type || sameLabel) && <ExampleCardMeta identity={<>
      {lessonText?.type && <span className="example-card-topic">{lessonText.type}</span>}
      {/* The header reads rank first, then the identity pills — the same order the full Words/
          Phrases grid card uses (word-card.tsx: UsageLabel before WordIdentityPills). */}
      {word && (ranked ? <UsageLabel rank={wordRank(word, source)} source={source} subject={hanzi} rankings={WORD_RANK_SOURCES.map(s => ({ label: s.label, rank: wordRank(word, s.id) }))} note="All meanings and readings of this written word are counted together." compact/> : !hsk && <UsageLabel rank={null} compact/>)}
      {hsk && <HintPill className="word-hsk-id hsk-level-pill" title={hsk.title}>{hsk.label}</HintPill>}
      {sameLabel && <span className="example-card-topic exact-glyph-label">{sameLabel}</span>}
    </>} link={word && <CardDetailsAction hanzi={hanzi} className="small-card-target" renderLink={content => <Link to="/vocabulary" search={{ tab, word: word.id }} resetScroll={false} title={hint} aria-label={hint}>{content}</Link>}/>}/>}
    <DetailExampleReference>
      <span className={`pinyin-character-glyphs word-example-glyphs${lessonText ? ' lesson-hanzi' : ''}`} style={wordTileFit(hanzi).style}>
        {Array.from(hanzi).map((glyph, index) => own && word ? <SoundExampleGlyph key={index} glyph={glyph} word={own} className={traditional} fallback={<Button asChild variant="ghost" className={`decomposition-glyph ${traditional}`}><Link to="/vocabulary" search={{ tab, word: word.id }} resetScroll={false} title={hint}><strong lang="zh-CN">{glyph}</strong><TileStampHint glyph={glyph} traditional={Boolean(traditional)}/></Link></Button>}/> : <span key={index} className="decomposition-glyph"><strong lang="zh-CN">{glyph}</strong></span>)}
        <CopyHanzi text={hanzi}/>
      </span>
      <span className="glyph-usage-facts">
        {preferences.pinyin && <span className="glyph-usage-facts-row"><span className="example-pinyin-row">{pinyin && <span className="pinyin" title={word ? impliedReadingNote(word) : undefined}>{pinyin}</span>}<ExamplePronunciation request={{ ...characterAudioRequest(hanzi, pinyin), audio: word && sameReading(word.pinyin, pinyin) ? word.audio ?? null : null }} label={hanzi}/></span></span>}
        <span className={lessonText ? 'lesson-translation' : undefined}><SmallGridMeaning text={meaning} after={word && lead && lead.more > 0 ? <WordMeaningsBadge hanzi={word.hanzi} pinyin={word.pinyin} meaning={word.meaning} more={lead.more} speaker={<ExamplePronunciation request={{ ...characterAudioRequest(word.hanzi, word.pinyin), audio: word.audio ?? null }} label={word.hanzi}/>}/> : undefined}/></span>
      </span>
    </DetailExampleReference>
    {sameLabel && <p className="small-card-same-footer exact-glyph-label">{sameLabel}</p>}
    {footer}
  </div>;
}
/** Quick cards and reference lists also wait for their own exact full record. */
export function WordSmallCard(props: Parameters<typeof FullWordSmallCard>[0]) {
  return <VocabularyRecord word={props.word}>{word => <FullWordSmallCard {...props} word={word}/>}</VocabularyRecord>;
}
