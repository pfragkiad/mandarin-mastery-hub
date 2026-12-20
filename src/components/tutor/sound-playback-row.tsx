import type { ReactNode } from 'react';
import { PronunciationSpeedControl } from './pronunciation-speed-control';

/** Shared sound-detail playback row. The caller owns recording playback; the optional speed
 * picker edits the shared preference. Syllables, Tone pairs and Tone changes omit it without changing audio. */
export function SoundPlaybackRow({ children, slow, onSlow, showSpeed = true }: { children: ReactNode; slow: import('@/lib/audio').PronunciationSpeed; onSlow: (slow: import('@/lib/audio').PronunciationSpeed) => void; showSpeed?: boolean }) {
  return <div className="pinyin-player-actions">
    {children}
    {showSpeed && <PronunciationSpeedControl value={slow} onChange={onSlow}/>}
  </div>;
}