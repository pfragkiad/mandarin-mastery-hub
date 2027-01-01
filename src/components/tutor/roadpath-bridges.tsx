import { useEffect, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, AudioLines, BookOpen } from 'lucide-react';
import { useWorkspace } from './workspace';
import { usePinyinPlayer, sound } from './pinyin-shared';
import { CharacterSmallCard } from './character-small-card';
import { Button } from '@/components/ui/button';
import { AudioPlaybackIcon } from './audio-playback-icon';
import { WordSmallCard } from './word-small-card';
import { libraryEntries } from '@/lib/character-library';
import { hasRecording, loadPinyinData, toneMark, TONE_NAMES, type PinyinData } from '@/lib/pinyin-guide';
import { exactReadingLead } from '@/lib/vocabulary-meaning';
import { ROAD_SOUND_BASE, roadCompounds, roadHomophones, roadSharedPart } from '@/lib/roadpath';
import { ROAD_SOUND_PARTS, ROAD_SOUND_TONES, ROAD_WORD_SEEDS, type RoadSoundPart, type RoadSoundTone, type RoadWordSeed } from '@/lib/roadpath-search';

const HOMOPHONES_SHOWN = 10;
const SHARED_PART_SHOWN = 8;
const COMPOUNDS_SHOWN = 6;

/**
 * The Sound bridge: how one spoken syllable resolves into many written characters.
 *
 * Inputs: the chosen tone of "shi" and the chosen shared part, with their change handlers (the
 * route keeps both in the URL). State: the lazily loaded Sound chart data, used only to play
 * the syllable's own recording.
 *
 * Two rows, both read from the catalogue once it is loaded:
 *  1. Homophones — the most used characters recorded with exactly this syllable and tone, each
 *     with the meaning of that reading; the syllable links to its Sound chart card.
 *  2. Shared part — the most used characters whose recorded structure contains the chosen part,
 *     each under its own reading so the learner can compare them. Containment is graphical, so
 *     the row never calls the part a sound part; that claim belongs to each character's
 *     Etymology tab.
 */
export function SoundBridge({ tone, part, onTone, onPart }: { tone: RoadSoundTone; part: RoadSoundPart; onTone: (tone: RoadSoundTone) => void; onPart: (part: RoadSoundPart) => void }) {
  const { preferences, catalogVersion } = useWorkspace();
  const includeTraditional = preferences.includeTraditional;
  const [data, setData] = useState<PinyinData | null>(null);
  // A separate download; without it the speaker simply stays hidden.
  useEffect(() => {
    let live = true;
    loadPinyinData().then(loaded => { if (live) setData(loaded); }, () => { /* no recordings: no speaker */ });
    return () => { live = false; };
  }, []);
  const player = usePinyinPlayer(data, preferences.slow);
  const reading = toneMark(ROAD_SOUND_BASE, tone).normalize('NFC');
  const current = sound(ROAD_SOUND_BASE, tone);
  // catalogVersion re-runs the lookup when the catalogue lands.
  const homophones = useMemo(() => catalogVersion ? roadHomophones(ROAD_SOUND_BASE, tone, includeTraditional, HOMOPHONES_SHOWN) : [], [tone, includeTraditional, catalogVersion]);
  // catalogVersion re-runs the lookup when the catalogue lands.
  const shared = useMemo(() => catalogVersion ? roadSharedPart(part, includeTraditional, SHARED_PART_SHOWN) : null, [part, includeTraditional, catalogVersion]);
  const pending = <p className="library-note">{catalogVersion ? 'Nothing recorded here.' : 'Loading characters…'}</p>;

  return <article className="lesson-card min-w-0 h-full" aria-labelledby="roadpath-sound-title">
    <header className="flex items-center gap-3">
      <span className="overview-game-group-icon" aria-hidden="true"><AudioLines/></span>
      <div><h2 className="lesson-card-title" id="roadpath-sound-title">The Sound bridge</h2><p>One spoken syllable, many written characters.</p></div>
    </header>

    <section className="grid min-w-0 gap-3 border-t pt-4" aria-label={`Characters that sound like ${reading}`}>
      <div className="flex flex-wrap items-center gap-3">
        <h3>Sounds like</h3>
        <div className="lesson-view-switch writer-speed-options" role="group" aria-label="Tone of shi">{ROAD_SOUND_TONES.map(option => <Button variant="ghost" size="sm" key={option} type="button" className={option === tone ? 'active' : ''} aria-pressed={option === tone} title={TONE_NAMES[option]} onClick={() => { if (option !== tone) { player.stop(); onTone(option); } }}><span lang="zh-Latn-pinyin">{toneMark(ROAD_SOUND_BASE, option)}</span></Button>)}</div>
        {data && hasRecording(data, ROAD_SOUND_BASE, tone) && <Button variant="ghost" size="icon" type="button" aria-label={`Play ${reading}`} title={`Play ${reading} · Recording`} onClick={() => void player.play(current)}><AudioPlaybackIcon/></Button>}
      </div>
      {homophones.length
        ? <ul className="lesson-grid" aria-live="polite">{homophones.map(entry => { const lead = exactReadingLead(entry.hanzi, reading, entry.meaning).lead; return <li key={entry.id}><CharacterSmallCard entry={{ ...entry, pinyin: reading, meaning: lead }} kind="Characters" rankSource="written"/></li>; })}</ul>
        : pending}
      {player.error && <p className="library-note" role="status">{player.error}</p>}
      <Button asChild variant="link" className="h-auto justify-start whitespace-normal px-0"><Link to="/pinyin" search={{ s: ROAD_SOUND_BASE, t: tone, examples: 'character' }}>Every character read <span lang="zh-Latn-pinyin">{reading}</span> in the Sound chart<ArrowRight aria-hidden="true"/></Link></Button>
    </section>

    <section className="grid min-w-0 gap-3 border-t pt-4" aria-label={`Characters built with ${part}`}>
      <div className="flex flex-wrap items-center gap-3">
        <h3>Same part, compare the sound</h3>
        <div className="lesson-view-switch writer-speed-options" role="group" aria-label="Shared part">{ROAD_SOUND_PARTS.map(option => <Button variant="ghost" size="sm" key={option} type="button" className={option === part ? 'active' : ''} aria-pressed={option === part} onClick={() => { if (option !== part) onPart(option); }}><span lang="zh-CN">{option}</span></Button>)}</div>
      </div>
      {shared && shared.members.length
        ? <ul className="lesson-grid" aria-live="polite">
            <li><CharacterSmallCard entry={shared.head} kind="Characters" rankSource="written" headerNote="the part"/></li>
            {shared.members.map(entry => <li key={entry.id}><CharacterSmallCard entry={entry} kind="Characters" rankSource="written"/></li>)}
          </ul>
        : pending}
      <p className="library-note">Listed because their recorded structure contains <span lang="zh-CN">{part}</span>; each reading is the character’s own. Whether <span lang="zh-CN">{part}</span> is the historical sound part is stated on a character’s Etymology tab.</p>
    </section>
  </article>;
}

/**
 * The Word bridge: one known character multiplying into recorded words.
 *
 * Inputs: the chosen seed character and its change handler (URL-backed by the route). No state
 * of its own; it asks the workspace for the compact vocabulary index on mount, because Start's
 * small seed list holds too few words to show compounds.
 *
 * The seed is the exact Characters record (reading, Written rank); the words are recorded
 * Words entries whose headword contains it, earliest HSK level first. Each keeps its own
 * recorded reading and meaning: nothing is composed from the character's data.
 */
export function WordBridge({ seed, onSeed }: { seed: RoadWordSeed; onSeed: (seed: RoadWordSeed) => void }) {
  const { preferences, catalogVersion, items, vocabularyReady, vocabularySearchWords, ensureVocabularySearch } = useWorkspace();
  const includeTraditional = preferences.includeTraditional;
  const source = vocabularyReady ? items : vocabularySearchWords;
  useEffect(() => { if (!source) ensureVocabularySearch(); }, [source, ensureVocabularySearch]);
  const words = useMemo(() => source ? roadCompounds(seed, source, includeTraditional, COMPOUNDS_SHOWN) : [], [seed, source, includeTraditional]);
  // catalogVersion: the record and its rank arrive with the catalogue.
  const entry = useMemo(() => catalogVersion ? libraryEntries('Characters').find(candidate => candidate.hanzi === seed) : undefined, [seed, catalogVersion]);

  return <article className="lesson-card min-w-0 h-full" aria-labelledby="roadpath-word-title">
    <header className="flex items-center gap-3">
      <span className="overview-game-group-icon" aria-hidden="true"><BookOpen/></span>
      <div><h2 className="lesson-card-title" id="roadpath-word-title">The Word bridge</h2><p>Known characters assemble into multi-character words.</p></div>
    </header>

    <section className="grid min-w-0 gap-3 border-t pt-4" aria-label={`Words built with ${seed}`}>
      <div className="flex flex-wrap items-center gap-3">
        <h3>Build words from</h3>
        <div className="lesson-view-switch writer-speed-options" role="group" aria-label="Character to build words from">{ROAD_WORD_SEEDS.map(option => <Button variant="ghost" size="sm" key={option} type="button" className={option === seed ? 'active' : ''} aria-pressed={option === seed} onClick={() => { if (option !== seed) onSeed(option); }}><span lang="zh-CN">{option}</span></Button>)}</div>
      </div>
      <div className="grid min-w-0 gap-3">
        {entry && <CharacterSmallCard entry={entry} kind="Characters" rankSource="written"/>}
        {words.length
          ? <ul className="grid min-w-0 gap-3" aria-live="polite">{words.map(word => <li key={word.id}><WordSmallCard word={word}/></li>)}</ul>
          : <p className="library-note">{source ? 'No recorded words contain this character.' : 'Loading words…'}</p>}
      </div>
      <Button asChild variant="link" className="h-auto justify-start whitespace-normal px-0"><Link to="/vocabulary" search={{ q: seed }}>Every word with <span lang="zh-CN">{seed}</span> in Vocabulary<ArrowRight aria-hidden="true"/></Link></Button>
    </section>
  </article>;
}
