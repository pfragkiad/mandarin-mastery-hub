/** Exact-glyph catalogue/vocabulary facts shared by host and selector. The existing
 * version/count cache stays in one module; no records are derived at import time. */
import { words } from '@/lib/mandarin';
import { catalog } from '@/lib/catalog-store';
import { referenceCatalog, type ReferenceKind } from '@/lib/character-library';

type CharFact = { pinyin: string; meaning: string; kind: ReferenceKind; note: string; word?: { pinyin: string; meaning: string } };

// Vocabulary and the reference catalog each describe characters. Merge the two so the
// practice page can show pinyin and a translation for whatever the reader arrives with.
let factsCache: { version: number; wordCount: number; index: Record<string, CharFact> } | null = null;
export function charFacts(): Record<string, CharFact> {
  if (factsCache?.version === catalog.version && factsCache?.wordCount === words.length) return factsCache.index;
  const index: Record<string, CharFact> = {};
  for (const { kind, entries } of referenceCatalog) {
    for (const [hanzi, pinyin, meaning, note] of entries) index[hanzi] = { pinyin, meaning, kind, note };
  }
  for (const word of words) {
    if (word.hanzi.length > 1) continue;
    const known = index[word.hanzi];
    // The character's own record wins (the card and Practice must agree, 和 hé "harmony");
    // the HSK word that is spelt with it rides along as `word` for a separate line. Only a
    // glyph with no catalogue record takes the word's reading and meaning as its own.
    index[word.hanzi] = known
      ? { ...known, word: known.word ?? { pinyin: word.pinyin, meaning: word.meaning } }
      : { pinyin: word.pinyin, meaning: word.meaning, kind: 'Character', note: `${word.type} · ${word.collection}` };
  }
  factsCache = { version: catalog.version, wordCount: words.length, index };
  return index;
}
