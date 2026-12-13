import type { ReactNode } from 'react';

/** Shared audio capsule for cards and Start. Children retain their own exact playback,
 * availability and navigation; this wrapper only supplies consistent border and spacing. */
export function AudioControlGroup({ children }: { children: ReactNode }) {
  return <span className="catalog-detail-audio-group">{children}</span>;
}