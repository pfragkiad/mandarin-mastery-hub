import { vocabularyData } from '@/lib/data-contract';
import { vocabularyKind } from '@/lib/mandarin';
import { openDetailsHint } from '@/lib/tile-hints';
import { Link } from '@tanstack/react-router';
import { parsePinyin, toneMark } from '@/lib/pinyin-guide';
import { MeaningReading } from './meaning-reading';
import { MeaningWordLink } from './meaning-word-link';
import { CardDetailsAction } from './record-card-footer';
import { useOptionalWorkspace } from './workspace';
import { createContext, Fragment, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { isCantoneseUsage, pronunciationNote } from '@/lib/translation-senses';
import { meaningSegments, regionalMeaningLabel } from '@/lib/meaning-presentation';
import { buildMeaningWordIndex, hasMeaningWordCandidate, meaningWordSegments, resolveMeaningWord, type MeaningWordIndex } from '@/lib/meaning-word-links';

/** Recall/Drawing scope: mask written references before parsing them, so neither
 * visible translations nor inline reference speakers expose the hidden answer.
 * Source records and ordinary Trace/Usage rendering stay untouched. */
export const MeaningHanziHidden = createContext(false);
export const useMeaningHanziHidden = () => useContext(MeaningHanziHidden);
export const maskMeaningHanzi = (text: string) => text.replace(/[\p{Script=Han}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+/gu, '…');

/** Display-only conversion of explicit dictionary pinyin (numbered or tone-marked).
 * Context retains the written reference across italic splits; it never supplies a reading. */
export function meaningReadings(text: string, preceding = ''): Array<{ text: string; reading?: string; glyph?: string }> {
  const parts: Array<{ text: string; reading?: string; glyph?: string }> = [];
  let start = 0;
  // Do not consume an explanatory parenthesis containing a bracketed reading:
  // `(short name 渝[Yu2])` must reach the same exact-reading renderer as `渝[Yu2]`.
  for (const match of text.matchAll(/\[([^\[\]\n]+)\]|[（(]([^（）()\[\]\n]+)[）)]/g)) {
    const raw = (match[1] ?? match[2])?.trim().normalize('NFC');
    if (!raw) continue;
    const numbered = /^(?:[a-züÜvV:]+[1-5][\s'’-]*)+$/i.test(raw);
    // Ordinary parenthesised English stays prose; require explicit tones, never guess them.
    if (!numbered && (!/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹ]/i.test(raw) || !/^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹ\s'’-]+$/i.test(raw))) continue;
    const tokens = numbered ? [...raw.matchAll(/[a-züÜvV:]+[1-5]/gi)].map(token => token[0]) : raw.split(/[\s'’-]+/).filter(Boolean);
    const syllables = tokens.map(parsePinyin);
    if (syllables.some(syllable => !syllable)) continue;
    const reading = syllables.map(syllable => syllable ? toneMark(syllable.base, syllable.tone ?? 5) : '').join(' ');
    const glyph = `${preceding}${text.slice(0, match.index)}`.match(/([\p{Script=Han}]+)\s*$/u)?.[1] ?? '';
    parts.push({ text: text.slice(start, match.index) }, { text: match[0], reading, glyph });
    start = match.index + match[0].length;
  }
  parts.push({ text: text.slice(start) });
  return parts;
}

/** Hint word headers already speak this exact reading. Hide only a standalone
 * duplicate pronunciation token; other readings and named Hanzi references stay.
 * This is display-only: recorded translations and meaning counts remain intact. */
export function withoutRepeatedMeaningReading(text: string, reading: string): string {
  const expected = meaningReadings(`(${reading})`).find(piece => piece.reading)?.reading;
  if (!expected) return text;
  return meaningReadings(text).map(piece =>
    piece.reading === expected && !piece.glyph ? '' : piece.text,
  ).join('').trim();
}

type DictionaryExample = { hanzi: string; reading: string; spoken: string; translation: string };

/** Recognise CC-CEDICT's explicit `as in 汉字 (pinyin) "translation" or …` examples.
 * Fail closed unless every example has a valid recorded reading and quoted translation;
 * arbitrary parenthesised prose stays inline. Source strings are never rewritten. */
export function stackedDictionaryExamples(text: string): { lead: string; examples: DictionaryExample[]; tail: string } | null {
  const matches = [...text.matchAll(/[\p{Script=Han}]+(?:\s*\/\s*[\p{Script=Han}]+)*\s*(?:\[[^\[\]\n]+\]|\([^()\n]+\))\s*"[^"\n]*"/gu)];
  const first = matches[0];
  if (!first || first.index === undefined || !/\bas in\s+$/.test(text.slice(0, first.index))) return null;
  const examples: DictionaryExample[] = [];
  let end = first.index;
  for (const match of matches) {
    const index = match.index;
    if (index === undefined || (examples.length > 0 && !/^\s+or\s+$/.test(text.slice(end, index)))) return null;
    const found = /^([\p{Script=Han}]+(?:\s*\/\s*[\p{Script=Han}]+)*)\s*(\[[^\[\]\n]+\]|\([^()\n]+\))\s*"([^"\n]*)"$/u.exec(match[0]);
    if (!found) return null;
    const hanzi = found[1] ?? '';
    const readingToken = found[2] ?? '';
    const readings = meaningReadings(readingToken, hanzi).filter(piece => piece.reading);
    const reading = readings.length === 1 ? readings[0]?.reading : undefined;
    if (!reading) return null;
    examples.push({
      hanzi,
      reading,
      // For a script pair, audio follows the final exact written form, as inline readings do.
      spoken: hanzi.match(/([\p{Script=Han}]+)\s*$/u)?.[1] ?? hanzi,
      translation: found[3] ?? '',
    });
    end = index + match[0].length;
  }
  const tail = text.slice(end);
  return /^\s*\)?$/.test(tail) ? { lead: text.slice(0, first.index), examples, tail } : null;
}

/** Shared structured example presentation; the source reading owns its independent audio.
 * Exact word matches open through the common small-card chevron. The Hanzi stays inert so
 * a reading card never navigates accidentally while the learner is selecting or copying it. */
function DictionaryExamples({ value, wordIndex }: { value: NonNullable<ReturnType<typeof stackedDictionaryExamples>>; wordIndex: MeaningWordIndex | null }) {
  return <span className="dictionary-example-sense">
    <span className="dictionary-example-lead"><MeaningText text={value.tail.trim() === ')' ? value.lead.replace(/^[（(]/u, '') : value.lead} notes/></span>
    <span className="dictionary-example-list">{value.examples.map(example => {
      const linked = wordIndex ? resolveMeaningWord(wordIndex, example.hanzi.split(/\s*[|/]\s*/u), example.reading) : null;
      const kind = linked ? vocabularyKind(linked) : null;
      const hint = linked && kind ? openDetailsHint(linked.hanzi, kind) : '';
      return <span className="dictionary-example" key={`${example.hanzi}-${example.reading}`}>
        <span className="dictionary-example-heading">
          <span lang="zh-CN" className="dictionary-example-hanzi">{example.hanzi}</span>
          <MeaningReading reading={example.reading} glyph={example.spoken} stacked bare/>
        </span>
        <span lang="en" className="dictionary-example-translation">{example.translation}</span>
        {linked && kind && <CardDetailsAction hanzi={linked.hanzi} className="small-card-target" renderLink={content => <Link to="/vocabulary" search={{ tab: kind, word: linked.id }} resetScroll={false} title={hint} aria-label={hint}>{content}</Link>}/>}
      </span>;
    })}</span>
  </span>;
}

/** Compatibility splitter backed by the policy used by the renderer and audit. */
export function meaningParts(text: string): string[] {
  const parts: string[] = [];
  let lexical = '';
  for (const segment of meaningSegments(text)) {
    if (segment.style === 'text') lexical += segment.text;
    else { parts.push(lexical, segment.text); lexical = ''; }
  }
  parts.push(lexical);
  return parts;
}

/** Abbreviations and ellipses whose final period is part of the word, not sentence punctuation. */
const KEEP_FINAL_PERIOD = /(?:\b(?:etc|e\.g|i\.e|cf|esp|approx|lit|fig|abbr|usu|var|ca)\.|\.\.\.)$/i;

/**
 * Translations are glosses, not sentences: one trailing period is trimmed for display
 * ("King, ruler, surname." → "King, ruler, surname"), keeping "etc.", "e.g." and "...".
 * Display-only — the recorded text is never rewritten.
 */
/**
 * Translations of recorded vocabulary entries whose Chinese ends with sentence punctuation
 * (我姓王。) are full sentences, so their final period is kept. Exact text match only.
 */
let sentenceTranslations: Set<string> | null = null;
let sentenceTranslationCount = -1;
function getSentenceTranslations(): Set<string> {
  if (!sentenceTranslations || sentenceTranslationCount !== vocabularyData.entries.length) {
    sentenceTranslationCount = vocabularyData.entries.length;
    sentenceTranslations = new Set(vocabularyData.entries
      .filter(entry => /[。！？.!?]$/.test(entry.simplified.trim()))
      .flatMap(entry => [...entry.meanings.map(meaning => meaning.trim()), entry.meanings.join(' · ').trim(), entry.meanings.join('; ').trim()]));
  }
  return sentenceTranslations;
}

export function trimTranslationPeriod(text: string): string {
  const trimmed = text.trimEnd();
  if (getSentenceTranslations().has(trimmed)) return trimmed;
  return trimmed.endsWith('.') && !KEEP_FINAL_PERIOD.test(trimmed) ? trimmed.slice(0, -1).trimEnd() : trimmed;
}

/**
 * A dictionary note saying that no meaning is recorded for a form ("Note: meaning unattested in
 * historical dictionaries (…)"). It is not a translation, so every surface shows it as a grey
 * italic note: the "Note:" prefix goes, the first letter is capitalised and the generic
 * "(only pronunciation recorded)" tail is dropped, while any other bracketed detail (a suspected
 * variant, a reading scope) stays. The recorded text itself is unchanged in data, search and (i).
 */
export function unattestedMeaningNote(text: string): string | null {
  const match = /^Note:\s*(meaning unattested\b.*)$/isu.exec(text.trim());
  if (!match) return null;
  const body = match[1]!.replace(/\s*[（(]only pronunciation recorded[）)]\s*$/iu, '').replace(/\.$/, '');
  return body.charAt(0).toUpperCase() + body.slice(1);
}

/**
 * One category/explanation policy covers every reading and library. Compact categories
 * become pills even after lexical text; explanatory grammar stays italic with or without
 * parentheses. Surrounding translations remain upright and keep their recorded text.
 * `sentence` keeps a full-sentence translation (example sentences) exactly as recorded.
 * `notes` selects the reading/meaning-form prose style shared with List rows: an
 * explanation is grey and upright, and a standalone bracketed note drops only its outer
 * bracket pair. Without it (cards, details, hints) prose stays italic as recorded.
 * Either way the label/prose decision is the same shared policy; only the ink differs.
 */
/** Keeps `tail` (a "+N meanings" pill) on the line of the translation's last word: the last
 *  word and the pill share one unbreakable span, so the pill can never start a line alone.
 *  Only the final word is bound, so a long translation still wraps normally before it. */
function withTail(content: ReactNode[], tail: ReactNode): ReactNode[] {
  const last = content[content.length - 1];
  if (typeof last !== 'string') return [...content.slice(0, -1), <span key="tail" className="meaning-tail">{last}{tail}</span>];
  const cut = last.search(/\S+\s*$/u);
  return [...content.slice(0, -1), last.slice(0, Math.max(0, cut)), <span key="tail" className="meaning-tail">{last.slice(Math.max(0, cut)).trimEnd()}{tail}</span>];
}

export function MeaningText({ text, hideHanzi = false, sentence = false, qualifierPills = true, stackExamples = false, notes = stackExamples, tail }: { /** Shown directly after the text and kept on its last line (see withTail). */ tail?: ReactNode; text: string; hideHanzi?: boolean; sentence?: boolean; qualifierPills?: boolean | 'senses'; /** Grey upright explanations, as in reading forms, meaning forms and List rows. */ notes?: boolean; /** Readings forms retain stacked dictionary examples and grey explanatory notes. */ stackExamples?: boolean }) {
  const workspace = useOptionalWorkspace();
  const hidden = useMeaningHanziHidden() || hideHanzi;
  const safeText = hidden ? maskMeaningHanzi(text) : text;
  const displayed = sentence ? safeText : trimTranslationPeriod(safeText);
  const wantsWordLinks = !sentence && !hidden && workspace !== null && hasMeaningWordCandidate(displayed);
  const lookupSource = workspace ? (workspace.vocabularyReady ? workspace.items : workspace.vocabularySearchWords) : null;
  useEffect(() => {
    if (wantsWordLinks && workspace && !lookupSource) workspace.ensureVocabularySearch();
  }, [wantsWordLinks, workspace, lookupSource]);
  const wordIndex = useMemo(
    () => (wantsWordLinks && lookupSource ? buildMeaningWordIndex(lookupSource) : null),
    [wantsWordLinks, lookupSource],
  );
  const unattested = sentence ? null : unattestedMeaningNote(safeText);
  if (unattested !== null) return <><span className="meaning-unattested">{unattested}</span>{tail}</>;
  // Recognise the complete reference before label/prose segmentation splits its pinyin
  // parentheses away from the Hanzi and quoted translation (e.g. 子 → 椅子).
  const completeExample = stackExamples && !sentence ? stackedDictionaryExamples(displayed) : null;
  if (completeExample) return <><DictionaryExamples value={completeExample} wordIndex={wordIndex}/>{tail}</>;
  const parts = meaningSegments(displayed, sentence);
  if (!parts.length) return <>{tail}</>;
  return <>{parts.map((segment, index) => {
    const part = segment.text;
    const stacked = stackExamples ? stackedDictionaryExamples(part) : null;
    const final = tail != null && tail !== false && index === parts.length - 1;
    if (stacked) return <Fragment key={index}><DictionaryExamples value={stacked} wordIndex={wordIndex}/>{final ? tail : null}</Fragment>;
    // Recorded pronunciation notes keep their separate audio-capable presentation.
    // Categories inside an explanatory outer bracket never escape that context.
    const pronunciation = !sentence && qualifierPills && segment.reason !== 'unbalanced parentheses' ? pronunciationNote(part) : null;
    const qualifier = qualifierPills && (!sentence || segment.reason === 'literal or figurative gloss label')
      ? pronunciation ?? (segment.style === 'pill' ? (segment.parenthesized ? part.slice(1, -1) : part).trim() : null)
      : null;
    const regionalLabel = qualifier === null ? null : regionalMeaningLabel(qualifier);
    const regional = regionalLabel === 'Taiwan' || (qualifier !== null && /^Taiwan(?:\s|$)/i.test(qualifier));
    const cantonese = regionalLabel === 'Cantonese' || (qualifier !== null && isCantoneseUsage(qualifier));
    const label = regionalLabel ?? (cantonese ? 'Cantonese' : qualifier ?? part);
    // Readings-form notes keep their source text but drop only the outer bracket pair.
    // Translation-internal parentheses are ordinary translation text and stay untouched.
    const proseNotes = notes || stackExamples;
    const note = proseNotes && !sentence && segment.parenthesized && qualifier === null && /^[（(].*[）)]$/su.test(part.trim()) ? part.trim().slice(1, -1) : null;
    const readingPieces = meaningReadings(note ?? label, parts.slice(0, index).map(part => part.text).join(''));
    const pieces: ReactNode[] = readingPieces.flatMap((piece, i) => {
      if (piece.reading) return [<MeaningReading key={`r-${i}`} reading={piece.reading} glyph={piece.glyph ?? ''} bare={qualifier !== null || (proseNotes && !piece.glyph)}/>];
      const nextReading = readingPieces[i + 1]?.reading;
      return meaningWordSegments(piece.text, wordIndex, nextReading).map((seg, j) =>
        seg.word ? <MeaningWordLink key={`w-${i}-${j}`} word={seg.word} text={seg.text}/> : seg.text,
      );
    });
    // A qualifier pill is already unbreakable: the tail joins it from outside the pill.
    const content = final && qualifier === null ? withTail(pieces, tail) : pieces;
    if (qualifier !== null && final) return <span key={index} className="meaning-tail"><span className={`word-hsk-id phrase-style-pill translation-qualifier${regional ? ' translation-region' : ''}${cantonese ? ' translation-cantonese' : ''}`}>{content}</span>{tail}</span>;
    if (qualifier !== null) return <span key={index} className={`word-hsk-id phrase-style-pill translation-qualifier${regional ? ' translation-region' : ''}${cantonese ? ' translation-cantonese' : ''}`}>{content}</span>;
    if (note !== null) return <span key={index} className="meaning-parenthetical">{content}</span>;
    // An unbracketed explanation ("structural particle marking an adverbial") is the same
    // kind of prose as a bracketed one, so it shares that grey note ink in these forms.
    if (proseNotes && !sentence && segment.style === 'prose') return <span key={index} className="meaning-parenthetical">{content}</span>;
    return segment.style === 'prose' || segment.style === 'pill'
      ? <em key={index} className="italic">{content}</em>
      : <Fragment key={index}>{content}</Fragment>;
  })}</>;
}
