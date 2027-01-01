import { useEffect, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, AudioLines, BookOpen, Volume2 } from 'lucide-react';
import { useWorkspace } from './workspace';
import { usePinyinPlayer, sound } from './pinyin-shared';
import { GlyphChip } from './roadpath-chip';
import { libraryEntries } from '@/lib/character-library';
import { primaryReadings } from '@/lib/catalog-store';
import { vocabularyKind } from '@/lib/mandarin';
import { overviewWordDestination } from '@/lib/overview';
import { hasRecording, loadPinyinData, toneMark, TONE_NAMES, type PinyinData } from '@/lib/pinyin-guide';
import { libraryDestinations } from '@/lib/syllable-characters';
import { openDetailsHint } from '@/lib/tile-hints';
import { usageRank } from '@/lib/usage-frequency';
import { exactReadingLead, wordLead } from '@/lib/vocabulary-meaning';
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
  // catalogVersion: libraryEntries is a new list once the catalogue lands.
  const destinations = useMemo(() => libraryDestinations(catalogVersion ? libraryEntries('Characters') : [], 'Characters' as const, includeTraditional), [includeTraditional, catalogVersion]);
  // catalogVersion re-runs the lookup when the catalogue lands.
  const homophones = useMemo(() => catalogVersion ? roadHomophones(ROAD_SOUND_BASE, tone, includeTraditional, HOMOPHONES_SHOWN) : [], [tone, includeTraditional, catalogVersion]);
  // catalogVersion re-runs the lookup when the catalogue lands.
  const shared = useMemo(() => catalogVersion ? roadSharedPart(part, includeTraditional, SHARED_PART_SHOWN) : null, [part, includeTraditional, catalogVersion]);
  const search = (id: string) => destinations.get(id) ?? { tab: 'Characters' as const, id };
  const pending = <p className="library-note">{catalogVersion ? 'Nothing recorded here.' : 'Loading characters…'}</p>;

  return <article className="roadpath-bridge" aria-labelledby="roadpath-sound-title">
    <header className="roadpath-bridge-head">
      <span className="roadpath-bridge-icon" aria-hidden="true"><AudioLines/></span>
      <div><h2 id="roadpath-sound-title">The Sound bridge</h2><p>One spoken syllable, many written characters.</p></div>
    </header>

    <section className="roadpath-spot" aria-label={`Characters that sound like ${reading}`}>
      <div className="roadpath-spot-head">
        <h3>Sounds like</h3>
        <div className="roadpath-toggle" role="group" aria-label="Tone of shi">{ROAD_SOUND_TONES.map(option => <button key={option} type="button" className={`roadpath-toggle-option${option === tone ? ' is-on' : ''}`} aria-pressed={option === tone} title={TONE_NAMES[option]} onClick={() => { if (option !== tone) { player.stop(); onTone(option); } }}><span lang="zh-Latn-pinyin">{toneMark(ROAD_SOUND_BASE, option)}</span></button>)}</div>
        {data && hasRecording(data, ROAD_SOUND_BASE, tone) && <button type="button" className={`roadpath-speaker${player.playing === current.id ? ' is-playing' : ''}`} aria-label={`Play ${reading}`} title={`Play ${reading} · Recording`} onClick={() => void player.play(current)}><Volume2 aria-hidden="true"/></button>}
      </div>
      {homophones.length
        ? <ul className="roadpath-chips roadpath-chips-meaning" aria-live="polite">{homophones.map(entry => { const lead = exactReadingLead(entry.hanzi, reading, entry.meaning).lead; return <li key={entry.id}><GlyphChip entry={entry} kind="Characters" search={search(entry.id)} reading={reading} caption={lead} captionTitle={lead}/></li>; })}</ul>
        : pending}
      {player.error && <p className="library-note" role="status">{player.error}</p>}
      <Link to="/pinyin" search={{ s: ROAD_SOUND_BASE, t: tone, examples: 'character' }} className="roadpath-tier-link">Every character read <span lang="zh-Latn-pinyin">{reading}</span> in the Sound chart<ArrowRight aria-hidden="true"/></Link>
    </section>

    <section className="roadpath-spot" aria-label={`Characters built with ${part}`}>
      <div className="roadpath-spot-head">
        <h3>Same part, compare the sound</h3>
        <div className="roadpath-toggle" role="group" aria-label="Shared part">{ROAD_SOUND_PARTS.map(option => <button key={option} type="button" className={`roadpath-toggle-option${option === part ? ' is-on' : ''}`} aria-pressed={option === part} onClick={() => { if (option !== part) onPart(option); }}><span lang="zh-CN">{option}</span></button>)}</div>
      </div>
      {shared && shared.members.length
        ? <ul className="roadpath-chips roadpath-family" aria-live="polite">
            <li className="roadpath-family-head"><GlyphChip entry={shared.head} kind="Characters" search={search(shared.head.id)} caption="the part"/></li>
            {shared.members.map(entry => <li key={entry.id}><GlyphChip entry={entry} kind="Characters" search={search(entry.id)}/></li>)}
          </ul>
        : pending}
      <p className="roadpath-spot-note">Listed because their recorded structure contains <span lang="zh-CN">{part}</span>; each reading is the character’s own. Whether <span lang="zh-CN">{part}</span> is the historical sound part is stated on a character’s Etymology tab.</p>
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
  // catalogVersion: libraryEntries is a new list once the catalogue lands.
  const destinations = useMemo(() => libraryDestinations(catalogVersion ? libraryEntries('Characters') : [], 'Characters' as const, includeTraditional), [includeTraditional, catalogVersion]);
  const rank = entry ? usageRank(entry, 'Characters', includeTraditional) : null;

  return <article className="roadpath-bridge" aria-labelledby="roadpath-word-title">
    <header className="roadpath-bridge-head">
      <span className="roadpath-bridge-icon" aria-hidden="true"><BookOpen/></span>
      <div><h2 id="roadpath-word-title">The Word bridge</h2><p>Known characters assemble into multi-character words.</p></div>
    </header>

    <section className="roadpath-spot" aria-label={`Words built with ${seed}`}>
      <div className="roadpath-spot-head">
        <h3>Build words from</h3>
        <div className="roadpath-toggle" role="group" aria-label="Character to build words from">{ROAD_WORD_SEEDS.map(option => <button key={option} type="button" className={`roadpath-toggle-option${option === seed ? ' is-on' : ''}`} aria-pressed={option === seed} onClick={() => { if (option !== seed) onSeed(option); }}><span lang="zh-CN">{option}</span></button>)}</div>
      </div>
      <div className="roadpath-compound">
        <Link to="/characters" search={entry ? destinations.get(entry.id) ?? { tab: 'Characters', id: entry.id } : { q: seed }} className="roadpath-seed" title={openDetailsHint(seed, 'Characters')}>
          <span className="pinyin">{preferences.pinyin && entry ? primaryReadings(entry.hanzi, entry.pinyin).pinyin : ''}</span>
          <strong lang="zh-CN">{seed}</strong>
          <span className="roadpath-seed-rank">{rank === null ? ' ' : `Rank #${rank.toLocaleString('en-US')}`}</span>
        </Link>
        {words.length
          ? <ul className="roadpath-words" aria-live="polite">{words.map(word => {
              const level = word.entry?.hskLevel;
              return <li key={word.id}><Link to="/vocabulary" search={overviewWordDestination(word)} className="roadpath-word" title={openDetailsHint(word.hanzi, vocabularyKind(word))}>
                <strong lang="zh-CN">{Array.from(word.hanzi).map((glyph, index) => glyph === seed ? <mark key={index}>{glyph}</mark> : glyph)}</strong>
                <span className="roadpath-word-facts">
                  {preferences.pinyin && <span className="pinyin">{word.pinyin}</span>}
                  <span className="roadpath-word-meaning">{wordLead(word).lead}</span>
                </span>
                {level != null && <span className="roadpath-word-level">HSK {level}</span>}
              </Link></li>;
            })}</ul>
          : <p className="library-note">{source ? 'No recorded words contain this character.' : 'Loading words…'}</p>}
      </div>
      <Link to="/vocabulary" search={{ q: seed }} className="roadpath-tier-link">Every word with <span lang="zh-CN">{seed}</span> in Vocabulary<ArrowRight aria-hidden="true"/></Link>
    </section>
  </article>;
}
