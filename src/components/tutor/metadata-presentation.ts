/** Presentation only: preserve fallback labels and treat them consistently across cards and controls. */
export function missingMetadataClass(text: unknown): string {
  return typeof text === 'string' && /^(unclassified|unspecified|uncategorized|uncategorised)$/i.test(text.trim())
    ? 'unclassified-option'
    : '';
}

/** Summary rows omit absent classifications; full Facts and filters retain their fallbacks. */
export function hasRecordedMetadata(text: unknown): boolean {
  return typeof text === 'string' && text.trim().length > 0 && !missingMetadataClass(text);
}