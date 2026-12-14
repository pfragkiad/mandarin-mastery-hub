/** Group exact recorded pinyin, preserving the first occurrence and every distinct meaning.
 * No tone folding, sense splitting or cross-reading meaning inheritance is allowed. */
export function samePinyinGroups<T extends { reading: string; meaning: string }>(items: T[]): { reading: string; items: T[] }[] {
  const groups = new Map<string, { reading: string; items: T[] }>();
  for (const item of items) {
    const group = groups.get(item.reading);
    if (group) group.items.push(item);
    else groups.set(item.reading, { reading: item.reading, items: [item] });
  }
  return [...groups.values()];
}