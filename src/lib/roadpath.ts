/**
 * The mastery path shown on /roadpath (components/tutor/roadpath.tsx).
 *
 * Only the stage wording lives here. Every number and glyph the page shows is read from the
 * recorded data at render time and fails closed when it is missing:
 *  - coverage comes from usage-order.json's recorded cumulative share at a rank-group boundary
 *    (never recomputed from catalogue subsets, never a hard-coded percentage);
 *  - examples are the first records of a tier in recorded rank order, each an exact library record;
 *  - library and game links carry the tier as an explicit inclusive rank range.
 *
 * The three kinds measure different things and are never compared or merged: character corpus
 * coverage, weighted component exposure, and corpus tokens assigned to a Kangxi family. Those
 * figures exist for the Written (Jun Da) list only, so Characters links pin `rank: 'written'`
 * and stay in step with the figure beside them whatever the learner's default source is.
 */
import { filterLibrary, libraryEntries, type LibraryEntry } from './character-library';
import { isPrimaryReading, primaryReading } from './catalog-store';
import { characterWords, glyphParentCharacters } from './glyph-usage';
import type { Word } from './mandarin';
import { toneMark, type Tone } from './pinyin-guide';
import { formatRankRange } from './rank-range';
import { syllableCharacters } from './syllable-characters';
import { scopeFor, usageGroups, usageOrder, usageRank } from './usage-frequency';
import { groupVocabularyWords } from './vocabulary-groups';

export type RoadKind = 'Radicals' | 'Components' | 'Characters';
export type RoadTier = { min: number; max: number; label: string; note: string };
export type RoadStage = {
  number: '1' | '2A' | '3A' | '2B' | '3B';
  phase: 'Foundation' | 'Mastery & fluency';
  kind: RoadKind;
  /** The milestone ladder counts from rank 1 to this rank. */
  goal: number;
  title: string;
  /** What the ladder card counts: "100 Radicals". */
  unit: string;
  range: string;
  summary: string;
  intro: string;
  milestone: string;
  tiers: readonly RoadTier[];
};

export const ROAD_STAGES: readonly RoadStage[] = [
  {
    number: '1', phase: 'Foundation', kind: 'Radicals', goal: 100, title: 'The Semantic Anchors', unit: 'Radicals', range: 'Radicals 1–100',
    summary: 'The core semantic roots that file almost every character you will read.',
    intro: 'Out of the 214 historical Kangxi radicals, usage follows an extreme power law: a few families carry most of the text.',
    milestone: 'Once you know the top 100 radicals, practically no character looks like an alien shape anymore: every character reveals its semantic domain (liquid, action, emotion, plant, body part).',
    tiers: [
      { min: 1, max: 25, label: 'Radicals 1–25', note: 'The heaviest anchors: person, mouth, hand, water, tree, heart, speech, woman.' },
      { min: 26, max: 100, label: 'Radicals 26–100', note: 'The rest of the everyday semantic map.' },
    ],
  },
  {
    number: '2A', phase: 'Foundation', kind: 'Components', goal: 300, title: 'The Building Blocks', unit: 'Components', range: 'Components 1–300',
    summary: 'Start recognizing the most frequently encountered building blocks.',
    intro: 'Characters contain recurring modular units, including visual and phonetic components.',
    milestone: 'The first 300 components give you a foundation for recognizing recurring parts of characters.',
    tiers: [
      { min: 1, max: 100, label: 'Components 1–100', note: 'The heavy lifters that appear in hundreds of glyphs.' },
      { min: 101, max: 300, label: 'Components 101–300', note: 'More recurring components, including phonetic indicators and structural frames.' },
    ],
  },
  {
    number: '3A', phase: 'Foundation', kind: 'Characters', goal: 1000, title: 'The Functional Skeleton', unit: 'Characters', range: 'Characters 1–1,000',
    summary: 'The Pareto threshold: the characters that carry daily written Chinese.',
    intro: 'This is the single most critical inflection point in learning Chinese.',
    milestone: 'You can read street signs, menus, text messages and social media without a dictionary.',
    tiers: [
      { min: 1, max: 100, label: 'Tier 1 · Rank 1–100', note: 'Grammatical particles, pronouns and core verbs.' },
      { min: 101, max: 500, label: 'Tier 2 · Rank 101–500', note: 'Primary sensory and everyday concepts.' },
      { min: 501, max: 1000, label: 'Tier 3 · Rank 501–1,000', note: 'Social, economic and practical terms.' },
    ],
  },
  {
    number: '2B', phase: 'Mastery & fluency', kind: 'Components', goal: 500, title: 'The Extended Building Blocks', unit: 'Components', range: 'Components 301–500',
    summary: 'Add 200 recurring components to reach 500 in total.',
    intro: 'Build on the first 300 components with further phonetic indicators and structural frames.',
    milestone: 'At 500 components, you can recognize more recurring parts across the script; less frequent components remain to be learned.',
    tiers: [
      { min: 301, max: 500, label: 'Components 301–500', note: 'Extend the foundation with more recurring components.' },
    ],
  },
  {
    number: '3B', phase: 'Mastery & fluency', kind: 'Characters', goal: 2000, title: 'The Fluency Horizon', unit: 'Characters', range: 'Characters 1,001–2,000',
    summary: 'Add 1,000 characters to reach 2,000 in total for reading modern text, literature and news.',
    intro: 'The second thousand turns functional reading into fluent reading.',
    milestone: 'At 2,000 characters you can read modern novels, newspapers and professional articles with fluid speed.',
    tiers: [
      { min: 1001, max: 2000, label: 'Rank 1,001–2,000', note: 'Nuanced verbs, abstract concepts and specialized vocabulary.' },
    ],
  },
];

/** What a kind's recorded cumulative share counts, worded so the three are never read as one scale. */
export const ROAD_COVERAGE_UNIT: Record<RoadKind, string> = {
  Radicals: 'of running text is written with characters filed under these radicals',
  Components: 'of weighted known-leaf component exposure',
  Characters: 'of running text',
};

/** Glyphs library search for one inclusive rank range of a kind. */
export function roadLibrarySearch(kind: RoadKind, min: number, max: number) {
  return { ...(kind === 'Characters' ? { rank: 'written' as const } : { tab: kind }), usage: formatRankRange(min, max) };
}

const FLASHCARD_KIND = { Radicals: 'Ref:Radical', Components: 'Ref:Component', Characters: 'Ref:Character' } as const;
/** Flashcards deck for the same range. */
export function roadFlashcardSearch(kind: RoadKind, min: number, max: number) {
  return { category: FLASHCARD_KIND[kind], usage: formatRankRange(min, max), ...(kind === 'Characters' ? { rank: 'written' as const } : {}) };
}
/** Drawing game pool for the same range. */
export function roadDrawingSearch(kind: RoadKind, min: number, max: number) {
  return { kind, usage: formatRankRange(min, max), ...(kind === 'Characters' ? { rank: 'written' as const } : {}) };
}

/** Recorded cumulative share (0–100) of ranks 1..max. Null until the rank tables load, and for
 *  any rank that is not a recorded group boundary: nothing is interpolated. */
export function roadCoverage(kind: RoadKind, max: number, includeTraditional: boolean): number | null {
  const group = usageGroups(kind).find(candidate => candidate.max === max);
  const recorded = usageOrder.data?.scopes[scopeFor(includeTraditional)]?.groupCumulative;
  const table = kind === 'Characters' ? recorded?.characters : kind === 'Components' ? recorded?.components : recorded?.radicals;
  const percent = group ? table?.[group.value] : undefined;
  return typeof percent === 'number' ? percent : null;
}

export type RoadExample = { entry: LibraryEntry; rank: number };
/** The first `limit` records of a rank range, most used first. Empty until ranks load. */
export function roadExamples(kind: RoadKind, min: number, max: number, includeTraditional: boolean, limit: number): RoadExample[] {
  if (!usageOrder.data) return [];
  return filterLibrary(libraryEntries(kind), '', '', false, includeTraditional, formatRankRange(min, max)).slice(0, limit).flatMap(entry => {
    const rank = usageRank(entry, kind, includeTraditional);
    return rank === null ? [] : [{ entry, rank }];
  });
}

/* ---- Sound bridge (choices and their URL values: roadpath-search.ts) ---- */

/** The spotlight's syllable; its four tones are the toggle. */
export const ROAD_SOUND_BASE = 'shi';

/** Characters recorded with exactly this syllable and tone, most used first. As on the Sound
 *  chart, a character whose designated primary reading is a different sound is left out (the
 *  chart lists it under "Secondary entries"), so every glyph shown is mainly read this way. */
export function roadHomophones(base: string, tone: Tone, includeTraditional: boolean, limit: number): LibraryEntry[] {
  if (!usageOrder.data) return [];
  const reading = toneMark(base, tone).normalize('NFC');
  return syllableCharacters(libraryEntries('Characters'), base, tone, includeTraditional)
    .filter(entry => primaryReading(entry.hanzi) === undefined || isPrimaryReading(entry.hanzi, reading))
    .slice(0, limit);
}

/** Characters whose recorded structure contains `part`, most used first, led by the part's own
 *  Characters record. This is graphical containment only: it says nothing about which part a
 *  source names as the sound part, so the page words it as a comparison, never as etymology. */
export function roadSharedPart(part: string, includeTraditional: boolean, limit: number): { head: LibraryEntry; members: LibraryEntry[] } | null {
  if (!usageOrder.data) return null;
  const characters = libraryEntries('Characters');
  const head = characters.find(entry => entry.hanzi === part);
  if (!head) return null;
  return { head, members: glyphParentCharacters(head, 'Components', characters, includeTraditional).slice(0, limit) };
}

/* ---- Word bridge ---- */

/** Recorded multi-character words containing the seed character: earliest HSK level first,
 *  unlevelled last, recorded order within a level. Exact headwords only (characterWords). */
export function roadCompounds(seed: string, items: Word[], includeTraditional: boolean, limit: number): Word[] {
  const level = (word: Word) => word.entry?.hskLevel ?? Infinity;
  return characterWords(seed, groupVocabularyWords(items), includeTraditional)
    .filter(word => Array.from(word.hanzi).length > 1)
    .map((word, index) => ({ word, index }))
    .sort((a, b) => (level(a.word) === level(b.word) ? a.index - b.index : level(a.word) < level(b.word) ? -1 : 1))
    .slice(0, limit)
    .map(item => item.word);
}
