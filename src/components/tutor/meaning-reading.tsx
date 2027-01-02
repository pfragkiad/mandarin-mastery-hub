import { useState } from 'react';
import { characterAudioRequest } from '@/lib/catalog-store';
import { audioMessage, playPronunciation, recordingCandidates } from '@/lib/audio';
import { useWorkspace } from './workspace';
import { usePronunciationAvailability } from './use-pronunciation-availability';
import { TileSpeaker } from './tile-speaker';
import { AudioControlGroup } from './audio-control-group';
import { pinyinNumbered } from '@/lib/pinyin-tones';

/** Inline source reading, independent of card navigation. TileSpeaker works inside
 * card buttons too; exact-reading recordings and normal speech availability apply. */
/** `bare` omits source parentheses in label chips and structured example cards.
 * `stacked` uses the shared pinyin row and standard bordered audio group. */
export function MeaningReading({ reading, glyph, bare = false, stacked = false }: { reading: string; glyph: string; bare?: boolean; stacked?: boolean }) {
  const { preferences, items } = useWorkspace();
  const [error, setError] = useState<string | null>(null);
  const word = items.find(item => item.hanzi === glyph && pinyinNumbered(item.pinyin) === pinyinNumbered(reading) && item.audio);
  const request = { ...characterAudioRequest(glyph || reading, reading), audio: word?.audio ?? null };
  const hasRecording = recordingCandidates(request).length > 0;
  const available = usePronunciationAvailability(hasRecording, reading, request.text);
  const speaker = <TileSpeaker
    available={available} hasRecording={hasRecording} label={`Listen to ${glyph ? `${glyph} ${reading}` : reading}`}
    unavailableLabel={`No audio available for ${reading}`} title={hasRecording ? 'Listen · Recording' : 'Mandarin speech · no recording'}
    onActivate={() => { void playPronunciation(request, preferences.slow).then(result => setError(audioMessage(result))); }}/>;
  // Structured cards reuse the standard bordered audio group; its single-speaker
  // variant remains the shared 32px circle rather than a locally styled control.
  const control = stacked ? <AudioControlGroup>{speaker}</AudioControlGroup> : speaker;
  // Keep the exact reading and its independent speaker inside one parenthesis pair.
  // Inline references reserve a gap from the preceding Hanzi even when the source has none.
  return <span className={`meaning-reading pinyin${stacked ? ' example-pinyin-row' : ' meaning-reading-inline'}${!bare && !stacked ? ' meaning-reading-parenthesized' : ''}`}>
    <span>{!bare && '('}{reading}</span><span className="meaning-reading-control">{control}{!bare && ')'}</span>
    {error && <span role="status" className="example-audio-error">{error}</span>}
  </span>;
}
