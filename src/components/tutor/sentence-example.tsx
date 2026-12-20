import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { openDetailsHint } from '@/lib/tile-hints';
import { MeaningText } from './meaning-text';
import { libraryDestination } from '@/lib/character-library';
import { useWorkspace } from './workspace';
import type { AudioRequest } from '@/lib/audio';
import { ExamplePronunciation } from './example-pronunciation';
import { HintChar, useLessonHints } from './lesson-hints';
import { alignSentencePinyin, isHanziChar } from '@/lib/sentence-align';
import { alignSentenceEnding } from '@/lib/data-contract';
import { alignSentence, pinyinWordGuard } from '@/lib/phrase-pinyin-align';
import { useSyllableInventory } from './use-syllable-inventory';
import { useSentenceWords } from './use-sentence-words';
import { SourceInfo } from './source-info';
import { SentenceStylePill } from './word-identity-pills';
import { learnerNote } from '@/lib/learner-note';
import { CopyHanzi } from './copy-hanzi';
import { useSmallCardList } from './small-card-layout';
import { useSideFit } from './use-side-fit';
import { fitDetailExample } from './detail-example-reference';

/**
 * One recorded example sentence: pinyin line with its speaker, the hanzi line
 * (each known character linked to its record), the translation and, when the source
 * records one, its learner note (`note`): a footer on small cards, or the shared (i)
 * trigger on other sentence presentations.
 *
 * Cross-highlight: hovering (or keyboard-focusing) a hanzi character or a pinyin
 * syllable draws a small border around its counterpart, using alignSentence: one
 * pinyin token per character pairs by position; word-by-word pinyin ("Běijīng") is
 * split at syllable edges against the Sound chart inventory, which is fetched only
 * for such sentences. The pairing is presentation only and fails closed — on any
 * count mismatch or ambiguous split the sentence renders plain, with no pairing.
 *
 * On a lesson page (LessonHintsProvider) characters become lesson hint targets instead of
 * links while hints are on, and plain text while they are off; pairing works either way.
 *
 * `smallCard` is the static In a phrase / In an idiom presentation: it reuses the
 * shared tile/facts body and central small-card typography, puts the
 * complete Hanzi example in one bordered box, and renders no direct record links;
 * the existing universal character quick-card hints still work on its Hanzi.
 */
export function SentenceExample({ sentence, pinyin, translation, note, heading = 'IN A PHRASE', onNavigate, audioRequest, sourceDetails, identity, smallCard = false, smallCardLayout = 'stacked', copySentence = true }: { sentence: string; pinyin?: string | undefined; translation?: string; note?: string | null | undefined; heading?: string; onNavigate?: () => void; audioRequest?: AudioRequest; sourceDetails?: ReactNode; identity?: ReactNode; smallCard?: boolean; smallCardLayout?: 'stacked' | 'side'; copySentence?: boolean }) {
  const { preferences } = useWorkspace();
  const list = useSmallCardList();
  const smallBody = useRef<HTMLDivElement>(null);
  // Side-layout examples share the three-line fit and visual-row stacking policy.
  // List rows and explicitly stacked phrase cards retain their existing layout.
  useSideFit(smallBody, smallCard && smallCardLayout === 'side' && !list,
    [sentence, pinyin, translation, preferences.pinyin, preferences.meaning, preferences.font],
    { rowSync: true, fit: fitDetailExample });
  // Keep the shared Details circle on the measured Hanzi row, even when facts stack.
  useLayoutEffect(() => {
    const body = smallBody.current;
    const card = body?.closest<HTMLElement>('.glyph-parent-card');
    const tile = body?.querySelector<HTMLElement>('.sentence-hanzi-row');
    if (!card || !tile) return;
    const measure = () => {
      const box = tile.getBoundingClientRect();
      card.style.setProperty('--small-card-tile-center', `${box.top + box.height / 2 - card.getBoundingClientRect().top}px`);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(card); observer?.observe(tile);
    return () => { observer?.disconnect(); card.style.removeProperty('--small-card-tile-center'); };
  }, [smallCard, sentence, list]);
  const hints = useLessonHints();
  // Pairing state: the index of the hovered/focused pair, or null. Both sides
  // (character and syllable) set and clear it, so leaving either removes the border.
  const [hoveredPair, setHoveredPair] = useState<number | null>(null);
  const positional = useMemo(() => (pinyin ? alignSentencePinyin(sentence, pinyin) != null : true), [sentence, pinyin]);
  const syllables = useSyllableInventory(!positional);
  const inventory = useMemo(() => (syllables ? new Set(syllables.map(s => s.base)) : null), [syllables]);
  const pairing = useMemo(() => (pinyin ? alignSentence(sentence, pinyin, inventory) : null), [sentence, pinyin, inventory]);

  // Lesson pages: identified words (words-first, lesson-segments.ts via the hints provider)
  // give each character its popup word and group the hover, so 学生 and xuésheng ring together.
  // Everywhere (lessons and detail cards) the same shared words-first rule groups the hover
  // and, outside lesson hints, sends a word's characters to that word's Vocabulary card.
  const { wordsFor } = useSentenceWords();
  // The recorded pinyin's own word spaces decide overlapping cases (看中文 read "kàn Zhōngwén").
  const wordGuard = useMemo(() => (pairing ? pinyinWordGuard(pairing) : undefined), [pairing]);
  const words = useMemo(() => wordsFor(sentence, false, undefined, wordGuard), [wordsFor, sentence, wordGuard]);
  const pairKey = useMemo(() => {
    const keys = new Map<number, number>();
    if (pairing && words) {
      let group = -1; let prev: unknown = null;
      Array.from(sentence).forEach((_, i) => {
        const w = words[i] ?? null;
        if (w && w !== prev) group = Math.min(group, -1) - 1;
        prev = w;
        const pair = pairing.glyphPairs[i];
        if (w && pair != null) keys.set(pair, group);
      });
    }
    return (pair: number) => keys.get(pair) ?? pair;
  }, [pairing, words, sentence]);
  const pairHandlers = (pair: number) => {
    const key = pairKey(pair);
    return {
      onMouseEnter: () => setHoveredPair(key),
      onMouseLeave: () => setHoveredPair(current => (current === key ? null : current)),
      onFocus: () => setHoveredPair(key),
      onBlur: () => setHoveredPair(current => (current === key ? null : current)),
    };
  };
  const pairClass = (pair: number | null | undefined) =>
    pair != null && hoveredPair === pairKey(pair) ? ' sentence-pair-hover' : '';

  // The pinyin line exists only when the reader shows pinyin and the record has one.
  const showPinyinLine = Boolean(preferences.pinyin && pinyin);

  // Show only learner-facing notes. Small cards put them below both content columns;
  // other sentence presentations retain the shared (i). Process notes stay suppressed.
  const visibleNote = learnerNote(note);
  const noteInfo = visibleNote && !smallCard
    ? <SourceInfo inline className="detail-footnote" label="About this sentence" align="end">{visibleNote}</SourceInfo>
    : null;
  // The recorded style label has one home per card form. In the static small grid card it
  // belongs to the caller's shared header row above the Hanzi (ExampleCardMeta), so the
  // reading line never repeats it; the full-width sentence presentation has no header row
  // and keeps the pill at the reading's right edge.
  const headingLabel = smallCard || !heading ? null
    : heading === 'Conversational' || heading === 'Written' ? <SentenceStylePill style={heading} sentence/> : <span className="sentence-style-pill">{heading}</span>;
  const accessories = sourceDetails || noteInfo || identity || headingLabel
    ? <>{sourceDetails}{noteInfo}{identity}{headingLabel}</>
    : null;
  const pinyinLine = showPinyinLine ? <span className="pinyin sentence-pinyin">
    {pairing ? <span>{pairing.tokens.map((t, i) => <span key={i}>
      {i > 0 && ' '}
      {t.leading}
      {t.pieces.map((piece, p) => piece.pair == null ? <span key={p}>{piece.text}</span> : <span key={p} className={`sentence-syllable${pairClass(piece.pair)}`} {...pairHandlers(piece.pair)}>{piece.text}</span>)}
      {t.trailing}
    </span>)}</span> : <span>{pinyin}</span>}
    <ExamplePronunciation request={audioRequest ?? { text: sentence, reading: pinyin ?? null, audio: null }} label={`sentence ${sentence}`}/>
    {/* Source details, the note's (i), HSK identity and recorded style stay together
        at the reading's right edge, including on small phrase cards. */}
    {accessories && <span className="sentence-card-tail">{accessories}</span>}
  </span> : null;
  const glyphNodes = Array.from(sentence).map((ch, i) => {
    const pair = pairing?.glyphPairs[i] ?? undefined;
    const pairProps = pair !== undefined ? pairHandlers(pair) : {};
    // Static detail examples never use direct record links. The existing character
    // quick-card hints remain available on Hanzi when that universal preference is on.
    if (hints) return hints.enabled && isHanziChar(ch)
      ? <HintChar key={i} glyph={ch} word={words[i] ?? null} focusable={false} className={`sentence-char${pairClass(pair)}`} {...pairProps}/>
      : <span key={i} className={pair !== undefined ? `sentence-char-plain${pairClass(pair)}` : undefined} {...pairProps}>{ch}</span>;
    if (smallCard) return <span key={i} className={`sentence-char-plain${pairClass(pair)}`} {...pairProps}>{ch}</span>;
    const word = words[i];
    if (word) return <Link key={i} to="/vocabulary" search={word.search} className={`sentence-char${pairClass(pair)}`} title={openDetailsHint(word.hanzi, word.search.tab)} onClick={onNavigate} {...pairProps}>{ch}</Link>;
    const dest = isHanziChar(ch) ? libraryDestination(ch, preferences.includeTraditional) : undefined;
    return dest
      ? <Link key={i} to="/characters" search={dest} className={`sentence-char${pairClass(pair)}`} title={openDetailsHint(ch, dest.tab)} onClick={onNavigate} {...(pair !== undefined ? pairHandlers(pair) : {})}>{ch}</Link>
      : <span key={i} className={pair !== undefined ? `sentence-char-plain${pairClass(pair)}` : undefined} {...(pair !== undefined ? pairHandlers(pair) : {})}>{ch}</span>;
  });
  const glyphs = glyphNodes;
  // The translation ends with the pinyin's terminal mark (. ! ?) — display rule
  // from alignSentenceEnding; the recorded text is never rewritten.
  const translated = translation ? (pinyin ? alignSentenceEnding(pinyin, translation) : translation) : undefined;

  // List keeps natural wrapping; side-layout grids synchronize the measured row.
  if (smallCard) return <div ref={smallBody} className={`glyph-usage-reference detail-example-reference sentence detail-sentence-example sentence-layout-${list ? 'side' : smallCardLayout}`}>
    {/* One copy stamp for the whole example: it copies the exact Hanzi shown in the box. */}
    <div className="sentence-hanzi-row sentence-example-glyphs"><p className="sentence-hanzi" lang="zh-CN">{glyphs}</p><CopyHanzi text={sentence}/></div>
    <span className="sentence-reading glyph-usage-facts">
      {pinyinLine}
      {/* With no visible reading, keep recorded accessories in the facts column
          without inventing a pronunciation line or a separate tall header. */}
      {!showPinyinLine && accessories && <span className="sentence-card-tail">{accessories}</span>}
      {translated && <span className="glyph-usage-meaning sentence-meaning"><MeaningText text={translated} sentence/></span>}
    </span>
    {visibleNote && <p className="sentence-note-footer">{visibleNote}</p>}
  </div>;

  {/* Line order follows the shared sentence pattern: hanzi first, then a row holding
      the pinyin with its speaker and the translation. The row wraps, so the translation
      shares the pinyin line only when it fits; otherwise it takes its own third line. */}
  return <div className="sentence">
    {/* Source/note markers, HSK identity and the style pill share the pinyin line's far
        right. With pinyin hidden or unrecorded, the same accessories fall back to one
        compact header; a pinyin-bearing card never grows an otherwise empty header. */}
    {!showPinyinLine && accessories && <div className="sentence-card-header">{accessories}</div>}
    <div className="sentence-hanzi-row"><p className={`sentence-hanzi${copySentence ? ' has-sentence-copy' : ''}`} lang="zh-CN"><span className="sentence-copy-text">{glyphs}</span>{/* The text and independent copy control share a centred row, including wrapped examples. */}{copySentence && <span className="sentence-copy"><CopyHanzi text={sentence}/></span>}</p></div>
    <span className="sentence-reading">
      {pinyinLine}
      {translated && <span className="sentence-meaning"><MeaningText text={translated} sentence/></span>}
    </span>
  </div>;
}
