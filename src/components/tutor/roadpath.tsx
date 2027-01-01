import { useMemo } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, BookText, Flag, Library } from 'lucide-react';
import { useWorkspace } from './workspace';
import { OverviewGames } from './overview-games';
import { HANZI_GAMES } from './game-catalog';
import { SoundBridge, WordBridge } from './roadpath-bridges';
import { CharacterSmallCard } from './character-small-card';
import { Button } from '@/components/ui/button';
import { sectionIcons } from '@/lib/section-icons';
import { formatUsagePercentage } from '@/lib/usage-frequency';
import { ROAD_COVERAGE_UNIT, ROAD_STAGES, roadCoverage, roadDrawingSearch, roadExamples, roadFlashcardSearch, roadLibrarySearch, type RoadKind, type RoadStage, type RoadTier } from '@/lib/roadpath';
import { ROAD_SOUND_DEFAULT_TONE, ROAD_SOUND_PARTS, ROAD_WORD_SEEDS, type RoadpathSearch } from '@/lib/roadpath-search';

/** Example glyphs listed per tier: one row of chips on a wide page. */
const TIER_EXAMPLES = 10;

/**
 * Roadpath: the second start page (/roadpath, opened from Start's hero). It lays the library out
 * as four milestones — 100 radicals, 1,000 components, 1,000 characters, 2,000 characters —
 * with the Sound and Word bridges that run across them, then Lessons and the games.
 *
 * Inputs: the route's validated search (the three spotlight choices) and `onSearch`, which
 * pushes a changed choice so Back restores it. No state of its own.
 *
 * Every percentage and example glyph is read from the recorded rank tables (lib/roadpath.ts)
 * once the workspace reports the ranked catalogue (catalogVersion > 0); until then the figures
 * show a dash and the example rows a loading note. Nothing here is a hard-coded statistic.
 */
export function RoadpathPage({ search, onSearch }: { search: RoadpathSearch; onSearch: (next: RoadpathSearch) => void }) {
  const tone = search.tone ?? ROAD_SOUND_DEFAULT_TONE;
  const part = search.part ?? ROAD_SOUND_PARTS[0];
  const seed = search.seed ?? ROAD_WORD_SEEDS[0];
  return <div className="page-enter grid min-w-0 gap-8">
    <header className="grid min-w-0 gap-3">
      <Link to="/" className="inline-flex items-center gap-2 text-primary"><ArrowLeft aria-hidden="true"/>Start</Link>
      <div className="eyebrow">ROADPATH</div>
      <div className="page-heading"><div><h1>The 4-stage mastery path</h1>
      <p className="page-intro">Four milestones, from the first 100 radicals to 2,000 characters. Each one opens a measured share of written Chinese, and each links straight into the library filtered to exactly that tier.</p></div></div>
    </header>

    <MilestoneLadder/>

    <section aria-labelledby="roadpath-bridges-title">
      <div className="eyebrow" id="roadpath-bridges-title">TWO BRIDGES ACROSS EVERY STAGE</div>
      <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,480px),1fr))] gap-4 items-stretch">
        <SoundBridge tone={tone} part={part} onTone={next => onSearch({ ...search, tone: next })} onPart={next => onSearch({ ...search, part: next })}/>
        <WordBridge seed={seed} onSeed={next => onSearch({ ...search, seed: next })}/>
      </div>
    </section>

    <section className="grid min-w-0 gap-4" aria-labelledby="roadpath-stages-title">
      <div className="eyebrow" id="roadpath-stages-title">STAGE BY STAGE</div>
      {ROAD_STAGES.map(stage => <StageSection key={stage.number} stage={stage}/>)}
      <p className="library-note">Coverage is the recorded cumulative share at each rank, from the Jun Da Modern Chinese character frequency list. Radical and component figures are estimates derived from those character frequencies, so the three scales are not comparable with one another. Sources and licences: <Button asChild variant="link"><Link to="/preferences">Preferences</Link></Button>.</p>
    </section>

    <section className="grid min-w-0 gap-3" aria-labelledby="roadpath-curriculum-title">
      <div className="eyebrow" id="roadpath-curriculum-title">CURRICULUM &amp; GAMES</div>
      <p>Deliberate practice for whichever milestone you are working on.</p>
      <Link to="/lessons" className="lesson-card min-w-0">
        <span className="overview-game-group-icon" aria-hidden="true"><BookText/></span>
        <span className="overview-game-text"><strong>Lessons</strong><span>Guided lessons by course and topic, with examples and self-check questions.</span></span>
        <ArrowRight aria-hidden="true"/>
      </Link>
    </section>
    {/* The same five games, names and previews as Start (game-catalog.tsx). */}
    <OverviewGames/>
  </div>;
}

/** The stage's own rank range: stages 1–3 count from rank 1, stage 4 is the second thousand. */
const stageRange = (stage: RoadStage) => ({ min: stage.tiers[0]?.min ?? 1, max: stage.goal });
const stageAnchor = (stage: RoadStage) => `roadpath-stage-${stage.number}`;

/** Recorded cumulative share at a rank as text, or a dash while the rank tables load. */
function useCoverage(kind: RoadKind, max: number) {
  const { preferences, catalogVersion } = useWorkspace();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- catalogVersion re-reads the figure when the rank tables land
  const percent = useMemo(() => roadCoverage(kind, max, preferences.includeTraditional), [kind, max, preferences.includeTraditional, catalogVersion]);
  return { percent, text: percent === null ? '—' : formatUsagePercentage(percent) };
}

/**
 * The milestone ladder: four cards on one rail, in learning order. Each card is one link that
 * opens Glyphs filtered from rank 1 to the milestone (100 Radicals, 1,000 Components, 1,000 and
 * 2,000 Characters); its bar is the recorded coverage at that rank. No inputs or state.
 */
function MilestoneLadder() {
  return <section aria-labelledby="roadpath-ladder-title">
    <div className="eyebrow" id="roadpath-ladder-title">THE MILESTONE LADDER</div>
    <ol className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4 mt-4">{ROAD_STAGES.map(stage => <li key={stage.number}><MilestoneCard stage={stage}/></li>)}</ol>
  </section>;
}

function MilestoneCard({ stage }: { stage: RoadStage }) {
  const coverage = useCoverage(stage.kind, stage.goal);
  const Icon = sectionIcons[stage.kind];
  const count = stage.goal.toLocaleString('en-US');
  return <Link to="/characters" search={roadLibrarySearch(stage.kind, 1, stage.goal)} className="lesson-card min-w-0 h-full"
    title={`Open ${stage.unit} ranked 1–${count} in Glyphs`} aria-label={`Stage ${stage.number}, ${stage.title}: open ${stage.unit} ranked 1 to ${count} in Glyphs`}>
    <span className="eyebrow flex items-center gap-2"><span className="text-primary">{stage.number}</span>Stage {stage.number}</span>
    <span className="flex flex-wrap items-baseline gap-2 text-primary text-3xl"><strong>{count}</strong><span><Icon aria-hidden="true"/>{stage.unit}</span></span>
    <span className="lesson-card-title">{stage.title}</span>
    <span className="overview-game-line">{stage.summary}</span>
    <span className="grid min-w-0 gap-2 mt-auto pt-4">
      <span className="lesson-progress" role="progressbar" aria-label="Recorded cumulative coverage" aria-valuemin={0} aria-valuemax={100} aria-valuenow={coverage.percent ?? 0}><span style={{ width: `${coverage.percent ?? 0}%` }}/></span>
      <span className="overview-game-line"><strong>{coverage.text}</strong> {ROAD_COVERAGE_UNIT[stage.kind]}</span>
    </span>
    <span className="inline-flex items-center gap-2 text-primary">Open in Glyphs<ArrowRight aria-hidden="true"/></span>
  </Link>;
}

/**
 * One stage of the detailed breakdown: its tiers (each with recorded coverage, example glyphs
 * and a Browse link), the milestone it reaches, and the stage's range in Glyphs and the two
 * Hanzi games. Input: the stage definition. State: none.
 */
function StageSection({ stage }: { stage: RoadStage }) {
  const range = stageRange(stage);
  const flashcards = HANZI_GAMES.find(game => game.key === 'flashcards');
  const drawing = HANZI_GAMES.find(game => game.key === 'drawing');
  return <article className="lesson-card min-w-0 scroll-mt-24" id={stageAnchor(stage)} aria-labelledby={`${stageAnchor(stage)}-title`}>
    <header className="flex items-start gap-4">
      <span className="text-primary text-3xl" aria-hidden="true">{stage.number}</span>
      <div>
        <div className="eyebrow">Stage {stage.number} · {stage.range}</div>
        <h2 className="lesson-card-title" id={`${stageAnchor(stage)}-title`}>{stage.title}</h2>
        <p>{stage.intro}</p>
      </div>
    </header>
    <div>{stage.tiers.map(tier => <TierRow key={tier.label} kind={stage.kind} tier={tier}/>)}</div>
    <div className="flex flex-wrap gap-4 border-t pt-4">
      <p className="flex flex-1 items-start gap-2 min-w-0"><Flag aria-hidden="true"/><span><strong>The milestone.</strong> {stage.milestone}</span></p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={`Study stage ${stage.number}`}>
        <Button asChild variant="default"><Link to="/characters" search={roadLibrarySearch(stage.kind, range.min, range.max)}><Library aria-hidden="true"/>Browse this stage</Link></Button>
        {flashcards && <Button asChild variant="outline"><Link to="/flashcards" search={roadFlashcardSearch(stage.kind, range.min, range.max)}><flashcards.icon aria-hidden="true"/>{flashcards.label}</Link></Button>}
        {drawing && <Button asChild variant="outline"><Link to="/drawing" search={roadDrawingSearch(stage.kind, range.min, range.max)}><drawing.icon aria-hidden="true"/>{drawing.label}</Link></Button>}
      </div>
    </div>
  </article>;
}

function TierRow({ kind, tier }: { kind: RoadKind; tier: RoadTier }) {
  const { preferences, catalogVersion } = useWorkspace();
  const includeTraditional = preferences.includeTraditional;
  const coverage = useCoverage(kind, tier.max);
  // catalogVersion re-reads the ranks when they land.
  const examples = useMemo(() => catalogVersion ? roadExamples(kind, tier.min, tier.max, includeTraditional, TIER_EXAMPLES) : [], [kind, tier.min, tier.max, includeTraditional, catalogVersion]);
  return <section className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-4 border-t py-4" aria-label={tier.label}>
    <div className="grid min-w-0 content-start gap-2">
      <h3>{tier.label}</h3>
      <p>{tier.note}</p>
      <p className="library-note"><strong>{coverage.text}</strong> {ROAD_COVERAGE_UNIT[kind]}{tier.min > 1 ? ', counted from rank 1' : ''}</p>
      <span className="lesson-progress" role="progressbar" aria-label="Recorded cumulative coverage" aria-valuemin={0} aria-valuemax={100} aria-valuenow={coverage.percent ?? 0}><span style={{ width: `${coverage.percent ?? 0}%` }}/></span>
    </div>
    <div className="grid min-w-0 gap-3">
      {examples.length
        ? <ul className="lesson-grid" aria-label={`First ${examples.length} of ${tier.label}`}>{examples.map(({ entry }) => <li key={entry.id}><CharacterSmallCard entry={entry} kind={kind} rankSource="written"/></li>)}</ul>
        : <p className="library-note">{catalogVersion ? 'No ranked records in this range.' : 'Loading examples…'}</p>}
      <Button asChild variant="link" className="h-auto justify-start whitespace-normal px-0"><Link to="/characters" search={roadLibrarySearch(kind, tier.min, tier.max)}>Browse all {(tier.max - tier.min + 1).toLocaleString('en-US')}<ArrowRight aria-hidden="true"/></Link></Button>
    </div>
  </section>;
}
