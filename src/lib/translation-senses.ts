/** Display-only sense boundaries: semicolons inside recorded parentheses stay in their
 * original sense. Unbalanced parentheses fail closed to the unchanged complete text. */
export function translationSenses(text: string): string[] {
  const stack: string[] = [];
  const senses: string[] = [];
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '(' || char === '（') stack.push(char);
    else if (char === ')' || char === '）') {
      if (stack.pop() !== (char === ')' ? '(' : '（')) return [text];
    } else if (char === ';' && stack.length === 0) {
      senses.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  if (stack.length) return [text];
  senses.push(text.slice(start).trim());
  return senses.filter(Boolean);
}

/** Only explicit parenthesised usage notes become pills. Character/form references
 * remain prose, with their recorded glyph and pronunciation handled by MeaningText. */
export function translationQualifier(part: string, precedingText = ''): string | null {
  if (precedingText.trim()) return null;
  if (!/^[（(].*[）)]$/s.test(part)) return null;
  const label = part.slice(1, -1);
  return /\p{Script=Han}|\b(?:variant|form) of\b/iu.test(label) ? null : label;
}

/** A dropdown is useful only when the exact-pinyin group contains multiple senses. */
export function hasMultipleTranslationSenses(items: { meaning: string }[]): boolean {
  return items.reduce((count, item) => count + translationSenses(item.meaning).length, 0) > 1;
}