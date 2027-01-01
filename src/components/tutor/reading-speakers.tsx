import type { Word } from '@/lib/mandarin';
import { recordedWordForms } from '@/lib/word-forms';
import { vocabularyReadingKey } from '@/lib/vocabulary-groups';
import { audioCandidates, audioMessage, playPronunciation } from '@/lib/audio';
import { characterAudioRequest } from '@/lib/catalog-store';
import { TonePairLink } from './tone-pair-link';
import type { MatchedMeaning } from '@/lib/reviewed-translation-senses';
import { AudioPlaybackIcon } from './audio-playback-icon';
import { AudioControlGroup } from './audio-control-group';
import { Fragment, useState } from 'react';
import { Button } from '@/components/ui/button';
import { characterRecording, hasRecordedReadingUsage, playCharacter, primaryReading, primaryReadings, readingPopupData } from '@/lib/catalog-store';
import { useWorkspace } from './workspace';
import { usePronunciationAvailability } from './use-pronunciation-availability';
import { TileSpeaker } from './tile-speaker';
import { SoundChartLink } from './sound-chart-link';
import { ReadingsPopup } from './readings-popup';
import { exactReadingLead, glyphLead, glyphMeaningsPopup } from '@/lib/vocabulary-meaning';
import type { ReactNode } from 'react';

// One speaker per recorded reading of a glyph ("liào / liǎo" → liào 🔊 / liǎo 🔊).
// Purpose: a glyph whose catalogue reading joins several readings with " / " never plays
// the joined string (it matches no recording and would fall back to TTS); each reading gets
// its own control that requests that exact reading's recording through the common audio
// pipeline (exact character-reading recording → validated Mandarin TTS).
// Inputs: `spoken` (glyph text to pronounce), `reading` (the recorded reading string),
// `variant` picks the surrounding control style so each surface keeps its own look.
// Callers use hasReadingOptions: multiple pinyin readings or a single pinyin with additional
// Cantonese/classifier entries; ordinary single readings keep their own markup.

/** Readings recorded in one catalogue field, split only on the " / " separator. */
export const splitReadings = (reading: string | null | undefined) => (reading ?? '').split('/').map(part => part.trim()).filter(Boolean);
export const isMultiReading = (reading: string | null | undefined) => splitReadings(reading).length > 1;
/** Use the shared multi-reading control whenever a record has either several pinyin readings
 * or additional same-pinyin Cantonese/classifier entries, so its count pill is never hidden. */
export const hasReadingOptions = (glyph: string, reading: string | null | undefined) => isMultiReading(reading) || Boolean(reading && hasRecordedReadingUsage(glyph) && primaryReadings(glyph, reading).added);

/** Whether a glyph row has further readings behind its pill. */
export const hasMoreBadge = (glyph: string, reading: string) => primaryReadings(glyph, reading).added > 0;

export type ReadingSpeakerVariant = 'header' | 'tile' | 'inline' | 'example' | 'practice';

const buttonClass: Record<Exclude<ReadingSpeakerVariant, 'tile'>, string> = {
  header: '',
  practice: 'practice-listen',
  inline: 'decomposition-listen',
  example: 'example-listen',
};

/** Speaker for one exact reading. Errors go to `onError` when given, else show inline. */
export function GlyphReadingSpeaker({ spoken, reading, variant, onError, word }: { spoken: string; reading: string; variant: ReadingSpeakerVariant; /** Exact vocabulary attachment; never borrow a primary word recording for an alternate reading. */ word?: Word; onError?: ((message: string | null) => void) | undefined }) {
  const { preferences } = useWorkspace();
  const [error, setError] = useState<string | null>(null);
  const request = word ? { ...characterAudioRequest(spoken, reading), audio: word.audio ?? null } : undefined;
  const recording = request ? audioCandidates(request).some(candidate => candidate.kind === 'recording') : characterRecording(spoken, reading);
  const available = usePronunciationAvailability(Boolean(recording), reading, spoken);
  const report = onError ?? setError;
  const play = async () => report(request ? audioMessage(await playPronunciation(request, preferences.slow)) : await playCharacter(spoken, preferences.slow, reading));
  const label = `Listen to ${spoken} ${reading}`;
  const title = available ? recording ? `Listen to ${reading} · Recording` : `${reading} · Mandarin speech · no recording` : undefined;
  const control = variant === 'tile'
    ? <TileSpeaker available={available} hasRecording={Boolean(recording)} label={label} unavailableLabel={`No audio available for ${spoken} ${reading}`} {...(title ? { title } : {})} onActivate={() => { void play(); }}/>
    : <Button type="button" variant="ghost" size="icon" className={`${buttonClass[variant]}${recording ? '' : ' audio-tts-only'}`} disabled={!available} aria-label={available ? label : `No audio available for ${spoken} ${reading}`} title={title} onClick={() => void play()}><AudioPlaybackIcon text={spoken} reading={reading} {...(variant === 'inline' ? { size: 13 } : {})}/></Button>;
  return <>{control}{!onError && error && <span role="status" className="example-audio-error">{error}</span>}</>;
}

/** Shared count opens exact per-reading translations instead of extending the record card. */
export function MoreReadingsBadge({ count, spoken, reading, currentReading, currentMeaning, chartFrom, onError, word, tile = false }: { tile?: boolean; /** Reviewed words use their source-scoped readings instead of a glyph lookup. */ word?: Word; count: number; spoken: string; reading: string; currentReading?: string | undefined; currentMeaning?: MatchedMeaning | undefined; chartFrom?: string | undefined; onError?: ((message: string | null) => void) | undefined }) {
  const { preferences } = useWorkspace();
  // Hints opened outside Glyphs also need the shared two-control capsule. Each link
  // still validates its own exact syllable and respects the common sound-link preference.
  const soundFrom = preferences.soundChartLinks !== false ? chartFrom ?? spoken : undefined;
  const speaker = (each: string) => <AudioControlGroup><GlyphReadingSpeaker spoken={spoken} reading={each} variant="tile" onError={onError}/>{soundFrom && <SoundChartLink reading={each} from={soundFrom} variant="tile"/>}</AudioControlGroup>;
  // Reviewed vocabulary uses the same count, popup and speaker as glyphs. Group only
  // explicitly attached source rows by exact reading (spacing ignored, tones preserved).
  if (word) {
    const primaryKey = vocabularyReadingKey(word.pinyin);
    const readings = new Map<string, { source: Word; meanings: string[]; forms: string[] }>();
    for (const source of word.groupedSources ?? []) {
      const key = vocabularyReadingKey(source.pinyin);
      if (!key || key === primaryKey) continue;
      const existing = readings.get(key);
      if (existing) {
        if (!existing.meanings.includes(source.meaning)) existing.meanings.push(source.meaning);
        for (const form of recordedWordForms(source)) if (!existing.forms.includes(form)) existing.forms.push(form);
      } else readings.set(key, { source, meanings: [source.meaning], forms: recordedWordForms(source) });
    }
    if (!readings.size) return null;
    return <ReadingsPopup tile={tile} count={readings.size} glyph={word.hanzi} primary={word.pinyin} recordReviews={{}}
      items={[{ reading: word.pinyin, meaning: word.meaning }, ...[...readings.values()].map(({ source, meanings }) => ({ reading: source.pinyin, meaning: meanings.join('; ') }))]}
      speaker={each => {
        const entry = readings.get(vocabularyReadingKey(each));
        const source = entry?.source ?? word;
        return <>{entry && <span lang="zh">{entry.forms.join(' / ')}</span>}<AudioControlGroup>
          <GlyphReadingSpeaker spoken={source.hanzi} reading={each} word={source} variant="tile" onError={onError}/>
          {preferences.soundChartLinks !== false && <TonePairLink word={source} variant="tile"/>}
        </AudioControlGroup></>;
      }}/>;
  }
  if (count < 1) return null;
  const data = readingPopupData(spoken, reading);
  // An ambiguous/contextual component reading must never borrow lexical translations.
  if (!data) return <span className="more-readings-badge">+{count} {count === 1 ? 'reading' : 'readings'}</span>;
  // The form marks which row is the reading the card leads with (catalog-store primaryReading).
  const primary = primaryReading(spoken);
  return <ReadingsPopup currentMeaning={currentMeaning} currentReading={currentReading} count={count} glyph={spoken} items={data.items} sourceItems={data.sourceItems} {...(data.overview ? { overview: data.overview } : {})} {...(primary ? { primary } : {})} speaker={speaker}/>;
}

/** "reading 🔊 / reading 🔊": every primary reading beside its own speaker. `prefix` (e.g. "Name · ")
 *  precedes the first reading; `textClassName` styles the reading text like the surface's pinyin.
 *  `chartFrom` (Glyphs cards and details only) adds each reading's own Sound chart link, whose
 *  Back returns to that glyph; tile and header variants only.
 *  Readings added later by review are left out and counted in a "+N readings" badge
 *  (primaryReadings), so every surface shows the same short line. */
export function MultiReadingSpeakers({ spoken, reading, variant, textClassName = 'pinyin', prefix, onError, chartFrom, showMoreReadings = true, currentMeaning }: { spoken: string; reading: string; variant: ReadingSpeakerVariant; textClassName?: string; prefix?: string | undefined; onError?: ((message: string | null) => void) | undefined; chartFrom?: string | undefined; showMoreReadings?: boolean; currentMeaning?: MatchedMeaning | undefined }) {
  const primary = primaryReadings(spoken, reading);
  const parts = splitReadings(primary.pinyin);
  return <span className="multi-reading" role="group" aria-label={`Readings of ${spoken}`}>
    {parts.map((part, index) => <Fragment key={`${part}-${index}`}>
      {index > 0 && <span className={`multi-reading-separator ${textClassName}`} aria-hidden="true">/</span>}
      <span className="multi-reading-part">
        <span className={textClassName}>{index === 0 && prefix ? prefix : ''}{part}</span>
        {variant === 'header' || variant === 'tile'
          ? <AudioControlGroup><GlyphReadingSpeaker spoken={spoken} reading={part} variant={variant} onError={onError}/>{chartFrom && <SoundChartLink reading={part} from={chartFrom} variant={variant}/>}</AudioControlGroup>
          : <GlyphReadingSpeaker spoken={spoken} reading={part} variant={variant} onError={onError}/>}
      </span>
    </Fragment>)}
    {showMoreReadings && <MoreReadingsBadge currentMeaning={currentMeaning} count={primary.added} spoken={spoken} reading={reading} chartFrom={chartFrom} onError={onError}/>}
  </span>;
}

/** "+N meanings" after a glyph card's translation (grid, small, hint cards and breakdown
 * rows), which shows only the first sense of the record's own meaning (glyphLead). Inputs: the
 * exact glyph with its record's reading and meaning (recorded row or library entry) and `kind`,
 * the record's section (Characters by default; Radicals and Components read their own text). The form lists that
 * reading's own senses. Records that
 * keep every reading (发, 干) never get it. */
export function CharacterMeaningsBadge({ glyph, reading, meaning, kind = 'Characters', specificReading, currentMeaning, chartFrom, onError }: { glyph: string; reading: string; meaning: string; kind?: string | undefined; /** Exact sound being browsed; its senses replace the overall primary reading's. */ specificReading?: string | undefined; currentMeaning?: MatchedMeaning | undefined; chartFrom?: string | undefined; onError?: ((message: string | null) => void) | undefined }) {
  const { preferences } = useWorkspace();
  const soundFrom = preferences.soundChartLinks !== false ? chartFrom ?? glyph : undefined;
  const primary = specificReading ?? primaryReadings(glyph, reading).pinyin;
  if (isMultiReading(primary)) return null;
  const speaker = (each: string) => <AudioControlGroup><GlyphReadingSpeaker spoken={glyph} reading={each} variant="tile" onError={onError}/>{soundFrom && <SoundChartLink reading={each} from={soundFrom} variant="tile"/>}</AudioControlGroup>;
  const lead = specificReading ? exactReadingLead(glyph, specificReading, meaning) : glyphLead(kind, glyph, reading, meaning);
  return lead.more > 0 ? <ReadingsPopup currentMeaning={currentMeaning} meanings count={lead.more} glyph={glyph} {...glyphMeaningsPopup(kind, glyph, reading, meaning, specificReading)} speaker={speaker}/> : null;
}

/** "+N meanings" for one vocabulary word entry whose card leads with its first sense only.
 * Inputs: that exact entry's headword, reading and recorded meaning — never another entry of
 * the same written word — and `speaker`, the entry's own audio control for the form's row.
 * The form is the shared readings popup in meanings mode (numbered senses, already open). */
export function WordMeaningsBadge({ hanzi, pinyin, meaning, more, speaker, tile = false }: { tile?: boolean; hanzi: string; pinyin: string; meaning: string; /** Further senses, from wordLead / wordEntryLead. */ more: number; speaker: ReactNode }) {
  if (!more) return null;
  // Reuse the caller's shared speaker unchanged: it already owns its circular
  // border (or its speaker/navigation capsule). Another group distorts that border.
  return <ReadingsPopup tile={tile} meanings count={more} glyph={hanzi} items={[{ reading: pinyin, meaning }]} speaker={() => speaker}/>;
}
