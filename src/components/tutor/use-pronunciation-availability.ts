import { useEffect, useState } from 'react';
import { pronunciationAvailable, subscribeTtsChanges, ttsAvailable } from '@/lib/audio';

export function usePronunciationAvailability(hasRecording: boolean, reading?: string | null) {
  const [voice, setVoice] = useState({ available: false });
  useEffect(() => {
    const refresh = () => setVoice({ available: ttsAvailable() });
    refresh();
    const unsubscribe = subscribeTtsChanges(refresh);
    window.speechSynthesis?.addEventListener('voiceschanged', refresh);
    return () => { unsubscribe(); window.speechSynthesis?.removeEventListener('voiceschanged', refresh); };
  }, []);
  return pronunciationAvailable(hasRecording, reading, voice.available);
}