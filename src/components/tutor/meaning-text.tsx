import { vocabularyData } from '@/lib/data-contract';
import { parsePinyin, toneMark } from '@/lib/pinyin-guide';
import { MeaningReading } from './meaning-reading';
import { Fragment } from 'react';
import { isCantoneseUsage, pronunciationNote, REVIEWED_USAGE_LABELS, showUsageLabelPill, translationQualifier } from '@/lib/translation-senses';

/** Display-only conversion of explicit dictionary pinyin (numbered or tone-marked).
 * Context retains the written reference across italic splits; it never supplies a reading. */
export function meaningReadings(text: string, preceding = ''): Array<{ text: string; reading?: string; glyph?: string }> {
  const parts: Array<{ text: string; reading?: string; glyph?: string }> = [];
  let start = 0;
  for (const match of text.matchAll(/\[([^\[\]\n]+)\]|[（(]([^（）()\n]+)[）)]/g)) {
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

/** Split points: form descriptions and parenthesised spans are not lexical translations. */
const SPLIT = /(component form of[^;·\n]*|[（(](?:[^（）()·\n]|[（(][^（）()·\n]*[）)])*[）)])/gi;

/** Pure splitter so the italic rule is testable without rendering. */
export function meaningParts(text: string): string[] {
  return text.split(SPLIT);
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
 * Form descriptions and parenthesised spans render italic; surrounding meanings stay upright.
 * `sentence` keeps a full-sentence translation (example sentences) exactly as recorded.
 */
export function MeaningText({ text, sentence = false, qualifierPills = false, stackExamples = false }: { text: string; sentence?: boolean; qualifierPills?: boolean | 'senses'; /** Readings forms stack recognised dictionary examples; cards retain inline previews. */ stackExamples?: boolean }) {
  const parts = meaningParts(sentence ? text : trimTranslationPeriod(text));
  // 'senses' (cards): the text joins several senses with "; ", so a label opens an entry when it
  // follows the last top-level separator ("this; these; (bound form) this"). Separators inside
  // brackets sit in their own bracketed part and never count.
  const before = (index: number) => {
    if (qualifierPills !== 'senses') return parts.slice(0, index).join('');
    let text = '';
    for (let i = index - 1; i >= 0; i -= 1) {
      const part = parts[i] ?? '';
      const cut = /^[（(]/.test(part) ? -1 : Math.max(part.lastIndexOf(';'), part.lastIndexOf('；'), part.lastIndexOf('·'));
      if (cut >= 0) return part.slice(cut + 1) + text;
      text = part + text;
    }
    return text;
  };
  return <>{parts.map((part, index) => {
    const stacked = stackExamples ? stackedDictionaryExamples(part) : null;
    if (stacked) return <span key={index} className="dictionary-example-sense"><span className="dictionary-example-lead">{stacked.lead.replace(/^[（(]/u, '')}</span><span className="dictionary-example-list">{stacked.examples.map(example => <span className="dictionary-example" key={`${example.hanzi}-${example.reading}`}>
      <span className="dictionary-example-heading"><span lang="zh-CN" className="dictionary-example-hanzi">{example.hanzi}</span><MeaningReading reading={example.reading} glyph={example.spoken} stacked bare/></span>
      <span lang="en" className="dictionary-example-translation">{example.translation}</span>
    </span>)}</span></span>;
    // Chips: labels opening the entry, plus a pronunciation note closing it ("(Taiwan pr. [han4])").
    const found = qualifierPills
      ? translationQualifier(part, before(index)) ?? (parts.slice(index + 1).join('').trim() ? null : pronunciationNote(part))
      : null;
    // Cards pill only short labels the readings form itself shows as pills. Long explanatory
    // notes remain italic prose in both places; pronunciation chips keep their compact audio.
    const pronunciation = pronunciationNote(part);
    // Owner-reviewed exception in readings forms: this grammatical label belongs to ~'s,
    // so it need not open a separate sense to read as a pill.
    const inlineQualifier = stackExamples && part.trim() === '(possessive particle)' ? 'possessive particle' : null;
    const qualifier = inlineQualifier ?? (found !== null && (pronunciation !== null || showUsageLabelPill(found)) && (qualifierPills !== 'senses' || pronunciation !== null || REVIEWED_USAGE_LABELS.has(found)) ? found : null);
    const regional = qualifier !== null && /^Taiwan(?:\s|$)/i.test(qualifier);
    const cantonese = qualifier !== null && isCantoneseUsage(qualifier);
    const label = qualifier === 'Taiwan reading' ? 'Taiwan' : cantonese ? 'Cantonese' : qualifier ?? part;
    // Readings-form notes keep their source text but drop only the outer bracket pair.
    // Translation-internal parentheses are ordinary translation text and stay untouched.
    const note = stackExamples && qualifier === null && /^[（(].*[）)]$/su.test(part.trim()) ? part.trim().slice(1, -1) : null;
    const content = meaningReadings(note ?? label, parts.slice(0, index).join('')).map((piece, i) => piece.reading
      ? <MeaningReading key={i} reading={piece.reading} glyph={piece.glyph ?? ''} bare={stackExamples || qualifier !== null}/>
      : piece.text);
    if (qualifier !== null) return <span key={index} className={`word-hsk-id phrase-style-pill translation-qualifier${regional ? ' translation-region' : ''}${cantonese ? ' translation-cantonese' : ''}`}>{content}</span>;
    if (note !== null) return <span key={index} className="meaning-parenthetical">{content}</span>;
    return /^component form of/i.test(part) || /^[（(]/.test(part)
      ? <em key={index} className="italic">{content}</em>
      : <Fragment key={index}>{content}</Fragment>;
  })}</>;
}
