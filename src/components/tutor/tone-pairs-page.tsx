import { useExampleFrequency } from './example-frequency';
import { wordRank } from '@/lib/word-frequency';
// Pinyin sounds: the Tone pairs (/pinyin/tone-pairs) and Tone changes (/pinyin/tone-changes)
// pages, ported from the owner's prototype handoff (reports/pinyin-tone-pairs-frontend-handoff.md).
//
// Purpose: hear two-syllable words as whole-word recordings, grouped by dictionary tone pair
// (a 4 × 5 matrix, neutral second tone last) or by tone change (3 + 3, 一, 不, neutral tone).
// Every recorded speaker is shown; only a verified admin sees the "Yue Tan only" audit switch,
// which is session-local and never part of the URL, so a shared link cannot narrow a learner's list.
// Inputs: `mode`, the route's validated search (pair or rule, exact example id, listen)
// and `onChange(patch, replace)`, which the route turns into navigation. Choosing a cell, a
// rule or a word pushes history (Back restores it); Listen first only replaces the entry.
// State: the lazily loaded sidecars (tone pairs; the Sound chart's syllable recordings for
// the chips) and the playback state, which stays silent: the card shows no loading/playing/
// finished label, only an error if a recording fails. Speed is the app-wide pronunciation
// preference, as for every other speaker; neither detail card offers a local speed selector.
//
// Rules carried over from the handoff:
// - The word speaker plays one exact whole-word recording (the word card's own CDN attachment);
//   each syllable chip plays only the Sound chart's own recording of that exact syllable + tone.
//   No TTS, no syllable joining, no automatic fallback on failure.
// - Selection, page switch or unmount stops playback, except that an "In a word" speaker
//   deliberately selects its own card without stopping its new recording. Speakers and
//   syllable chips are play-only (no stop state, no stop icon), like every other card.
// - The dictionary tones, the exact source reading and the *expected in speech* draft stay
//   separate; the draft is labelled as such and nothing here claims listening approval.
// - Listen first hides every word name and reading (cells, list, card) but keeps the
//   selected pair/rule visible: a shadowing aid, not a scored quiz.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowDown, ArrowDownRight, ArrowDownToLine, ArrowUp, BookOpen, Minus, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { audioMessage, playRecordingAt, speakTts, stopAllAudio, stopRecording, pronunciationRate, type RecordingSettle } from '@/lib/audio';
import { words as vocabularyWords } from '@/lib/mandarin';
import { openDetailsHint } from '@/lib/tile-hints';
import { usePublishSections } from '@/lib/section-switch';
import { hasRecording, loadPinyinData, recordingFor, soundId, toneMark, type PinyinData, type Tone } from '@/lib/pinyin-guide';
import {
  DEFAULT_PAIR, DEFAULT_RULE, FIRST_TONES, RULE_ORDER, SECOND_TONES, TONE_RULES, isHalfThird,
  NEUTRAL_PITCH, NEUTRAL_PITCH_LEVEL, neutralPitchFirst, loadTonePairs, matrixPairOrder, matrixFilter, matrixPairMatches, neutralPitchNote, primarySpeakerOnly, pairLabel, pairPool, rulePool, resolveToneRule, selectedExample, toneLabel, tonesChanged, followingToneFilter, followingTonePool,
  type TonePairData, type TonePairExample, type ToneRule, type ToneChangesSearch, type TonePairsSearch,
} from '@/lib/tone-pairs';
import { SourceInfo } from './source-info';
import { ToneContour, usePinyinPlayer, sound, type PinyinPlayer } from './pinyin-shared';
import { SentenceHints } from './sentence-section';
import type { HintWord } from './lesson-hints';
import { useWorkspace } from './workspace';
import { useOneLineTitle } from './one-line-title';
import { ExpandableCharacterGrid } from './expandable-character-grid';
import { SmallGridMeaning } from './small-grid-meaning';
import { ExampleCardMeta } from './sentence-section';
import { ExamplePronunciation } from './example-pronunciation';
import { toneExamplesByHsk } from '@/lib/tone-pair-vocabulary';
import { wordHskPill } from './word-identity-pills';
import { UsageLabel } from './usage-label';
import { DetailSheet } from './detail-sheet';
import { useRecordGridAction } from './record-grid-action';
import { detailTrail } from '@/lib/detail-trail';
import { SoundExampleGlyph } from './sound-example-glyph';
import { SoundDetailHeading } from './sound-detail-heading';
import { ExampleSection, ExampleTabs } from './example-tabs';
import { SoundPlaybackRow } from './sound-playback-row';
import { toSentenceWord } from './use-sentence-words';
import { RailBookmark, CardDetailsAction } from './record-card-footer';
import { useAdminAccess } from '@/lib/admin-access';
import { FilterSelect } from './filter-select';

export type ToneSoundsMode = 'pairs' | 'changes';
type Search = TonePairsSearch & ToneChangesSearch;
export type ToneSoundsPatch = { pair?: string | undefined; rule?: ToneRule | undefined; example?: string | undefined; listen?: true | undefined; closed?: true | undefined; following?: string | undefined; matrixAxis?: string | undefined; matrixTone?: string | undefined };
/** The Sound chart recordings behind the card's syllable chips (lazy), and their player. */
type SyllableChips = { data: PinyinData | null; player: PinyinPlayer; error: string; onPlay: (base: string, tone: Tone) => void };

const headings: Record<ToneSoundsMode, string> = { pairs: 'Hear tones together.', changes: 'Hear tones change.' };

/** Coloured tone number (neutral as a dot when compact). */
function ToneDigit({ tone, compact = false }: { tone: number; compact?: boolean }) {
  return <span className={`tone-pair-digit tone-${tone}`}>{tone === 5 ? (compact ? '·' : 'neutral') : tone}</span>;
}

// Playback state only. The card shows no text while a recording loads, plays or ends — every
// other card in the app is silent about it — so `kind` exists to keep the speaker play-only and
// the line below renders only for an error.
type Status = { kind: 'idle' | 'loading' | 'playing' | 'error'; text: string };
const IDLE: Status = { kind: 'idle', text: '' };
/** Which tone card(s) in the hero are highlighted while playback runs. */
type ActiveToneCard = { row: 'written'; index: number } | { row: 'written' | 'spoken'; index: 'all' } | null;

export function ToneSoundsPage({ mode, search, onChange }: { mode: ToneSoundsMode; search: Search; onChange: (patch: ToneSoundsPatch, replace?: boolean) => void }) {
  const [allData, setData] = useState<TonePairData | null>(null);
  // Admin audit only: the detail word bank can narrow to the bank's original speaker.
  // Grid counts, group navigation and the selected recording stay unfiltered. Fails closed when locked.
  const admin = useAdminAccess();
  const [primaryOnly, setPrimaryOnly] = useState(false);
  const data = allData;
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Pair/rule selection opens the same top-anchored window as the Sound chart. Bare
  // page visits show the matrix or rules; direct word links and history restore the window.
  // Derived directly from URL search (never local state before navigation) so DetailSheet
  // mounts on the pushed history entry and never mistakes the page before the grid as its origin.
  const detailOpen = Boolean((mode === 'pairs' ? search.pair : search.rule) || search.example) && !(mode === 'changes' && search.closed);
  useEffect(() => { let live = true; setFailed(false); loadTonePairs().then(d => { if (live) setData(d); }, () => { if (live) setFailed(true); }); return () => { live = false; }; }, [attempt]);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useOneLineTitle(titleRef, headings[mode]);

  const [status, setStatus] = useState<Status>(IDLE);
  const [activeCard, setActiveCard] = useState<ActiveToneCard>(null);
  // Each play gets a generation number; a settle from an older play is ignored.
  const generation = useRef(0);
  const stop = () => { generation.current += 1; chipStop.current(); stopAllAudio(); setStatus(IDLE); setActiveCard(null); };
  // The header's Pinyin sounds switcher stops playback before changing page.
  usePublishSections('pinyin-sounds', null, { beforeSwitch: stop });

  const { preferences, setPreferences } = useWorkspace();
  const slow = preferences.slow;
  const hidden = Boolean(search.listen);
  // Syllable chips: the Sound chart's recordings, loaded lazily with the page.
  const [chartData, setChartData] = useState<PinyinData | null>(null);
  useEffect(() => { let live = true; loadPinyinData().then(d => { if (live) setChartData(d); }, () => {}); return () => { live = false; }; }, []);
  const chipPlayer = usePinyinPlayer(chartData, slow);
  const chipStop = useRef(chipPlayer.stop);
  chipStop.current = chipPlayer.stop;
  const { vocabularyVersion, ensureVocabulary } = useWorkspace();
  useEffect(() => { ensureVocabulary?.(); }, [ensureVocabulary]);
  const pair = search.pair ?? DEFAULT_PAIR;
  const rule = resolveToneRule(data, search.rule ?? DEFAULT_RULE, search.example);
  const pool = useMemo(() => data ? toneExamplesByHsk(mode === 'pairs' ? pairPool(data, pair) : rulePool(data, rule), vocabularyWords) : [], [data, mode, pair, rule, vocabularyVersion]);
  const compareTones = mode === 'changes' && (rule === 'bu' || rule === 'yi-2' || rule === 'yi-4');
  const following = followingToneFilter(pool, rule, search.following, search.example);
  const filteredPool = compareTones ? followingTonePool(pool, following) : pool;
  // Keep the writer/header available even if a selected comparison has no recordings.
  const row = selectedExample(filteredPool, search.example) ?? selectedExample(pool, search.example);
  /* The window's middle-top ‹ › walk the matrix cells themselves, in the grid's reading order
     (first tone down the side, second across the top), skipping any pair with no words so a
     step never lands on an empty cell. DetailSheet offers them only when the window was opened
     from this page's own grid, so a deep link from a word card keeps Back/Close semantics and no
     arrows. Stepping clears the chosen word, exactly like clicking another cell. */
  const pairOrder = useMemo(() => data ? matrixPairOrder(key => pairPool(data, key).length > 0) : [], [data]);
  const pairIndex = pairOrder.indexOf(pair);
  // Both windows step through their own visible groups, never through another rule's words.
  const ruleOrder = useMemo(() => data ? RULE_ORDER.filter(key => rulePool(data, key).length > 0) : [], [data]);
  const groupOrder = mode === 'pairs' ? pairOrder : ruleOrder;
  const groupIndex = mode === 'pairs' ? pairIndex : ruleOrder.indexOf(rule);
  const previousGroup = groupIndex > 0 ? groupOrder[groupIndex - 1] : undefined;
  const nextGroup = groupIndex >= 0 && groupIndex < groupOrder.length - 1 ? groupOrder[groupIndex + 1] : undefined;
  const pickGroup = (key: string) => {
    if (mode === 'pairs') onChange({ pair: key, example: undefined });
    else { const target = ruleOrder.find(value => value === key); if (target) onChange({ rule: target, example: undefined, closed: undefined, ...(search.following !== undefined ? { following: undefined } : {}) }); }
  };

  const gridRef = useRef<HTMLDivElement>(null);
  const revealGroup = useRef<string | null>(null);
  // Reveal the exact pair/rule after the modal releases focus, not the word's library.
  const gridShortcut = useRecordGridAction({ title: mode === 'pairs' ? pairLabel(pair) : TONE_RULES[rule].title,
    library: mode === 'pairs' ? 'Tone pairs' : 'Tone changes', reveal: () => {
      stop(); revealGroup.current = mode === 'pairs' ? pair : rule;
      onChange(mode === 'pairs' ? { pair: undefined, example: undefined } : { rule, closed: true }, true);
    } });
  useEffect(() => {
    if (detailOpen || !revealGroup.current) return;
    const key = revealGroup.current;
    revealGroup.current = null;
    const frame = requestAnimationFrame(() => {
      const tile = gridRef.current?.querySelector<HTMLElement>(`[data-sound-group="${CSS.escape(key)}"]`);
      tile?.scrollIntoView({ block: 'nearest' }); tile?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [detailOpen]);

  // Selection normally stops playback. A word-grid speaker is the explicit exception:
  // its own click selects that word while leaving the just-started recording untouched.
  const selectionKey = `${mode}|${pair}|${rule}|${row?.id ?? ''}`;
  const latestSelectionKey = useRef(selectionKey);
  latestSelectionKey.current = selectionKey;
  const gridAudioSelection = useRef<string | null>(null);
  useEffect(() => () => {
    const keepGridAudio = gridAudioSelection.current === latestSelectionKey.current;
    gridAudioSelection.current = null;
    if (keepGridAudio) return;
    generation.current += 1; chipStop.current(); stopAllAudio(); setStatus(IDLE); setActiveCard(null);
  }, [selectionKey]);

  const play = async () => {
    if (!row) return;
    // Play-only, like every other speaker in the app: a tap while playing does nothing.
    if (status.kind === 'loading' || status.kind === 'playing') return;
    chipStop.current(); chipPlayer.clearError();
    const mine = ++generation.current;
    const rate = pronunciationRate(slow);
    // Tone + neutral words share the Written → Spoken flow: no label changes, only the described pitch.
    const changed = tonesChanged(row) || neutralPitchFirst(row) !== null;
    setStatus({ kind: 'loading', text: '' });
    const playClip = (url: string) => new Promise<RecordingSettle>(resolve => {
      void playRecordingAt(url, rate, resolve).then(ok => {
        if (ok && mine === generation.current) setStatus({ kind: 'playing', text: '' });
        else if (!ok) resolve('failed');
      });
    });
    const pause = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms); });
    // Written → Spoken plays each recorded citation syllable with a short pause, then the whole word.
    if (changed && chartData) {
      let playedSyllable = false;
      for (let i = 0; i < row.chartLinks.length; i++) {
        if (mine !== generation.current) return;
        const link = row.chartLinks[i];
        const clip = link ? recordingFor(chartData, link.base, link.tone) : null;
        if (!clip) continue;
        if (playedSyllable) {
          setActiveCard(null);
          await pause(260);
          if (mine !== generation.current) return;
        }
        setActiveCard({ row: 'written', index: i });
        const how = await playClip(clip.url);
        if (mine !== generation.current) return;
        if (how === 'failed') { setActiveCard(null); setStatus({ kind: 'error', text: 'The recording could not play. No other voice was used.' }); return; }
        playedSyllable = true;
      }
      if (playedSyllable) {
        setActiveCard(null);
        await pause(420);
        if (mine !== generation.current) return;
      }
    }
    setActiveCard({ row: changed ? 'spoken' : 'written', index: 'all' });
    if (row.audio) {
      const how = await playClip(row.audio.url);
      if (mine !== generation.current) return;
      setActiveCard(null);
      // A finished recording leaves no label behind; only a failure says anything.
      if (how === 'failed') setStatus({ kind: 'error', text: 'The recording could not play. No other voice was used.' });
      else setStatus(IDLE);
      return;
    }
    // Unrecorded Tone changes examples fall back to Mandarin TTS (owner, 2026-12-28).
    const ttsResult = await new Promise<ReturnType<typeof speakTts>>(resolve => {
      let settled = false;
      let ended = false;
      let result: ReturnType<typeof speakTts> = { ok: true, candidate: { kind: 'tts', label: 'Browser TTS' } };
      const done = (result: ReturnType<typeof speakTts>) => { if (!settled) { settled = true; resolve(result); } };
      result = speakTts(row.headword, rate, () => { ended = true; done(result); }, row.sourceReading);
      if (!result.ok || ended) done(result);
      else if (mine === generation.current) setStatus({ kind: 'playing', text: '' });
    });
    if (mine !== generation.current) return;
    setActiveCard(null);
    if (!ttsResult.ok) setStatus({ kind: 'error', text: audioMessage(ttsResult) ?? 'Mandarin speech could not play on this device.' });
    else setStatus(IDLE);
  };
  return <div className="page-enter library-page pinyin-page tone-sounds-page">
    <div className="page-heading library-heading"><div>
      <div className="eyebrow library-eyebrow">PINYIN SOUNDS · {mode === 'pairs' ? 'TONE PAIRS' : 'TONE CHANGES'}</div>
      {/* The Tone changes title carries no note (owner, 2026-12-28): it told the learner nothing
          they could act on. Tone pairs keeps its recording note. */}
      <h1 ref={titleRef}>{headings[mode]}{data && mode === 'pairs' && <SourceInfo inline className="detail-footnote pinyin-source">
        {/* Learner note only: source names and credits live in Preferences → License information. */}
        Each word is one real recording of the whole word, the same one its word card plays.<br/>
        Syllable chips play the Sound chart’s recordings. Slower pronunciation in Preferences slows them down.
      </SourceInfo>}</h1>
    </div>{/* Decorative title mark, as on Glyphs (汉字). */}<span className="heading-hanzi" lang="zh-CN" aria-hidden="true">{mode === 'pairs' ? <>声调<span>shēng diào</span></> : <>变调<span>biàn diào</span></>}</span></div>
    {failed ? <div className="record-gap pinyin-absent"><p>The tone pairs couldn’t load. <Button variant="link" size="sm" onClick={() => setAttempt(a => a + 1)}>Try again</Button></p></div>
      : !data || !row ? <p className="library-note">Loading words…</p>
      : <div className="tone-sounds-layout">
        <div className="tone-sounds-main" ref={gridRef}>
          {mode === 'pairs'
            ? <PairMatrix data={data} pair={pair} hidden={hidden} search={search} onFilter={onChange} onPick={p => onChange({ pair: p, example: undefined })}/>
            : <RuleList data={data} rule={rule} onPick={r => onChange({ rule: r, example: r === rule ? search.example : undefined, closed: undefined, ...(r !== rule && search.following !== undefined ? { following: undefined } : {}) })}/>}
        </div>
        {/* Mount only while open so the shared window records the actual opening
            history entry. Close/Back then return to the source grid or details,
            skipping example changes within this same tone-pair window. */}
        {detailOpen && <DetailSheet open title={row.headword} label={row.headword}
          gridAction={gridShortcut}
          position={groupIndex} total={groupOrder.length} neighbourLabel={mode === 'pairs' ? 'tone pair' : 'tone change'}
          neighbourKind="text" previousLabel={previousGroup ? (mode === 'pairs' ? pairLabel(previousGroup) : TONE_RULES[ruleOrder[groupIndex - 1] ?? DEFAULT_RULE].short) : undefined}
          nextLabel={nextGroup ? (mode === 'pairs' ? pairLabel(nextGroup) : TONE_RULES[ruleOrder[groupIndex + 1] ?? DEFAULT_RULE].short) : undefined}
          onPrevious={previousGroup ? () => pickGroup(previousGroup) : undefined}
          onNext={nextGroup ? () => pickGroup(nextGroup) : undefined}
          onClose={() => { stop(); onChange(mode === 'pairs' ? { pair: undefined, example: undefined } : { rule, closed: true }, true); }}>
          <PracticeCard row={row} pool={pool} mode={mode} hidden={hidden} status={status} activeCard={activeCard} onPick={id => onChange({ example: id })}
            toneFilter={compareTones ? <div className="tone-following-filter" role="group" aria-label="Following dictionary tone">
              <span>Following tone</span>
              {(['all', ...SECOND_TONES] as const).map(tone => <Button key={tone} variant="ghost" size="sm"
                className={`stroke-pill sound-secondary-toggle${tone !== 'all' ? ` tone-${tone}` : ''}${tone === 4 ? ' tone-four-emphasis' : ''}${following === tone ? ' is-on' : ''}`}
                aria-pressed={following === tone} disabled={tone !== 'all' && !pool.some(example => example.citationTones[1] === tone)}
                onClick={() => { stop(); onChange({ following: String(tone), example: undefined }); }}>
                {tone === 'all' ? 'All tones' : tone === 5 ? 'Neutral' : `Tone ${tone}`}
              </Button>)}
            </div> : null} following={compareTones ? following : 'all'}
            onAudioPick={id => {
              const target = `${mode}|${pair}|${rule}|${id}`;
              if (target !== selectionKey) gridAudioSelection.current = target;
              onChange({ example: id });
            }}
            admin={admin} primaryOnly={primaryOnly} onPrimaryOnly={value => { stop(); setPrimaryOnly(value); }}
            slow={slow} onSlow={value => setPreferences({ ...preferences, slow: value })}
            chips={{ data: chartData, player: chipPlayer, error: chipPlayer.error, onPlay: (base, tone) => { generation.current += 1; setStatus(IDLE); setActiveCard(null); void chipPlayer.play(sound(base, tone)); } }}
            onPlay={() => void play()}/>
        </DetailSheet>}
      </div>}
  </div>;
}

/** Pitch symbol for a neutral ending, one per recorded description in NEUTRAL_PITCH
 * (fairly low, in the middle, higher, at its lowest). It pictures the description only;
 * no tone label changes. */
const NEUTRAL_PITCH_ICON = { 1: ArrowDownRight, 2: Minus, 3: ArrowUp, 4: ArrowDownToLine } as const;
function NeutralPitchMark({ first }: { first: 1 | 2 | 3 | 4 }) {
  const Icon = NEUTRAL_PITCH_ICON[first];
  return <span className="tone-pair-change tone-neutral-pitch" title={`Neutral syllable sits ${NEUTRAL_PITCH[first]}`}> → <ToneDigit tone={first} compact/> + <Icon size={13} strokeWidth={2.4} aria-hidden="true"/></span>;
}

/** 4 × 5 grid of dictionary tone pairs; each cell shows its first word (hidden in Listen first).
 * One set of cells serves both layouts: container CSS stacks only matching dictionary
 * pairs when narrow. Shared controls retain their URL-backed choices when widened. */
export function PairMatrix({ data, pair, hidden, search, onFilter, onPick }: { data: TonePairData; pair: string; hidden: boolean; search: TonePairsSearch; onFilter: (patch: ToneSoundsPatch) => void; onPick: (pair: string) => void }) {
  const filter = matrixFilter(search);
  return <section className="tone-matrix-section" aria-label="Tone pairs">
    <h2 className="pinyin-group-title">Choose a tone pair <span>20 pairs · {data.examples.filter(e => e.inPairMatrix).length} words</span></h2>
    <p className="tone-sounds-helper tone-matrix-guide">Pick the tones of a two-syllable word.</p>
    <div className="tone-following-filter tone-matrix-filter" role="group" aria-label="Tone pair filter">
      <FilterSelect className="w-(--tone-matrix-stack-width)! max-w-none! flex-none!" label="Filter by" ariaLabel="Filter syllable position" value={filter.axis}
        items={[{ value: 'first', label: 'First syllable' }, { value: 'second', label: 'Second syllable' }]}
        onValueChange={axis => onFilter({ matrixAxis: axis, matrixTone: String(filter.tone === 5 ? 1 : filter.tone) })}/>
      <div className="tone-following-filter" role="group" aria-label={filter.axis === 'first' ? 'First syllable' : 'Second syllable'}>
        {filter.tones.map(tone => <Button key={tone} variant="ghost" size="sm"
          className={`stroke-pill sound-secondary-toggle tone-${tone}${filter.tone === tone ? ' is-on' : ''}`}
          aria-pressed={filter.tone === tone} onClick={() => onFilter({ matrixTone: String(tone) })}>
          {tone === 5 ? 'Neutral' : `Tone ${tone}`}
        </Button>)}
      </div>
    </div>
    <div className="tone-matrix" role="group" aria-label="Tone pairs by dictionary tones">
      {/* Position labels belong to the drawn axes, not the tone-value headings.
          The same matrix hides these tracks when its shared narrow filter is active. */}
      <span className="tone-matrix-corner" aria-hidden="true"/>
      <span className="tone-matrix-position is-second">Second syllable →</span>
      <span className="tone-matrix-position is-first">← First syllable</span>
      {SECOND_TONES.map(t => <span key={t} className={`tone-matrix-axis tone-${t}`}><ToneContour tone={t}/>{t === 5 ? 'Neutral' : `Tone ${t}`}</span>)}
      {FIRST_TONES.map(first => [
        <span key={`row-${first}`} className={`tone-matrix-axis tone-${first}`}><ToneContour tone={first}/>{`Tone ${first}`}</span>,
        ...SECOND_TONES.map(second => {
          const key = `${first}-${second}`;
          const words = toneExamplesByHsk(pairPool(data, key), vocabularyWords);
          const sample = words[0];
          // Keep recorded tone changes in the header; contextual guidance belongs to
          // the same shared warning hint for every special case, not a border variant.
          const changedWord = words.find(tonesChanged);
          const changes = Boolean(changedWord);
          // Neutral endings keep their tone label and show the recorded pitch description.
          const neutral = second === 5;
          const halfThird = isHalfThird([first, second]);
          const pitch = neutral ? `Neutral syllable sits ${NEUTRAL_PITCH[first]}` : undefined;
          const remark = changes ? TONE_RULES.third.detail : halfThird ? TONE_RULES['half-third'].detail
            : neutral ? TONE_RULES[`neutral-${first}`].detail : null;
          return <div key={key} data-filter-match={matrixPairMatches(key, filter.axis, filter.tone)} className="tone-matrix-cell">
            <button type="button" data-sound-group={key} className="tone-matrix-cell-trigger" aria-pressed={pair === key} aria-label={`${pairLabel(key)}; ${words.length} words${changes ? '; changes tone in speech' : pitch ? `; ${pitch.toLowerCase()}` : ''}`} onClick={() => {
              // A matrix click is a new grid-originated browsing session. An old word-detail
              // return step must not hide the pair arrows or send Close back to Vocabulary.
              detailTrail.clear();
              onPick(key);
            }}/>
            {remark && <span className="absolute right-1 top-1 z-10 inline-flex">
              <SourceInfo inline variant="warning" className="detail-footnote" align="end" label={`Tone pair remark: ${pairLabel(key)}`}>{remark}</SourceInfo>
            </span>}
            <span className="tone-matrix-code"><span><ToneDigit tone={first} compact/> + <ToneDigit tone={second} compact/></span>{changedWord && <span className="tone-pair-change"> → <ToneDigit tone={changedWord.expectedSpokenTones[0] ?? first} compact/> + <ToneDigit tone={changedWord.expectedSpokenTones[1] ?? second} compact/></span>}{neutral && !changedWord && <NeutralPitchMark first={first}/>}</span>
            {sample && <span className="tone-matrix-example">
              <span className="tone-matrix-word" lang="zh-CN">{hidden ? '••' : sample.headword}</span>
              {!hidden && <span className="tone-matrix-reading">
                <span className="pinyin">{sample.expectedSpokenSyllables.join(' ')}</span>
                <span className="tone-matrix-audio" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
                  <ExamplePronunciation request={{ text: sample.headword, audio: sample.audio }} label={sample.headword}/>
                </span>
              </span>}
            </span>}
          </div>;
        }),
      ])}
    </div>
    <p className="tone-sounds-helper"><strong>Dictionary tones stay visible.</strong> In the 3 + 3 cell, the first syllable normally rises in speech. In 3 + 1, 3 + 2 and 3 + 4, it usually stays low without the full rise (half third tone). A neutral ending has no fixed contour of its own.</p>
  </section>;
}

/** Focus cards: 一 has two independent change pools, while the neutral-tone section splits
 * the matrix's neutral column by the preceding tone. Each card opens only its own recordings. */
export function RuleList({ data, rule, onPick }: { data?: TonePairData; rule: ToneRule; onPick: (rule: ToneRule) => void }) {
  const card = (id: ToneRule) => {
    const r = TONE_RULES[id];
    return <button key={id} type="button" data-sound-group={id} className={`tone-rule${rule === id ? ' is-selected' : ''}`} aria-pressed={rule === id} onClick={() => { detailTrail.clear(); onPick(id); }}>
      <span className="tone-rule-symbol" lang={r.hanzi ? 'zh-CN' : undefined}>{r.symbol}</span>
      <span className="tone-rule-copy"><strong>{r.title}</strong><span>{r.description}</span><small>{r.short}{data ? ` · ${rulePool(data, id).length} words` : ''}</small></span>
    </button>;
  };
  return <section className="tone-rule-section" aria-label="Tone changes">
    <h2 className="pinyin-group-title">Common tone changes <span>{RULE_ORDER.length} cases</span></h2>
    <div className="tone-rule-list">{card('third')}{card('half-third')}{card('third-chain')}</div>
    <section className="tone-rule-subsection" aria-labelledby="tone-change-yi-heading">
      <h3 id="tone-change-yi-heading" className="pinyin-group-title">The tone of 一 <span>3 cases</span></h3>
      <p className="tone-sounds-helper">In common contextual uses, the following syllable determines whether 一 rises to tone 2 or falls to tone 4. Alone, at the end of a word, or when counting, it stays yī.</p>
      <div className="tone-rule-list">{(['yi-2', 'yi-4', 'yi-1'] as const).map(card)}</div>
    </section>
    <section className="tone-rule-subsection" aria-labelledby="tone-change-bu-heading">
      <h3 id="tone-change-bu-heading" className="pinyin-group-title">The tone of 不 <span>2 cases</span></h3>
      <p className="tone-sounds-helper">Before another fourth tone, 不 rises to tone 2 (bú); before other full tones it stays bù. Between syllables in compounds or A-not-A forms, it becomes neutral.</p>
      <div className="tone-rule-list">{(['bu', 'bu-neutral'] as const).map(card)}</div>
    </section>
    <section className="tone-rule-subsection" aria-labelledby="tone-change-neutral-heading">
      <h3 id="tone-change-neutral-heading" className="pinyin-group-title">The neutral tone <span>4 cases</span></h3>
      <p className="tone-sounds-helper">A neutral syllable is short and light, with no fixed contour of its own. Its relative pitch depends on the full tone before it.</p>
      <div className="tone-rule-list">{(['neutral-1', 'neutral-2', 'neutral-3', 'neutral-4'] as const).map(card)}</div>
    </section>
    <p className="tone-sounds-helper"><strong>Speech has context.</strong> Longer third-tone chains depend on phrasing. This small sample does not cover every exception or regional pattern.</p>
  </section>;
}

/**
 * Shared Tone pairs / Tone changes card: recorded dictionary and draft spoken contours
 * above the word bank, with the exact selected word highlighted without reflow. Character hints
 * retain vocabularyEntryId context; independent syllable buttons play only recorded
 * Sound chart clips. Rule changes never rewrite readings or audio bindings.
 * The word bank uses the Sound chart's shared small example cards and expandable grid inside
 * this card. Selecting an exact example changes the URL, not the recording source or hints.
 * Both speakers are play-only and the card carries no playback label: nothing appears while
 * a recording loads, plays or ends, and only a failure adds an error line.
 */
function PracticeCard({ row, pool, mode, hidden, status, activeCard, onPlay, onPick, onAudioPick, chips, admin, primaryOnly, onPrimaryOnly, slow, onSlow, toneFilter, following }: {
  row: TonePairExample; pool: TonePairExample[]; mode: ToneSoundsMode; hidden: boolean; status: Status; activeCard: ActiveToneCard;
  onPlay: () => void; onPick: (id: string) => void; onAudioPick: (id: string) => void; chips: SyllableChips;
  admin: boolean; primaryOnly: boolean; onPrimaryOnly: (value: boolean) => void;
  toneFilter: import('react').ReactNode; following: import('@/lib/tone-pairs').PairTone | 'all';
  slow: import('@/lib/audio').PronunciationSpeed; onSlow: (slow: import('@/lib/audio').PronunciationSpeed) => void;
}) {
  const { vocabularyVersion, ensureVocabulary, ensureWordFrequency, saved, toggleSaved } = useWorkspace();
  const frequency = useExampleFrequency();
  useEffect(() => { ensureWordFrequency?.(); }, [ensureWordFrequency]);
  useEffect(() => { ensureVocabulary?.(); }, [ensureVocabulary]);
  const changed = tonesChanged(row);
  // Tone + neutral: the Spoken row repeats the dictionary tones and only places the neutral
  // syllable at its described pitch height; no tone label or reading is rewritten.
  const neutralFirst = neutralPitchFirst(row);
  const wordsById = useMemo(() => new Map(vocabularyWords.map(word => [word.id, word])), [vocabularyVersion]);
  const toneCaption = (t: Tone) => (t === 5 ? 'Neutral' : `Tone ${t}`);
  // Written and spoken rows stay aligned by syllable occurrence. Only the authored
  // draft supplies spoken contours/readings; a changed tile never implies listening
  // review or a separately recorded syllable. Whole-word playback stays unchanged.
  const toneTiles = (tones: readonly Tone[], syllables: readonly string[], spoken = false) => tones.map((t, i) => {
    const rowKind = spoken ? 'spoken' : 'written';
    const base = row.chartLinks[i]?.base;
    const id = base ? soundId(base, t) : null;
    const recorded = Boolean(base && chips.data && hasRecording(chips.data, base, t));
    const on = Boolean(id && chips.player.playing === id);
    const pitched = spoken && t === 5 && neutralFirst !== null;
    const playing = (activeCard !== null && activeCard.row === rowKind && (activeCard.index === 'all' || activeCard.index === i)) || on;
    const label = hidden ? toneCaption(t) : (base ? toneMark(base, t) : (syllables[i] ?? toneCaption(t)));
    return <button key={i} type="button" disabled={!recorded}
      aria-label={recorded ? `Play ${label}` : `No recording for ${label}`}
      title={recorded ? `Play ${label}` : `No recording for ${label}`}
      className={`pinyin-tone-button tone-${t} tone-pair-tile${(spoken && row.citationTones[i] !== t) || pitched ? ' is-changed' : ''}${playing ? ' is-current' : ''}`}
      onClick={() => { if (base && recorded && !on) chips.onPlay(base, t); }}>
      <ToneContour tone={t} neutralLevel={pitched && neutralFirst ? NEUTRAL_PITCH_LEVEL[neutralFirst] : undefined}/><small>{pitched && neutralFirst ? `Neutral · ${NEUTRAL_PITCH[neutralFirst]}` : toneCaption(t)}</small>{!hidden && <span className="pinyin tone-row-reading" lang="zh-Latn-pinyin">{syllables[i]}</span>}
    </button>;
  });
  const groupTitle = mode === 'changes' && (row.rule === 'yi' || row.rule === 'bu')
    ? <>{TONE_RULES[row.rule].symbol} + {toneCaption(row.citationTones[1] ?? 5).toLowerCase()}</>
    : toneLabel(row.citationTones);
  const description = changed
    ? `${toneLabel(row.citationTones)} → ${toneLabel(row.expectedSpokenTones)} · Expected in speech · draft`
    : neutralPitchNote(row) ? `Dictionary tones: ${toneLabel(row.citationTones)} · ${neutralPitchNote(row)}`
    : `Dictionary tones: ${toneLabel(row.citationTones)}${isHalfThird(row.citationTones) ? ` · ${TONE_RULES['half-third'].detail}` : ''}`;
  const selectedRecord = row.vocabularyEntryId ? wordsById.get(row.vocabularyEntryId) : undefined;
  const selectedWord: HintWord | null = selectedRecord ? toSentenceWord(selectedRecord) : null;
  // Keep the selected word beside the group title; use the same exact-form hints
  // and tone colours as its grid card, and reveal nothing in Listen first.
  const titleWord = !hidden && <span className="pinyin-character-glyphs" lang="zh">
    {Array.from(row.headword).map((glyph, index) => <span key={index} className={`tone-pair-glyph tone-${row.citationTones[index] ?? 5}`}>
      <SoundExampleGlyph glyph={glyph} word={selectedWord} fallback={<span className="decomposition-glyph decomposition-glyph-static"><strong>{glyph}</strong></span>}/>
    </span>)}
  </span>;
  // Like the Sound chart's Secondary entries switch, this admin filter belongs to the
  // example section only. It never changes the grid, group navigation or selected recording.
  const tonePool = followingTonePool(pool, following);
  const speakerPool = admin && primaryOnly ? primarySpeakerOnly({ examples: tonePool }).examples : tonePool;
  // Exact vocabulary word ranks only; unidentified examples remain unranked at the end.
  const visiblePool = hidden ? speakerPool : [...speakerPool].sort((a, b) => {
    const first = a.vocabularyEntryId ? wordsById.get(a.vocabularyEntryId) : undefined;
    const second = b.vocabularyEntryId ? wordsById.get(b.vocabularyEntryId) : undefined;
    return (first ? wordRank(first, frequency.wordSource) ?? Infinity : Infinity) - (second ? wordRank(second, frequency.wordSource) ?? Infinity : Infinity);
  });
  const speakerFilter = admin ? <Button variant="ghost" size="sm" className={`stroke-pill sound-secondary-toggle${primaryOnly ? ' is-on' : ''}`} aria-pressed={primaryOnly}
    title={primaryOnly ? 'Click to show every recorded speaker in this word list.' : "Admin: show only Yue Tan's recordings in this word list."}
    onClick={() => onPrimaryOnly(!primaryOnly)}>Speaker: Yue Tan only</Button> : null;
  const selectedIndex = visiblePool.findIndex(e => e.id === row.id);
  const initialCount = 6;
  const wordBank = <SentenceHints backLabel={row.headword}><div className="pinyin-characters detail-examples tone-sounds-bank">{toneFilter}<ExampleTabs trailing={speakerFilter}><ExampleSection id="word" label="In a word" count={visiblePool.length} icon={BookOpen}>
    <ExpandableCharacterGrid toolbar={!hidden ? frequency.control(true) : undefined} key={`${mode}:${visiblePool[0]?.id}:${hidden}:${primaryOnly}:${following}`} initialCount={initialCount} defaultExpanded={selectedIndex >= initialCount} selectedKey={row.id} cards={visiblePool.map((example, index) => {
      const record = example.vocabularyEntryId ? wordsById.get(example.vocabularyEntryId) : undefined;
      const hsk = record ? wordHskPill(record) : null;
      const own: HintWord | null = record ? toSentenceWord(record) : null;
      // Each grid card carries its own arrow to its own exact word record, never the
      // selected row's. The shared card-wide link leaves inner listening/selection controls independent.
      const ownHint = record ? openDetailsHint(record.hanzi, 'word') : '';
      const ownLink = !hidden && record
        ? <CardDetailsAction hanzi={record.hanzi} className="small-card-target" renderLink={content => <Link to="/vocabulary" search={{ word: record.id }} title={ownHint} aria-label={ownHint}>{content}</Link>}/>
        : undefined;
      const coloredPinyin = example.citationSyllables.map((syl, sylIndex) => (
        <span key={sylIndex} className={`tone-pair-syllable tone-${example.citationTones[sylIndex] ?? 5}`}>{sylIndex > 0 ? ' ' : ''}{syl}</span>
      ));
      return (
      <div
        key={example.id}
        data-layout-key={example.id}
        className={`glyph-usage-example glyph-parent-card tone-sounds-example${example.id === row.id ? ' is-selected' : ''}`}
        onClick={event => {
          // Ignore clicks on handled inner controls (audio speaker, glyph hints, pinyin button).
          if ((event.target as Element | null)?.closest('button, a, [role="button"]')) return;
          onPick(example.id);
        }}
      >
          {/* The shared bookmark sits in the card's header band, above the round chevron, and
              writes the exact vocabulary record the card's own arrow opens. Hidden in Listen
              first, where the word itself is masked, and when the row has no exact record. */}
          {!hidden && record && <RailBookmark className="small-card-bookmark" hanzi={record.hanzi} recordId={record.id} bookmarked={saved.includes(record.id)} onBookmark={() => toggleSaved(record.id)}/>}
          <ExampleCardMeta identity={hidden ? `Recording ${index + 1}` : <><UsageLabel rank={record ? wordRank(record, frequency.wordSource) : null} source={frequency.wordSource} subject={example.headword} compact/>{hsk ? <span className="word-hsk-id hsk-level-pill" title={hsk.title}>{hsk.label}</span> : null}</>} link={ownLink}/>
          <span className="glyph-usage-reference">
            <span className="pinyin-character-glyphs">{Array.from(hidden ? '••' : example.headword).map((glyph, glyphIndex) => {
              const tone = example.citationTones[glyphIndex];
              const fallback = <Button variant="ghost" className="decomposition-glyph" aria-pressed={example.id === row.id} aria-label={hidden ? `Select recording ${index + 1}, tile ${glyphIndex + 1}` : `Select ${example.headword}, tile ${glyphIndex + 1}`} onClick={() => onPick(example.id)}><strong>{glyph}</strong></Button>;
              return <span key={glyphIndex} className={tone ? `tone-pair-glyph tone-${tone}` : undefined}>{hidden ? fallback : <SoundExampleGlyph glyph={glyph} word={own} fallback={fallback}/>}</span>;
            })}</span>
            <span className="glyph-usage-facts">
              <span className="glyph-usage-facts-row"><span className="example-pinyin-row">
                {!hidden && <Button variant="link" className="pinyin" title={`Select ${example.headword}`} onClick={() => onPick(example.id)}>{coloredPinyin}</Button>}
                {/* This exact whole-word attachment plays and selects its own card. The outer
                    card still ignores the button afterward; onAudioPick preserves this new
                    recording through the selection change instead of stopping it. */}
                <span onClick={() => onAudioPick(example.id)}>
                  <ExamplePronunciation request={{ text: example.headword, audio: example.audio, reading: example.sourceReading }} label={hidden ? `recording ${index + 1}` : example.headword}/>
                </span>
              </span></span>
              {!hidden && <SmallGridMeaning text={example.english}/>}
            </span>
          </span>
      </div>
    ); })}/>
  </ExampleSection></ExampleTabs></div></SentenceHints>;
  return <section className="pinyin-player tone-sounds-card" aria-label="Selected recording">
      <SoundDetailHeading title={<><span>{groupTitle}</span>{titleWord}</>} description={description}
        pill={<span className="word-hsk-id sound-tone-pill">{mode === 'pairs' ? 'Tone pair' : 'Tone change'}</span>}/>
      <div className="tone-pair-hero">
        <div className="tone-pair-contour-row" aria-label={`Dictionary tones: ${toneLabel(row.citationTones)}`}>
          <span className="eyebrow">Written</span>
          <div className="tone-pair-hero-group" style={{ '--tone-syllables': row.citationTones.length } as CSSProperties}>{toneTiles(row.citationTones, row.citationSyllables)}</div>
        </div>
        {changed && <>
          <span className="tone-pair-spoken-sep"><ArrowDown size={12} aria-hidden="true"/>becomes</span>
          <div className="tone-pair-contour-row" aria-label={`Expected in speech: ${toneLabel(row.expectedSpokenTones)}`}>
            <span className="eyebrow">Spoken <SourceInfo inline className="detail-footnote">Expected in speech · draft. These contours are teaching labels, not listening-reviewed; playback uses the selected word’s unchanged whole-word recording.</SourceInfo></span>
            <div className="tone-pair-hero-group" style={{ '--tone-syllables': row.expectedSpokenTones.length } as CSSProperties}>{toneTiles(row.expectedSpokenTones, row.expectedSpokenSyllables, true)}</div>
          </div>
        </>}
        {!changed && neutralFirst && <>
          <span className="tone-pair-spoken-sep"><ArrowDown size={12} aria-hidden="true"/>becomes</span>
          <div className="tone-pair-contour-row" aria-label={`Expected in speech: neutral syllable ${NEUTRAL_PITCH[neutralFirst]}`}>
            <span className="eyebrow">Spoken <SourceInfo inline className="detail-footnote">Expected in speech · draft. The tones keep their labels; only the height of the neutral syllable is described, and it is not listening-reviewed. Playback uses the selected word’s unchanged whole-word recording.</SourceInfo></span>
            <div className="tone-pair-hero-group" style={{ '--tone-syllables': row.citationTones.length } as CSSProperties}>{toneTiles(row.citationTones, row.citationSyllables, true)}</div>
          </div>
        </>}
      </div>
      <SoundPlaybackRow slow={slow} onSlow={onSlow} showSpeed={false}>
        <Button variant="outline" size="sm" className="pinyin-playall" aria-label={`Play ${hidden ? 'the recording' : row.headword}`} title={row.audio ? `Play word · ${row.audio.speaker}` : 'Play word · Mandarin speech (no recording)'} onClick={onPlay}>
          <span><Play aria-hidden="true"/>{changed || neutralFirst ? 'Written → Spoken' : 'Play word'}</span>
        </Button>
      </SoundPlaybackRow>
      {(chips.error || status.kind === 'error') && <p className="tone-sounds-status pinyin-audio-error" role="status" aria-live="polite">{chips.error || status.text}</p>}
      {wordBank}
  </section>;
}
