import { useEffect, useState } from 'react';
import { characterWords } from '@/lib/glyph-usage';
import { idiomsForCharacter, loadIdioms } from '@/lib/idioms';
import { sectionIcons } from '@/lib/section-icons';
import { CardSourceAction, CardSourceUnavailable, type CardSourceDestination } from './record-card-footer';
import { useWorkspace } from './workspace';

/** Character-card word availability uses the exact same bank and matching rule as
 * its In a word section. Loading is not evidence of absence. Shared by Grid/List. */
export function CharacterWordIndicator({ hanzi, destination }: { hanzi: string; destination: CardSourceDestination }) {
  const { items, preferences, vocabularyReady = true, ensureVocabulary } = useWorkspace();
  useEffect(() => { ensureVocabulary?.(); }, [ensureVocabulary]);
  const Icon = sectionIcons.Words;
  if (!vocabularyReady) return null;
  return characterWords(hanzi, items, preferences.includeTraditional).length
    ? <CardSourceAction destination={destination} label={`Open words for ${hanzi}`}><Icon className="catalog-source-icon" aria-hidden="true"/></CardSourceAction>
    : <CardSourceUnavailable label={`No words recorded for ${hanzi}`} text="In a word"><Icon className="catalog-source-icon" aria-hidden="true"/></CardSourceUnavailable>;
}

/** Whole written-form idiom membership, never individual-character or semantic
 * matching. The lazy shared source also supplies the linked detail section. */
export function WrittenFormIdiomIndicator({ hanzi, script, destination }: { hanzi: string; script?: string | undefined; destination: CardSourceDestination }) {
  const [available, setAvailable] = useState<{ key: string; has: boolean } | null>(null);
  const key = `${hanzi}|${script ?? ''}`;
  useEffect(() => {
    let live = true;
    void loadIdioms().then(({ words }) => {
      if (live) setAvailable({ key, has: idiomsForCharacter(words, hanzi, script, 1).length > 0 });
    }).catch(() => { /* Unavailable source is not confirmed absence. */ });
    return () => { live = false; };
  }, [hanzi, script, key]);
  const Icon = sectionIcons.Idioms;
  if (available?.key !== key) return null;
  return available.has
    ? <CardSourceAction destination={destination} label={`Open idioms for ${hanzi}`}><Icon className="catalog-source-icon" aria-hidden="true"/></CardSourceAction>
    : <CardSourceUnavailable label={`No idioms recorded for ${hanzi}`} text="In an idiom"><Icon className="catalog-source-icon" aria-hidden="true"/></CardSourceUnavailable>;
}