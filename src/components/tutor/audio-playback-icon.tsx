import { useSyncExternalStore } from 'react';
import { LoaderCircle, Volume2 } from 'lucide-react';
import { audioPreparation, subscribeAudioPreparation } from '@/lib/audio';

/** Same-size speaker/spinner on every pronunciation surface. Exact text/reading
 * bindings keep unrelated speakers idle; tile labels retain their existing identity. */
export function AudioPlaybackIcon({ text, reading, label, size }: { text?: string | null | undefined; reading?: string | null | undefined; label?: string | undefined; size?: number }) {
  const pending = useSyncExternalStore(subscribeAudioPreparation, audioPreparation, () => null);
  const waiting = Boolean(pending && (text ? pending.text === text && (!reading || !pending.reading || pending.reading === reading) : label === `Listen to ${pending.text}` || label === `Listen to ${pending.text} ${pending.reading ?? ''}`));
  const dimensions = size === undefined ? {} : { size };
  return waiting ? <LoaderCircle {...dimensions} className="audio-preparation-spinner" role="status" aria-label="Preparing audio"/> : <Volume2 {...dimensions}/>;
}