import { TileStampHint } from './tile-stamp-hint';
import { SourceInfo } from '@/components/tutor/source-info';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { openDetailsHint } from '@/lib/tile-hints';
import { MeaningText } from './meaning-text';
import { Link } from '@tanstack/react-router';
import { GitBranch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { catalog, characterAudioRequest } from '@/lib/catalog-store';
import { decompositionGlyphIndex as glyphIndex, decompositionDestination as libraryDestination, TREE_SOURCE } from '@/lib/character-library';
import { vocabularyKind, type Word } from '@/lib/mandarin';
import { phraseParts, wordCharacters, isChineseGlyph } from '@/lib/vocabulary-decomposition';
import { useWorkspace } from './workspace';
import { CharacterDecomposition } from './character-enrichment';
import { ExamplePronunciation } from './example-pronunciation';
import { MultiReadingSpeakers, hasReadingOptions } from './reading-speakers';

/** The breakdown's source ⓘ note, shown beside the Decomposition drawer tab (word detail
 *  cards) exactly as the glyph cards show theirs. Phrases and words carry different notes. */
export function VocabularyDecompositionInfo({ word }: { word: Word }) {
  const phrase = vocabularyKind(word) === 'phrase';
  // Words: the single merged note sits beside each character's breakdown heading (RecordedDecomposition).
  if (!phrase) return null;
  return <SourceInfo inline className="detail-footnote decomposition-footnote"><>Text matched to vocabulary records · not a verified grammatical analysis</></SourceInfo>;
}

/** One vocabulary character's heading: its exact record link, context reading + audio and
 * catalogue meaning. Shared by the word breakdown and the per-character Details drawers so
 * strokes, decomposition and etymology introduce the same character in exactly the same form. */
export function VocabularyCharacterHeading({ glyph, pinyin = '' }: { glyph: string; pinyin?: string | undefined }) {
  const { preferences } = useWorkspace();
  const destination = libraryDestination(glyph, preferences.includeTraditional);
  const facts = glyphIndex()[glyph];
  const reading = pinyin || facts?.pinyin || '';
  return <div className="decomposition-part">
    {destination ? <Button asChild variant="ghost" className={`decomposition-glyph${glyphRadicalLinks(glyph).length ? ' is-radical' : ''}`}><Link to="/characters" search={destination} resetScroll={false} title={openDetailsHint(glyph, destination.tab)} aria-label={openDetailsHint(glyph, destination.tab)}><strong lang="zh-CN">{glyph}</strong><TileStampHint glyph={glyph} radicals={glyphRadicalLinks(glyph).map(radical => radical.number)}/></Link></Button> : <strong lang="zh-CN" className={`decomposition-glyph decomposition-glyph-static${glyphRadicalLinks(glyph).length ? ' is-radical' : ''}`}>{glyph}<TileStampHint glyph={glyph} radicals={glyphRadicalLinks(glyph).map(radical => radical.number)}/></strong>}
    <div className="vocabulary-part-facts"><span className="example-pinyin-row">{hasReadingOptions(glyph, reading) ? <MultiReadingSpeakers spoken={glyph} reading={reading} variant="example"/> : <><span className="pinyin">{reading || '—'}</span>{reading && <ExamplePronunciation request={characterAudioRequest(glyph, reading)} label={`character ${glyph}`}/>}</>}</span><small>{facts?.meaning || 'Meaning not recorded'}</small></div>
  </div>;
}

/** Shared vocabulary breakdown: matched phrase words keep their own record/readings/audio,
 * while individual glyph boxes link independently to character records. `bare` drops the
 * section heading when the breakdown already sits inside the Decomposition drawer tab. */
export function VocabularyDecomposition({ word, bare = false }: { word: Word; bare?: boolean }) {
  const { items, preferences, catalogVersion } = useWorkspace();
  const phrase = vocabularyKind(word) === 'phrase';
  const characters = wordCharacters(word);
    return <div className="decomposition-section vocabulary-decomposition">
    {!bare && <h3 className="eyebrow"><GitBranch size={13} aria-hidden="true"/>DECOMPOSITION<VocabularyDecompositionInfo word={word}/></h3>}
    {phrase ? <>
      <ul className="decomposition-tree vocabulary-parts">{phraseParts(word, items).filter(part => part.word || isChineseGlyph(part.text)).map((part, index) => {
        // Without a matching word, a single glyph can still have a recorded character card,
        // reading or breakdown; only a glyph with none of these is truly unrecorded.
        const single = Array.from(part.text).filter(isChineseGlyph).length === 1 ? part.text : '';
        const facts = single ? glyphIndex()[single] : undefined;
        const readings = single ? Object.keys(catalog.readingAudio[single] ?? {}) : [];
        const reading = facts?.pinyin || (readings.length === 1 ? readings[0] : '') || '';
        const tree = single ? catalog.trees[single] : undefined;
        const recorded = Boolean(part.word || facts || reading || tree);
        return <li key={index}><div className="decomposition-part">
        <div className="phrase-part-characters">{Array.from(part.text).filter(isChineseGlyph).map((glyph, glyphIndex) => {
          const destination = libraryDestination(glyph, preferences.includeTraditional);
          const rad = glyphRadicalLinks(glyph).length ? ' is-radical' : '';
          return destination ? <Button key={glyphIndex} asChild variant="ghost" className={`decomposition-glyph${rad}`}><Link to="/characters" search={destination} resetScroll={false} title={openDetailsHint(glyph, destination.tab)} aria-label={openDetailsHint(glyph, destination.tab)}><strong lang="zh-CN">{glyph}</strong><TileStampHint glyph={glyph} radicals={glyphRadicalLinks(glyph).map(radical => radical.number)}/></Link></Button> : <strong key={glyphIndex} lang="zh-CN" className={`decomposition-glyph decomposition-glyph-static${rad}`}>{glyph}<TileStampHint glyph={glyph} radicals={glyphRadicalLinks(glyph).map(radical => radical.number)}/></strong>;
        })}</div>
        {/* A matched word stays one clear pill link (word + reading); its glyph boxes
            above remain separate character links, so either destination is reachable. */}
        <div className="vocabulary-part-facts">{part.word ? <><span className="example-pinyin-row"><Link className="phrase-word-link" to="/vocabulary" search={{ tab: 'word', word: part.word.id }} resetScroll={false} title={openDetailsHint(part.text, 'word')} aria-label={openDetailsHint(part.text, 'word')}><span lang="zh-CN">{part.text}</span> <span className="phrase-word-reading">{part.word.pinyin}</span></Link><ExamplePronunciation request={{ ...characterAudioRequest(part.word.hanzi, part.word.pinyin), audio: part.word.audio ?? null }} label={`word ${part.text}`}/></span><small><MeaningText text={part.word.meaning}/></small></> : recorded ? <><span className="example-pinyin-row"><span className="pinyin">{reading || '—'}</span>{reading && <ExamplePronunciation request={characterAudioRequest(single, reading)} label={`character ${single}`}/>}</span><small>{facts?.meaning ? <MeaningText text={facts.meaning}/> : 'No word or character card recorded'}</small></> : <small>No matching word or character recorded</small>}</div>
      </div>{!part.word && tree ? <CharacterDecomposition character={single} tree={tree} source={TREE_SOURCE}/> : null}</li>;
      })}</ul>
    </> : <>
      {!catalogVersion && <p className="library-note">Loading character data…</p>}
      <ul className="decomposition-tree vocabulary-parts">{characters.map((part, index) => {
        const tree = catalog.trees[part.text];
        // The practice progress tile already introduces a single character, just as it
        // introduces the selected character in a multi-character record's drawer.
        return <li key={index}>{!(bare && characters.length === 1) && <VocabularyCharacterHeading glyph={part.text} pinyin={part.pinyin}/>}{tree ? <CharacterDecomposition character={part.text} tree={tree} source={TREE_SOURCE}/> : Boolean(catalogVersion) && <p className="library-note">No recorded character breakdown.</p>}</li>;
      })}</ul>
    </>}
  </div>;
}
