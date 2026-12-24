import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/** Shared keyboard feedback: restart the same top-centred fade on each accepted
 * action, outside layout and pointer handling. Browser access stays after input. */
export function useShortcutNotice() {
  const [notice, setNotice] = useState<{ text: string; sequence: number } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  const showNotice = (text: string) => setNotice(previous => ({ text, sequence: (previous?.sequence ?? 0) + 1 }));
  const feedback = notice && createPortal(<div key={notice.sequence} className="view-shortcut-notice" role="status" aria-live="polite" aria-atomic="true">{notice.text}</div>, document.body);
  return { showNotice, feedback };
}

/** Library display/filter keys may pass through the explicitly marked Filters/View
 * shells, but editors and nested reference/help cards must still own their keys.
 * Called from key handlers only; never inspect browser state during rendering. */
export function libraryShortcutBlocked(event: KeyboardEvent) {
  const editing = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="searchbox"], [role="combobox"]';
  if ([event.target, document.activeElement].some(target => target instanceof Element && target.closest(editing))) return true;
  return Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"], [role="tooltip"], .lesson-hint-card')).some(card =>
    !card.closest('[hidden], [aria-hidden="true"], [data-state="closed"]') &&
    !card.hasAttribute('data-library-shortcuts')
  );
}
