// Pinyin pages: the Sound chart (/pinyin) and the three quiz games (Tone quiz,
// Sound-alikes, Type what you hear) are separate routes sharing one shell. The
// shell loads the syllable inventory and recordings lazily, shows the heading,
// source note. Nothing about past answers is remembered: each game round stands alone. The pages are reached from the
// side menu (Sound chart under Learn, the quizzes under Pinyin games), so the
// chart carries no quiz tab row; only phones show the five-game pill row on a
// quiz page. Inputs:
// the route's search values and navigation callbacks. State: the loaded data and
// the shared player; the slow switch writes the global "Slower pronunciation" preference.
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { IncompletePinyinDataError, loadPinyinData, soundChartSummary, type PinyinData, type Tone } from '@/lib/pinyin-guide';
import { useWorkspace } from './workspace';
import { SourceInfo } from './source-info';
import { useOneLineTitle } from './one-line-title';
import { PinyinChart, type ChartFilters } from './pinyin-chart';
import { SoundAlikeDrill, ToneDrill, TypeDrill, type DrillFilters, type DrillMode } from './pinyin-drills';
import { usePinyinPlayer, type PinyinPlayer } from './pinyin-shared';
import { usePublishSections } from '@/lib/section-switch';
import { FINAL_GROUPS } from '@/lib/pinyin-guide';
import type { SoundGrouping } from '@/lib/pinyin-chart-groups';

export type PinyinMode = 'chart' | DrillMode;
const headings: Record<PinyinMode, string> = { chart: 'Every sound of Mandarin.', tones: 'Hear the tone.', alikes: 'Tell sound-alikes apart.', type: 'Write what you hear.' };

/** Everything a mode page needs from the shell: loaded data, player and the slow preference. */
type PinyinContext = { data: PinyinData; player: PinyinPlayer; slow: import('@/lib/audio').PronunciationSpeed; onSlow: (slow: import('@/lib/audio').PronunciationSpeed) => void };

// Older versions remembered answers in this browser; drop that leftover once.
const RETIRED_PROGRESS_KEY = 'mandarin-pinyin-progress-v2';

/** Neutral-tone attribution lines: one per recording source, listing the words heard (吧 吗 …). */
function neutralCredits(data: PinyinData) {
  const bySource = new Map<string, { source: string; license: string; words: string[] }>();
  for (const r of Object.values(data.neutral ?? {})) {
    const line = bySource.get(r.source) ?? { source: r.source, license: r.license, words: [] };
    line.words.push(r.word); bySource.set(r.source, line);
  }
  return [...bySource.values()];
}

function PinyinShell({ mode, children, grouping = 'initials' }: { mode: PinyinMode; children: (ctx: PinyinContext) => ReactNode; grouping?: SoundGrouping }) {
  const { preferences, setPreferences } = useWorkspace();
  const [data, setData] = useState<PinyinData | null>(null);
  // failed: 'load' = sidecars couldn't be fetched; 'stale' = recording list doesn't cover the inventory (reload needed).
  const [failed, setFailed] = useState<false | 'load' | 'stale'>(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { let live = true; setFailed(false); loadPinyinData().then(d => { if (live) setData(d); }, error => { if (live) { setData(null); setFailed(error instanceof IncompletePinyinDataError ? 'stale' : 'load'); } }); return () => { live = false; }; }, [attempt]);
  useEffect(() => { try { window.localStorage.removeItem(RETIRED_PROGRESS_KEY); } catch { /* storage blocked */ } }, []);
  const player = usePinyinPlayer(data, preferences.slow);
  // Heading counts for the Sound chart's label line; null until the sidecars arrive.
  const summary = data ? soundChartSummary(data) : null;
  // The title must stay on one line at every width; the hook lowers its font size as needed.
  const titleRef = useRef<HTMLHeadingElement>(null);
  useOneLineTitle(titleRef, headings[mode]);
  const onSlow = (slow: import('@/lib/audio').PronunciationSpeed) => setPreferences({ ...preferences, slow });
  // The header switcher (section-picker.tsx) stops this player before moving on: the
  // game switcher in a quiz, the Pinyin sounds switcher on the Sound chart.
  usePublishSections(mode === 'chart' ? 'pinyin-sounds' : 'games', null, { beforeSwitch: () => player.stop() });

  return <div className={`page-enter library-page pinyin-page${mode === 'chart' ? '' : ' game-page'}`}>
    <div className="page-heading library-heading"><div><div className="eyebrow library-eyebrow">LISTEN · COMPARE · REPEAT</div><h1 ref={titleRef}>{headings[mode]}{data && <SourceInfo inline className="detail-footnote pinyin-source">
        Recordings · <a href={data.audioSource.url} target="_blank" rel="noreferrer">audio-cmn{data.audioSource.commit ? ` (${String(data.audioSource.commit).slice(0, 7)})` : ''}</a> · {data.audioSource.license}<br/>
        {data.audioSource.credits}<br/>
        {data.audioSource.accent} · not listening-reviewed<br/>
        Neutral tones withdrawn by audio-cmn; heard instead in these word recordings:<br/>
        {neutralCredits(data).map(line => <Fragment key={line.source}>{line.source} · {line.license} · <span lang="zh-CN">{line.words.join(' ')}</span><br/></Fragment>)}
        Syllables and tones · <a href={data.inventorySource.url} target="_blank" rel="noreferrer">CC-CEDICT</a> · {data.inventorySource.license}
      </SourceInfo>}</h1></div>
      {/* Games only (like the Hanzi games' 记/写); the Sound chart keeps its plain title. */}
      {mode !== 'chart' && <span className="heading-hanzi">听<span>tīng</span></span>}
    </div>
    {/* Chart only: the same label/count style the tone pages use, with numbers read
        from the loaded inventory so the line can never drift from the grid below. */}
    {mode === 'chart' && summary && <h2 className="pinyin-group-title">Syllables and tones <span>{grouping === 'finals' ? FINAL_GROUPS.length : summary.groups} groups · {summary.syllables} syllables · {summary.sounds.toLocaleString('en-US')} recorded sounds</span></h2>}
    <div className="pinyin-body">
      {failed === 'stale' ? <div className="record-gap pinyin-absent"><p>This page is holding an out-of-date list of recordings. <Button variant="link" size="sm" onClick={() => window.location.reload()}>Reload the page</Button></p></div>
      : failed ? <div className="record-gap pinyin-absent"><p>The pronunciation guide couldn’t load. <Button variant="link" size="sm" onClick={() => setAttempt(a => a + 1)}>Try again</Button></p></div>
        : !data ? <p className="library-note">Loading sounds…</p>
        : children({ data, player, slow: preferences.slow, onSlow })}
    </div>
  </div>;
}

/** Sound chart page (/pinyin): syllable and tone stay in URL search (s, t). */
export function PinyinChartPage({ selected, tone, filters, onSelect, onTone, onFilters, grouping, onGrouping }: {
  grouping: SoundGrouping; onGrouping: (mode: SoundGrouping) => void;
  selected?: string | undefined; tone: Tone | null; filters: ChartFilters;
  onSelect: (base: string | undefined, tone?: Tone) => void; onTone: (tone: Tone | undefined) => void; onFilters: (f: ChartFilters, pick?: { base: string; tone: Tone }) => void;
}) {
  return <PinyinShell mode="chart" grouping={grouping}>{ctx => <PinyinChart data={ctx.data} player={ctx.player} filters={filters} selected={selected} tone={tone} slow={ctx.slow} onSlow={ctx.onSlow} onSelect={onSelect} onTone={onTone} onFilters={onFilters} grouping={grouping} onGrouping={onGrouping} />}</PinyinShell>;
}

/** One quiz game page (/pinyin/tone-quiz, /pinyin/sound-alikes, /pinyin/type-what-you-hear). */
export function PinyinDrillPage({ mode, filters, onFilters }: {
  mode: DrillMode; filters: DrillFilters; onFilters: (f: DrillFilters) => void;
}) {
  return <PinyinShell mode={mode}>{ctx => {
    const drillProps = { data: ctx.data, player: ctx.player, filters, onFilters, slow: ctx.slow, onSlow: ctx.onSlow };
    return mode === 'tones' ? <ToneDrill key="tones" {...drillProps} />
      : mode === 'alikes' ? <SoundAlikeDrill key="alikes" {...drillProps} />
      : <TypeDrill key="type" {...drillProps} />;
  }}</PinyinShell>;
}
