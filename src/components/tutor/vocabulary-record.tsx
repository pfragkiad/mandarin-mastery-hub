import { useEffect, useState, type ReactNode } from 'react';
import { loadVocabularyRecords, type Word } from '@/lib/mandarin';
import { useWorkspace } from './workspace';
import { GridCardPlaceholder } from './section-placeholder';
import { Button } from '@/components/ui/button';
import { groupVocabularyWords, vocabularyPrimaryId } from '@/lib/vocabulary-groups';

const indexes = new WeakMap<Word[], Map<string, Word>>();
/** Index once per stable workspace list, rather than scanning the library per card. */
function fullRecord(items: Word[], id: string): Word | undefined {
  let index = indexes.get(items);
  if (!index) { index = new Map(groupVocabularyWords(items).filter(word => !word.browseOnly).map(word => [word.id, word])); indexes.set(items, index); }
  // Retained source IDs open the reviewed card after hydration, just as library links do.
  return index.get(vocabularyPrimaryId(id));
}

/** Protect every card surface (including Start, guests and small cards) from
 * rendering a filter-only descriptor. Inputs retain the exact ID; pending/error
 * state is local and full records arrive through the shared workspace cache. */
export function VocabularyRecord({ word, children }: { word: Word | null; children: (word: Word | null) => ReactNode }) {
  const { items, ensureVocabularyRecords } = useWorkspace();
  const pending = Boolean(word?.browseOnly);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const resolved = word?.browseOnly ? fullRecord(items, word.id) : word;
  useEffect(() => {
    if (!pending || !word) return;
    let active = true;
    setFailed(false);
    ensureVocabularyRecords?.([word.id]);
    loadVocabularyRecords([word.id]).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [word?.id, pending, retry, ensureVocabularyRecords]);
  if (pending && !resolved) return failed
    ? <p role="status">Could not load this record. <Button variant="ghost" onClick={() => setRetry(value => value + 1)}>Try again</Button></p>
    : <GridCardPlaceholder/>;
  return children(resolved ?? null);
}
