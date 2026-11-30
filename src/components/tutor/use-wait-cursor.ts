import { useEffect } from 'react';

/**
 * Shared wait cursor (use-wait-cursor.ts): while `pending` is true the whole page
 * shows the hourglass, so a control that has already been clicked but whose work
 * has not painted yet never keeps offering the normal arrow.
 *
 * Inputs: `pending` — usually a `useTransition` flag or an equivalent "work is
 * running" boolean owned by the caller. The hook renders nothing and stores
 * nothing; it only borrows the document head for the lifetime of the pending
 * spell.
 *
 * Tricky logic: the rule is injected as a temporary `<style>` with `!important`
 * because component styles already set their own cursors (buttons, links, tiles),
 * and a per-element class could not beat them all. Each call appends its own
 * element and removes it on the next change or on unmount, so two overlapping
 * owners never leave a stranded hourglass behind, and the cleanup is what keeps a
 * test DOM clean between cases.
 */
export function useWaitCursor(pending: boolean) {
  useEffect(() => {
    if (!pending) return;
    const style = document.createElement('style');
    style.textContent = '* { cursor: wait !important; }';
    document.head.appendChild(style);
    return () => style.remove();
  }, [pending]);
}
