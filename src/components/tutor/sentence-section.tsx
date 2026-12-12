import { type ReactNode } from 'react';
import { Quote } from 'lucide-react';
import { LessonHintsProvider, useLessonHints } from './lesson-hints';
import { useWorkspace } from './workspace';
import { ExampleSection } from './example-tabs';
import { ExpandableCharacterGrid } from './expandable-character-grid';
import { exampleSearchText } from '@/lib/example-search';
/**
 * The shared "In a phrase" section of word and character detail cards.
 *
 * Inputs: `hanzi` — the exact written form searched; `children` — the
 * recorded examples, or nothing. With no recorded example the section still shows
 * (tab/label + absent note). The shared examples drawer owns the tab heading;
 * all recorded examples remain in the bounded Show all scroller. The external
 * search ("Web search") sits in the card's action row (DetailRecordActions),
 * beside Trace/Recall/Bookmark, as a plain new-window link.
 */
export function SentenceSection({ hanzi, children, count }: { hanzi: string; children?: ReactNode; count?: number | undefined }) {
  const hasExamples = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return <ExampleSection id="phrase" label="In a phrase" icon={Quote} count={count} className="glyph-usage-section sentence-section">
    {hasExamples ? <SentenceHints backLabel={hanzi}>{children}</SentenceHints> : <p className="library-note">No recorded example phrase yet.</p>}
  </ExampleSection>;
}

/**
 * Header line inside one small example card: the record's own identity label, then its
 * recorded topic, joined by a middle dot.
 *
 * Inputs: `identity` — the already-rendered label for that record (the HSK level/ID pill for
 * a phrase, the frequency rank for an idiom); `topic` — the primary recorded subtopic label,
 * or null when the record has none; `link` — the card's shared top-right detail arrow
 * (`.detail-arrow-link`), rendered at the far right of the same row. With none of the three,
 * nothing renders, so a card never grows an empty header row, and the dot only appears
 * between two parts that both exist.
 */
export function ExampleCardMeta({ identity, topic, link }: { identity?: ReactNode; topic?: string | null; link?: ReactNode }) {
  if (!identity && !topic && !link) return null;
  return <div className="example-card-meta">
    {identity}
    {topic && <span className="example-card-topic">{identity ? <span aria-hidden="true">· </span> : null}{topic}</span>}
    {link}
  </div>;
}

/**
 * Source-ordered phrase examples, using the same expansion, border and bounded
 * scrollbar as character/word grids. A single column preserves sentence layout.
 */
export function MoreExamples({ examples, initialCount = 2 }: { examples: ReactNode[]; initialCount?: number }) {
  return <ExpandableCharacterGrid cards={examples} searchTexts={examples.map(exampleSearchText)} initialCount={initialCount} revealStep={50} layout="list" label="All phrase examples"/>;
}

/**
 * Detail-card headings, sentences and example grids get the same quick-card popups as the
 * Glyphs/Vocabulary grids (governed by the remembered `gridHints` "Glyph quick cards"
 * switch, absent = off), shared with lessons. Inside a
 * lesson (a provider already above) nothing is added, so there is never a second popup.
 * Word/phrase detail cards wrap their whole content in it (word-card.tsx) so the heading's
 * characters and the sentences share that one popup.
 */
export function SentenceHints({ backLabel, children }: { backLabel: string; children: ReactNode }) {
  const parent = useLessonHints();
  const { preferences } = useWorkspace();
  if (parent) return <>{children}</>;
  return <LessonHintsProvider enabled={preferences.gridHints === true} backLabel={backLabel}>{children}</LessonHintsProvider>;
}
