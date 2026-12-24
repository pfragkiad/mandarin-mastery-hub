import { Fragment, useMemo } from 'react';
import type { GlyphNoteEntry } from '@/lib/glyph-notes';
import { wiktionaryInline, wiktionaryPresentation, wiktionaryReadings, wiktionaryTranslationText, wiktionaryPronunciationGlyphs, wiktionaryDisplayText } from '@/lib/wiktionary-structure';
import { HintChar, useLessonHints } from './lesson-hints';
import { SentenceHints } from './sentence-section';
import { MeaningReading } from './meaning-reading';
import { EtymologyPart, HowellGlyph } from './howell-entry';

/** A source-owned Wiktionary passage with display-only omission of off-page and
 * non-Japanese foreign context; original records and compound evidence stay intact.
 * Only recorded Han-compound expansions get part rows;
 * quoted translation chains get the existing Meaning path layout. Modern quick cards
 * remain independent of every historical reading and described component role. */
export function WiktionaryEntry({ entry, glyph }: { entry: Extract<GlyphNoteEntry, { sourceId: 'wiktionary' }>; glyph: string }) {
  const blocks = useMemo(() => wiktionaryPresentation(entry.text, entry.glyphOriginEvidence), [entry]);
  return <SentenceHints backLabel={glyph}><div className="howell wiktionary-text">
    {blocks.map((block, i) => {
      if (block.kind === 'gap') return null;
      if (block.kind === 'compound') return <div key={i} className="wiktionary-compound">
        <p className="etymology-text"><WiktionaryInline text={block.header}/></p>
        <div className="howell-parts">{block.parts.map((part, j) => <span key={j} className="howell-unit">
          {j > 0 && <span className="howell-plus" aria-label="plus">+</span>}
          <span className="howell-part"><WiktionaryPart text={part.text + (j === block.parts.length - 1 ? block.suffix : '')}/></span>
        </span>)}</div>
      </div>;
      if (block.kind === 'path') return <div key={i} className="howell-path-block">
        <span className="howell-label">Meaning path</span>
        <ol className="howell-path">{block.steps.map((step, j) => <li key={j} className="howell-step">
          <span className="howell-step-arrow" aria-hidden="true">{j > 0 ? '→' : ''}</span>
          <span className="howell-step-text"><WiktionaryInline text={step.text}/></span>
        </li>)}</ol>
      </div>;
      const displayText = wiktionaryDisplayText(block.text);
      return displayText.trim() ? <p key={i} className="etymology-text"><WiktionaryInline text={displayText}/></p> : null;
    })}
  </div></SentenceHints>;
}
/** Reuse the Howell part layout without borrowing its glosses or pronunciation.
 * Only an entire, validated source Mandarin parenthesis moves into the reading row. */
function WiktionaryPart({ text }: { text: string }) {
  const head = text.match(/^\s*(\p{Script=Han})\s*(\([^()]+\))/u);
  const reading = head?.[2] ? wiktionaryReadings(`${head[1]} ${head[2]}`).find(piece => piece.reading && piece.glyph === head[1]) : undefined;
  // A parenthesis carrying additional source context is not just a reading row.
  if (reading?.reading && head?.[2]?.includes(',')) return <WiktionaryInline tiles text={text}/>;
  const explicit = reading?.reading && head?.[2] && !head[2].includes(',') ? { sourceReading: reading.reading, readingText: head[2] } : {};
  return <EtymologyPart text={text} selfGlyph="" openTab={null} {...explicit} renderDescription={description => <WiktionaryInline tiles text={description}/>}/>;
}
/** Shared hint targets have Shuowen's 28px ink even with hints off. A quoted source
 * translation is ordinary foreground text without its outer quotes; no Japanese/modern-definition marker is borrowed. */
function WiktionaryGlyphs({ text, tiles = false, sourceReadings }: { text: string; tiles?: boolean; sourceReadings: ReadonlySet<string> }) {
  const hints = useLessonHints();
  return <>{Array.from(text).map((glyph, i) => /^\p{Script=Han}$/u.test(glyph)
    ? tiles
      ? <HowellGlyph key={i} glyph={glyph} self={false} marked={false} openTab={null} showReading={!sourceReadings.has(glyph)}/>
      : hints?.enabled
      ? <HintChar key={i} glyph={glyph} className="reference-glyph-target wiktionary-inline-glyph" lang="zh-CN"/>
      : <span key={i} className="wiktionary-inline-glyph" lang="zh-CN">{glyph}</span>
    : glyph)}</>;
}
function WiktionaryInline({ text, tiles = false }: { text: string; tiles?: boolean }) {
  const readings = useMemo(() => wiktionaryReadings(text), [text]);
  const sourceReadings = useMemo(() => new Set(wiktionaryPronunciationGlyphs(text)), [text]);
  return <>{readings.map((piece, i) => piece.reading && piece.glyph
    ? <MeaningReading key={i} reading={piece.reading} glyph={piece.glyph} stacked bare/>
    : <WiktionaryTokens key={i} text={piece.text} tiles={tiles} sourceReadings={sourceReadings}/>)}</>;
}
function WiktionaryTokens({ text, tiles, sourceReadings }: { text: string; tiles: boolean; sourceReadings: ReadonlySet<string> }) {
  const tokens = useMemo(() => wiktionaryInline(text), [text]);
  return <>{tokens.map((token, i) => token.kind === 'meaning'
    ? <span key={i} className="wiktionary-meaning"><WiktionaryGlyphs text={wiktionaryTranslationText(token.text)} tiles={tiles} sourceReadings={sourceReadings}/></span>
    : token.kind === 'glyph' ? <WiktionaryGlyphs key={i} text={token.text} tiles={tiles} sourceReadings={sourceReadings}/>
    : token.kind === 'arrow' ? <span key={i} className="howell-arrow">{token.text}</span>
    : token.kind === 'reconstruction' ? <span key={i} className="wiktionary-reconstruction">{token.text}</span>
    : <Fragment key={i}>{token.text}</Fragment>)}</>;
}
