import { useEffect, useState } from 'react';
import { pronunciationAvailable, subscribeTtsChanges, ttsAvailable } from '@/lib/audio';

export function usePronunciationAvailability(hasRecording: boolean, reading?: string | null, text?: string) {
  const [voice, setVoice] = useState({ available: false });
  useEffect(() => {
    const refresh = () => setVoice({ available: ttsAvailable(text) });
    refresh();
    const unsubscribe = subscribeTtsChanges(refresh);
    window.speechSynthesis?.addEventListener('voiceschanged', refresh);
    return () => { unsubscribe(); window.speechSynthesis?.removeEventListener('voiceschanged', refresh); };
  }, [text]);
  return pronunciationAvailable(hasRecording, reading, voice.available);
}