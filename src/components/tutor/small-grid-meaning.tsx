import { useRef, type ReactNode } from 'react';
import { MeaningText, maskMeaningHanzi, useMeaningHanziHidden } from './meaning-text';
import { useSenseTrim } from './use-sense-trim';

/** Small detail-grid translation. Uses the library's measured whole-sense trim:
 * drop trailing translations beyond three lines, but keep a sole sense intact.
 * The full recorded text remains available in the title and underlying data. */
export function SmallGridMeaning({ text, after }: { text: string; /** Inline control after the text ("+N meanings"). */ after?: ReactNode }) {
  const hidden = useMeaningHanziHidden();
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useSenseTrim(ref, text, 3);
  return <span ref={ref} className="glyph-usage-meaning" title={hidden ? maskMeaningHanzi(text) : text}><MeaningText text={shown} qualifierPills="senses"/>{after}</span>;
}