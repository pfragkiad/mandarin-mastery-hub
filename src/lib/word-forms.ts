/** Exact word spellings recorded on the lexical entry or compact search row.
 * Shared by library/global/pronunciation searches. No Unicode normalization,
 * character-by-character script conversion or dictionary prose supplies aliases.
 */
export type WrittenFormsRecord = {
  hanzi: string;
  recordedForms?: readonly string[];
  entry?: { simplified?: string; traditional?: string | null };
  idiomMeta?: { traditional?: string };
};

export function recordedWordForms(word: WrittenFormsRecord): string[] {
  return [...new Set([word.hanzi, word.entry?.simplified, word.entry?.traditional,
    ...(word.recordedForms ?? []), word.idiomMeta?.traditional].filter((form): form is string => Boolean(form)))];
}
