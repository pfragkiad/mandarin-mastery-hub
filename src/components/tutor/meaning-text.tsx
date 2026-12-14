import { vocabularyData } from '@/lib/data-contract';
import { parsePinyin, toneMark } from '@/lib/pinyin-guide';
import { MeaningReading } from './meaning-reading';
import { Fragment } from 'react';
import { isCantoneseUsage, pronunciationNote, translationQualifier } from '@/lib/translation-senses';

/** Display-only conversion of explicitly numbered dictionary readings. Unsupported
 * bracket content stays literal; no reading is derived from a neighbouring glyph. */
export function meaningReadings(text: string): Array<{ text: string; reading?: string; glyph?: string }> {
  const parts: Array<{ text: string; reading?: string; glyph?: string }> = [];
  let start = 0;
  for (const match of text.matchAll(/\[([^\[\]\n]+)\]/g)) {
    const raw = match[1];
    if (!raw || !/^(?:[a-züÜvV:]+[1-5][\s'’-]*)+$/i.test(raw)) continue;
    const syllables = [...raw.matchAll(/[a-züÜvV:]+[1-5]/gi)].map(token => parsePinyin(token[0]));
    if (syllables.some(syllable => !syllable?.tone)) continue;
    const reading = syllables.map(syllable => syllable?.tone ? toneMark(syllable.base, syllable.tone) : '').join(' ');
    const glyph = text.slice(0, match.index).match(/([\p{Script=Han}]+)\s*$/u)?.[1] ?? '';
    parts.push({ text: text.slice(start, match.index) }, { text: match[0], reading, glyph });
    start = match.index + match[0].length;
  }
  parts.push({ text: text.slice(start) });
  return parts;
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
export function MeaningText({ text, sentence = false, qualifierPills = false }: { text: string; sentence?: boolean; qualifierPills?: boolean }) {
  const parts = meaningParts(sentence ? text : trimTranslationPeriod(text));
  return <>{parts.map((part, index) => {
    // Chips: labels opening the entry, plus a pronunciation note closing it ("(Taiwan pr. [han4])").
    const qualifier = qualifierPills
      ? translationQualifier(part, parts.slice(0, index).join('')) ?? (parts.slice(index + 1).join('').trim() ? null : pronunciationNote(part))
      : null;
    const regional = qualifier !== null && /^Taiwan(?:\s|$)/i.test(qualifier);
    const cantonese = qualifier !== null && isCantoneseUsage(qualifier);
    const label = qualifier === 'Taiwan reading' ? 'Taiwan' : cantonese ? 'Cantonese' : qualifier ?? part;
    const content = meaningReadings(label).map((piece, i) => piece.reading
      ? <MeaningReading key={i} reading={piece.reading} glyph={piece.glyph ?? ''} bare={qualifier !== null}/>
      : piece.text);
    if (qualifier !== null) return <span key={index} className={`word-hsk-id phrase-style-pill translation-qualifier${regional ? ' translation-region' : ''}${cantonese ? ' translation-cantonese' : ''}`}>{content}</span>;
    return /^component form of/i.test(part) || /^[（(]/.test(part)
      ? <em key={index} className="italic">{content}</em>
      : <Fragment key={index}>{content}</Fragment>;
  })}</>;
}
