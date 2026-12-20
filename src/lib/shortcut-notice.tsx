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