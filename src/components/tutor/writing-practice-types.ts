/** Type-only contracts for writer and presentation modules; no runtime values
 * or data loading, so views can share inputs without importing the native writer. */
import type { ReactNode } from 'react';
import type { StrokeLabel } from '@/lib/stroke-name-fallback';
import type { PracticeMode } from '@/lib/practice-mode';

export type StrokeInfo = StrokeLabel;
export type SingleReading = { spoken: string; reading: string; onError?: ((message: string | null) => void) | undefined };
export type TileFact = { meaning?: string | undefined; rank?: ReactNode; identity?: ReactNode; position?: string | undefined; sizers?: string[] | undefined };
export type TileRepeat = { count: number; note: string };
export type ProgressTileWord = { repeat?: TileRepeat | undefined; fact?: TileFact | undefined; reading: string | null; label: string; glyph?: string | undefined; ink?: string | undefined; hidden?: boolean | undefined; onError?: ((message: string | null) => void) | undefined };

// Host-owned drawer selection and exact per-character progress snapshots.
/** The breakdown the Decomposition tab opens: `info` is its source note (shown beside the tab
 *  while it is open, like the Strokes tab's own note) and `body` fills the drawer. */
export type PanelDrawer = { info: ReactNode; body: ReactNode };
export type PracticePanel = '' | 'strokes' | 'decomposition' | 'etymology';
export type StrokeInspection = { index: number };
/** One character's tracing/recall progress inside a word: the next undrawn stroke, the
 *  scores and status line, and the mode they were drawn in. Reported by WritingPractice
 *  (onProgress) and handed back (savedProgress) so switching characters keeps each one. */
export type PracticeProgress = { character: string; mode: PracticeMode; start: number; total: number; scores: (number | null)[]; mistakes: (number | null)[]; prefix: number; message: string };
