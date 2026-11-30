/** Remove layout whitespace only between Han characters. Keep English/pinyin
 * word boundaries, punctuation and the exact recorded code points unchanged. */
export function normalizeHanziWhitespace(text: string): string {
  return text.replace(/([\p{Script=Han}\u31C0-\u31EF])\s+(?=[\p{Script=Han}\u31C0-\u31EF])/gu, '$1');
}

/** Browser selection can insert line breaks between individually boxed glyphs.
 * Only override a glyph-only selection, never mixed prose or editable fields. */
export function copySelectedHanzi(event: ClipboardEvent): void {
  const target = event.target;
  if (target instanceof Element && target.closest('input, textarea, [contenteditable="true"]')) return;
  const selected = window.getSelection()?.toString() ?? '';
  if (!/^[\p{Script=Han}\u31C0-\u31EF\s]+$/u.test(selected) || !event.clipboardData) return;
  const clean = normalizeHanziWhitespace(selected).trim();
  if (!clean) return;
  event.clipboardData.setData('text/plain', clean);
  event.preventDefault();
}