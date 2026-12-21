/** Comparison/display key only: case and canonical accent encoding do not change a
 * pronunciation. Tones remain distinct; source readings and record identities stay intact. */
export const readingKey = (reading: string): string => reading.trim().normalize('NFC').toLowerCase();

/** Group exact recorded pinyin, preserving the first occurrence and every distinct meaning.
 * No tone folding, sense splitting or cross-reading meaning inheritance is allowed. */
export function samePinyinGroups<T extends { reading: string; meaning: string }>(items: T[]): { reading: string; items: T[] }[] {
  const groups = new Map<string, { reading: string; items: T[] }>();
  for (const item of items) {
    const key = readingKey(item.reading);
    const group = groups.get(key);
    if (group) group.items.push(item);
    else groups.set(key, { reading: key, items: [item] });
  }
  return [...groups.values()];
}