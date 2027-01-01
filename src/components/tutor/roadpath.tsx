import { useMemo } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, BookText, Flag, Library } from 'lucide-react';
import { useWorkspace } from './workspace';
import { OverviewGames } from './overview-games';
import { HANZI_GAMES } from './game-catalog';
import { SoundBridge, WordBridge } from './roadpath-bridges';
import { GlyphChip, type GlyphChipSearch } from './roadpath-chip';
import { libraryEntries } from '@/lib/character-library';
import { libraryDestinations } from '@/lib/syllable-characters';
import { sectionIcons } from '@/lib/section-icons';
import { formatUsagePercentage } from '@/lib/usage-frequency';
import { ROAD_COVERAGE_UNIT, ROAD_STAGES, roadCoverage, roadDrawingSearch, roadExamples, roadFlashcardSearch, roadLibrarySearch, type RoadKind, type RoadStage, type RoadTier } from '@/lib/roadpath';
import { ROAD_SOUND_DEFAULT_TONE, ROAD_SOUND_PARTS, ROAD_WORD_SEEDS, type RoadpathSearch } from '@/lib/roadpath-search';

/** Example glyphs listed per tier: one row of chips on a wide page. */
const TIER_EXAMPLES = 10;

/** Existing identity inks also distinguish each stage's numeric prose; source wording stays intact. */
const ROAD_COUNT_INK = { Radicals: 'text-(--hsk-id)', Components: 'text-(--component-card-ink)', Characters: 'text-primary' } as const;
function roadNumberText(text: string, kind: RoadKind) {
  return text.split(/(\d[\d,]*(?:\s+(?:historical Kangxi radicals|recurring components|radicals|components|characters))?)/gi)
    .map((part, index) => index % 2 ? <strong key={index} className={ROAD_COUNT_INK[kind]}>{part}</strong> : part);
}

/**
 * Roadpath: the second start page (/roadpath, opened from Start's hero). It lays the library out
 * as five milestones — 100 radicals, 300 components, 1,000 characters, 500 components and
 * 2,000 characters —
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
  const foundationCoverage = useCoverage('Characters', 1000);
  const masteryCoverage = useCoverage('Characters', 2000);
  return <div className="page-enter roadpath-page">
    <header className="roadpath-hero">
      <Link to="/" className="roadpath-back"><ArrowLeft aria-hidden="true"/>Start</Link>
      <div className="eyebrow">ROADPATH</div>
      <h1>The mastery path</h1>
      <p>Our library contains over <strong className="text-primary">10,000 characters</strong>, roughly <strong className="text-(--component-card-ink)">2,000 components</strong> (including graphical forms), and <strong className="text-(--hsk-id)">214 Kangxi radicals</strong>. Many characters and components are rare, so you do not need to learn them all to start reading: the most frequent provide a useful foundation. Understanding words and context matters too.</p>
      <p>Build a foundation with <strong className="text-(--hsk-id)">100 radicals</strong>, <strong className="text-(--component-card-ink)">300 components</strong> and <strong className="text-primary">1,000 characters</strong>. Those characters account for {foundationCoverage.percent === null ? '—' : `about ${foundationCoverage.text}`} of character occurrences in the Jun Da written corpus. Then add <strong className="text-(--component-card-ink)">200 components</strong> and <strong className="text-primary">1,000 characters</strong> to reach <strong className="text-(--component-card-ink)">500 components</strong> and <strong className="text-primary">2,000 characters</strong> in total; the top 2,000 characters account for {masteryCoverage.percent === null ? '—' : `about ${masteryCoverage.text}`} of the same corpus.</p>
    </header>

    <MilestoneLadder/>

    <section className="roadpath-bridges" aria-labelledby="roadpath-bridges-title">
      <div className="eyebrow" id="roadpath-bridges-title">TWO BRIDGES ACROSS EVERY STAGE</div>
      <div className="roadpath-bridge-grid">
        <SoundBridge tone={tone} part={part} onTone={next => onSearch({ ...search, tone: next })} onPart={next => onSearch({ ...search, part: next })}/>
        <WordBridge seed={seed} onSeed={next => onSearch({ ...search, seed: next })}/>
      </div>
    </section>

    <section className="roadpath-stages" aria-labelledby="roadpath-stages-title">
      <div className="eyebrow" id="roadpath-stages-title">STAGE BY STAGE</div>
      {ROAD_STAGES.map(stage => <StageSection key={stage.number} stage={stage}/>)}
      <p className="roadpath-source">Coverage is the recorded cumulative share at each rank, from the Jun Da Modern Chinese character frequency list. Radical and component figures are estimates derived from those character frequencies; component exposure is the share of weighted known-leaf occurrences, not character corpus coverage. The three scales are not comparable with one another. Sources and licences: <Link to="/preferences">Preferences</Link>.</p>
    </section>

    <section className="roadpath-curriculum" aria-labelledby="roadpath-curriculum-title">
      <div className="eyebrow" id="roadpath-curriculum-title">CURRICULUM &amp; GAMES</div>
      <p>Deliberate practice for whichever milestone you are working on.</p>
      <Link to="/lessons" className="roadpath-lessons">
        <span className="roadpath-lessons-icon" aria-hidden="true"><BookText/></span>
        <span className="roadpath-lessons-text"><strong>Lessons</strong><span>Guided lessons by course and topic, with examples and self-check questions.</span></span>
        <ArrowRight aria-hidden="true"/>
      </Link>
    </section>
    {/* The same five games, names and previews as Start (game-catalog.tsx). */}
    <OverviewGames/>
  </div>;
}

/** The stage's own rank range; the B stages start after their foundation milestones. */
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
 * The milestone ladder groups foundation and mastery milestones in learning order. Each card
 * opens Glyphs from rank 1 to its cumulative goal; its bar is the recorded share at that rank.
 */
function MilestoneLadder() {
  return <section className="roadpath-ladder" aria-labelledby="roadpath-ladder-title">
    <div className="eyebrow" id="roadpath-ladder-title">THE MILESTONE LADDER</div>
    {(['Foundation', 'Mastery & fluency'] as const).map((phase, index) => <div key={phase} className="roadpath-ladder-phase">
      <h3>{phase}</h3>
      <ol className="roadpath-ladder-list" start={index === 0 ? 1 : 4}>{ROAD_STAGES.filter(stage => stage.phase === phase).map(stage => <li key={stage.number}><MilestoneCard stage={stage}/></li>)}</ol>
    </div>)}
  </section>;
}

function MilestoneCard({ stage }: { stage: RoadStage }) {
  const coverage = useCoverage(stage.kind, stage.goal);
  const Icon = sectionIcons[stage.kind];
  const count = stage.goal.toLocaleString('en-US');
  const additional = stage.phase === 'Mastery & fluency'
    ? (stage.goal - stageRange(stage).min + 1).toLocaleString('en-US')
    : null;
  return <Link to="/characters" search={roadLibrarySearch(stage.kind, 1, stage.goal)} className="roadpath-milestone"
    title={`Open ${stage.unit} ranked 1–${count} in Glyphs`} aria-label={`Stage ${stage.number}, ${stage.title}: ${additional ? `${additional} additional ${stage.unit}, ${count} total; ` : ''}open ${stage.unit} ranked 1 to ${count} in Glyphs`}>
    <span className="roadpath-milestone-stage"><span className="roadpath-milestone-number">{stage.number}</span>Stage {stage.number}</span>
    <span className={`roadpath-milestone-count ${ROAD_COUNT_INK[stage.kind]}`}><strong>{additional ? `+${additional}` : count}</strong><span><Icon aria-hidden="true"/>{stage.unit}</span></span>
    <span className="roadpath-milestone-title">{stage.title}</span>
    <span className="roadpath-milestone-summary">{roadNumberText(stage.summary, stage.kind)}</span>
    <span className="roadpath-milestone-coverage">
      <span className="roadpath-meter" aria-hidden="true"><span style={{ width: `${coverage.percent ?? 0}%` }}/></span>
      <span className="roadpath-milestone-figure"><strong>{coverage.text}</strong> {ROAD_COVERAGE_UNIT[stage.kind]}</span>
    </span>
    <span className="roadpath-milestone-open">Open in Glyphs<ArrowRight aria-hidden="true"/></span>
  </Link>;
}

/**
 * One stage of the detailed breakdown: its tiers (each with recorded coverage, example glyphs
 * and a Browse link), the milestone it reaches, and the stage's range in Glyphs and the two
 * Hanzi games. Input: the stage definition. State: none.
 */
function StageSection({ stage }: { stage: RoadStage }) {
  const { preferences, catalogVersion } = useWorkspace();
  const includeTraditional = preferences.includeTraditional;
  // Exact record ID plus its grid page for every visible record of this library, built once.
  // catalogVersion: libraryEntries is a new list once the catalogue lands.
  const destinations = useMemo(() => libraryDestinations(catalogVersion ? libraryEntries(stage.kind) : [], stage.kind, includeTraditional), [stage.kind, includeTraditional, catalogVersion]);
  const range = stageRange(stage);
  const flashcards = HANZI_GAMES.find(game => game.key === 'flashcards');
  const drawing = HANZI_GAMES.find(game => game.key === 'drawing');
  return <article className="roadpath-stage" id={stageAnchor(stage)} aria-labelledby={`${stageAnchor(stage)}-title`}>
    <header className="roadpath-stage-head">
      <span className="roadpath-stage-number" aria-hidden="true">{stage.number}</span>
      <div>
        <div className="roadpath-stage-range">Stage {stage.number} · {stage.range} · {stage.phase}</div>
        <h2 id={`${stageAnchor(stage)}-title`}>{stage.title}</h2>
        <p>{roadNumberText(stage.intro, stage.kind)}</p>
      </div>
    </header>
    <div className="roadpath-tiers">{stage.tiers.map(tier => <TierRow key={tier.label} kind={stage.kind} tier={tier} destinations={destinations}/>)}</div>
    <div className="roadpath-stage-foot">
      <p className="roadpath-stage-milestone"><Flag aria-hidden="true"/><span><strong>The milestone.</strong> {roadNumberText(stage.milestone, stage.kind)}</span></p>
      <div className="roadpath-stage-actions" role="group" aria-label={`Study stage ${stage.number}`}>
        <Link to="/characters" search={roadLibrarySearch(stage.kind, range.min, range.max)} className="roadpath-action is-primary"><Library aria-hidden="true"/>Browse this stage</Link>
        {flashcards && <Link to="/flashcards" search={roadFlashcardSearch(stage.kind, range.min, range.max)} className="roadpath-action"><flashcards.icon aria-hidden="true"/>{flashcards.label}</Link>}
        {drawing && <Link to="/drawing" search={roadDrawingSearch(stage.kind, range.min, range.max)} className="roadpath-action"><drawing.icon aria-hidden="true"/>{drawing.label}</Link>}
      </div>
    </div>
  </article>;
}

function TierRow({ kind, tier, destinations }: { kind: RoadKind; tier: RoadTier; destinations: Map<string, GlyphChipSearch> }) {
  const { preferences, catalogVersion } = useWorkspace();
  const includeTraditional = preferences.includeTraditional;
  const coverage = useCoverage(kind, tier.max);
  // catalogVersion re-reads the ranks when they land.
  const examples = useMemo(() => catalogVersion ? roadExamples(kind, tier.min, tier.max, includeTraditional, TIER_EXAMPLES) : [], [kind, tier.min, tier.max, includeTraditional, catalogVersion]);
  return <section className="roadpath-tier" aria-label={tier.label}>
    <div className="roadpath-tier-head">
      <h3>{tier.label}</h3>
      <p>{tier.note}</p>
      <p className="roadpath-tier-coverage"><strong>{coverage.text}</strong> {ROAD_COVERAGE_UNIT[kind]}{tier.min > 1 ? ', counted from rank 1' : ''}</p>
      <span className="roadpath-meter" aria-hidden="true"><span style={{ width: `${coverage.percent ?? 0}%` }}/></span>
    </div>
    <div className="roadpath-tier-body">
      {examples.length
        ? <ul className="roadpath-chips" aria-label={`First ${examples.length} of ${tier.label}`}>{examples.map(({ entry, rank }) => <li key={entry.id}><GlyphChip entry={entry} kind={kind} search={destinations.get(entry.id) ?? { tab: kind, id: entry.id }} caption={`#${rank.toLocaleString('en-US')}`}/></li>)}</ul>
        : <p className="library-note">{catalogVersion ? 'No ranked records in this range.' : 'Loading examples…'}</p>}
      <Link to="/characters" search={roadLibrarySearch(kind, tier.min, tier.max)} className="roadpath-tier-link">Browse all {(tier.max - tier.min + 1).toLocaleString('en-US')}<ArrowRight aria-hidden="true"/></Link>
    </div>
  </section>;
}
