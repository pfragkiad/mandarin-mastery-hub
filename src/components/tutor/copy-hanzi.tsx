import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { Check, Copy } from 'lucide-react';

/** Writes text to the clipboard; falls back to a hidden textarea where the async clipboard API
 *  is unavailable or refused (embedded previews, older browsers). Resolves to whether it worked. */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through to the textarea path */ }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch { return false; }
}

/** The small copy stamp straddling the bottom-right corner of a hanzi tile (library grid cards
 *  and the small "In a …" grid cards). It copies exactly `text` — the tile's recorded hanzi, so a
 *  multi-character word or phrase tile carries one stamp for the whole headword.
 *
 *  Input: `text`, the exact recorded hanzi (never a stand-in drawing or a derived form).
 *  State: `copied` swaps the icon for a tick for a moment as the only feedback.
 *  Tricky part: tiles sit inside card buttons, links and quick-card targets, so this is a
 *  span[role=button] (like TileSpeaker) that stops the event before it reaches them — copying
 *  never opens the card, follows the link or shows the hint. */
export function CopyHanzi({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const activate = (event: SyntheticEvent) => {
    event.stopPropagation();
    event.preventDefault();
    void copyText(text).then(ok => {
      if (!ok) return;
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1200);
    });
  };
  const label = copied ? `Copied ${text}` : `Copy ${text}`;
  return <span
    role="button"
    tabIndex={0}
    lang="en"
    className={`tile-copy${copied ? ' is-copied' : ''}`}
    aria-label={label}
    title={label}
    onClick={activate}
    onDoubleClick={event => event.stopPropagation()}
    onPointerDown={event => event.stopPropagation()}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') activate(event); }}
  >{copied ? <Check aria-hidden="true"/> : <Copy aria-hidden="true"/>}</span>;
}
