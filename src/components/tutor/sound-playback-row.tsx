import type { ReactNode } from 'react';
import { PronunciationSpeedControl } from './pronunciation-speed-control';

/** Shared sound-detail playback row. The caller owns recording playback; The speed picker
 * updates the workspace preference supplied by the page, never a separate speed. */
export function SoundPlaybackRow({ children, slow, onSlow }: { children: ReactNode; slow: import('@/lib/audio').PronunciationSpeed; onSlow: (slow: import('@/lib/audio').PronunciationSpeed) => void }) {
  return <div className="pinyin-player-actions">
    {children}
    <PronunciationSpeedControl value={slow} onChange={onSlow}/>
  </div>;
}