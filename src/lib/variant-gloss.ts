// Presents the translation of a vocabulary record whose only recorded meaning is a CC-CEDICT
// "variant of <form>[<reading>]" note (HSK 7358 艰巨 → "variant of 艱鉅|艰巨[jian1 ju4]").
//
// The gloss shown instead is the one already recorded for the referenced form in the supplied
// CC-CEDICT export; scripts/import-variant-glosses.py resolves it into
// src/data/vocabulary/variant-glosses.json. The record's own meaning text is never rewritten: the
// note stays in the data and is offered to the detail card's ⓘ source details, so a learner sees a
// translation while the provenance of that translation stays visible.
//
// Fail closed: a record only gets a gloss while the generated row still matches its recorded
// meanings exactly, so a corrected or re-reviewed meaning never shows a stale gloss.
import variantGlossData from '@/data/vocabulary/variant-glosses.json';
import { TRANSLATION_SEPARATOR, type Entry } from './data-contract';

/** One generated row: a record, the note it carried, and the referenced form's recorded gloss. */
type GeneratedVariant = {
  id: string;
  hsk_index: number | null;
  headword: string;
  recordedMeanings: string[];
  variants: { headword: string; simplified: string; pinyin: string; glosses: string[]; sourceEntry: string }[];
  meaningSource: Record<string, unknown> | null;
};

const rows = (variantGlossData as unknown as { rows: GeneratedVariant[] }).rows;
const byRecordId = new Map(rows.map(row => [row.id, row]));

export type VariantGloss = {
  /** The referenced form's recorded gloss, joined the way every other translation is. */
  meaning: string;
  /** The note exactly as recorded on this record, for the ⓘ source details. */
  note: string;
  /** Provenance naming the referenced form and the dictionary the gloss comes from. */
  source: string;
};

/** The referenced form named by a note, with its simplified form when the two differ. */
const formLabel = (variant: GeneratedVariant['variants'][number]) =>
  variant.simplified && variant.simplified !== variant.headword ? `${variant.headword} (${variant.simplified})` : variant.headword;

/**
 * The gloss to show for a record whose meanings are only a "variant of …" note, or null when the
 * record carries a real meaning, has no generated row, or its meanings no longer match the row
 * it was generated from.
 */
export function variantGlossFor(entry: Entry): VariantGloss | null {
  const row = byRecordId.get(entry.id);
  if (!row) return null;
  if (entry.meanings.length !== row.recordedMeanings.length
    || entry.meanings.some((meaning, index) => meaning !== row.recordedMeanings[index])) return null;
  const glosses = [...new Set(row.variants.flatMap(variant => variant.glosses))];
  if (!glosses.length) return null;
  const forms = [...new Set(row.variants.map(formLabel))].join(', ');
  const dictionary = typeof row.meaningSource?.['name'] === 'string' ? row.meaningSource['name'] : 'CC-CEDICT';
  return {
    meaning: glosses.join(TRANSLATION_SEPARATOR),
    note: row.recordedMeanings.join(TRANSLATION_SEPARATOR),
    source: `Gloss recorded for ${forms}, the form this entry is a variant of · ${dictionary}`,
  };
}
