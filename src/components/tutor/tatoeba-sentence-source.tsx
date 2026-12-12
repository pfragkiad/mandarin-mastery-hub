import type { CharacterTatoebaExample } from '@/lib/character-tatoeba-examples';
import { SourceInfo } from './source-info';

/** Whether this sentence has anything a learner needs to read about it: it was shortened
 *  or reworded from its original, or it carries a usage warning. */
export function tatoebaSentenceHasNote(example: CharacterTatoebaExample): boolean {
  const { editorial, review } = example;
  return editorial.chineseChanged || editorial.englishChanged || Boolean(editorial.excerpt)
    || (example.display.marker === 'warning_triangle' && Boolean(review.notes));
}

/** Learner note for one displayed example sentence, in plain words: the original wording
 * when ours was shortened or edited, and the usage note on warning cases (those flag
 * learner-meaningful issues, e.g. a lost negative sense, so the marker keeps its warning
 * triangle). Sentence numbers, contributor names and licence terms are credits, not study
 * help: they live in Preferences -> License information (owner 2026-12-12), and internal
 * review process (rounds, reviewers, ratings, Pass-case notes) is never exposed.
 * Renders nothing when there is no such note; callers check tatoebaSentenceHasNote first
 * so no empty accessory slot is reserved.
 */
export function TatoebaSentenceSource({ example }: { example: CharacterTatoebaExample }) {
  if (!tatoebaSentenceHasNote(example)) return null;
  const { source, review, editorial } = example;
  const warning = example.display.marker === 'warning_triangle';
  return <span className="sentence-source-marker">
    <SourceInfo inline className="detail-footnote" variant={warning ? 'warning' : 'info'} label={warning ? 'Usage note' : 'About this sentence'}>
      {editorial.excerpt && <>Shortened from a longer sentence.<br/></>}
      {editorial.chineseChanged && <>{editorial.excerpt ? 'Full sentence' : 'Original sentence'}: <span lang="zh-CN">{source.chinese.text}</span><br/></>}
      {editorial.englishChanged && <>Original translation: {source.english.text}<br/></>}
      {warning && review.notes && <>Note: {review.notes}</>}
    </SourceInfo>
  </span>;
}
