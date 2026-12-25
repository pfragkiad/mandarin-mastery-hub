import { AudioPlaybackIcon } from './audio-playback-icon';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { audioMessage, playPronunciation, recordingCandidates, type AudioRequest } from '@/lib/audio';
import { useWorkspace } from './workspace';
import { usePronunciationAvailability } from './use-pronunciation-availability';

/** Speaker for one example: its exact recording when attached, otherwise browser speech. */
export function ExamplePronunciation({ request, label, onError }: { request: AudioRequest; label: string; onError?: (message: string | null) => void }) {
  const { preferences } = useWorkspace();
  const [error, setError] = useState<string | null>(null);
  const hasRecording = recordingCandidates(request).length > 0;
  const available = usePronunciationAvailability(hasRecording, request.reading, request.text);
  return <>
    {/* Speakers are also used inside import forms: playback must never submit them. */}
    <Button type="button" variant="ghost" size="icon" className={`example-listen${hasRecording ? '' : ' audio-tts-only'}`} disabled={!available} aria-label={`Listen to ${label}`} title={available ? hasRecording ? 'Listen · Recording' : 'Mandarin speech · no recording' : 'No audio available on this device'} onClick={async () => (onError ?? setError)(audioMessage(await playPronunciation(request, preferences.slow)))}><AudioPlaybackIcon text={request.text} reading={request.reading}/></Button>
    {error && <span role="status" className="example-audio-error">{error}</span>}
  </>;
}