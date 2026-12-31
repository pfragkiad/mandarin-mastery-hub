/** Shared practice presentation inputs only. No runtime values or data loading;
 * keeps progress/selector views independent of the native writer module. */
import type { ReactNode } from 'react';
import type { StrokeLabel } from '@/lib/stroke-name-fallback';

export type StrokeInfo = StrokeLabel;
export type SingleReading = { spoken: string; reading: string; onError?: ((message: string | null) => void) | undefined };
export type TileFact = { meaning?: string | undefined; rank?: ReactNode; identity?: ReactNode; position?: string | undefined; sizers?: string[] | undefined };
export type TileRepeat = { count: number; note: string };
export type ProgressTileWord = { repeat?: TileRepeat | undefined; fact?: TileFact | undefined; reading: string | null; label: string; glyph?: string | undefined; ink?: string | undefined; hidden?: boolean | undefined; onError?: ((message: string | null) => void) | undefined };
