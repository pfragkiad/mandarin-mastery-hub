/** Presentation only: preserve fallback labels and treat them consistently across cards and controls. */
export function missingMetadataClass(text: unknown): string {
  return typeof text === 'string' && /^(unclassified|unspecified|uncategorized|uncategorised)$/i.test(text.trim())
    ? 'unclassified-option'
    : '';
}