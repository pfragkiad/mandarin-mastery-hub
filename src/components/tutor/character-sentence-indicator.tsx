import { useEffect, useState } from 'react';
import { Quote } from 'lucide-react';
import { loadCharacterSentenceAvailability } from '@/lib/character-tatoeba-examples';
import { CardSourceAction, type CardSourceDestination } from './record-card-footer';

/** Exact-card sentence availability from a small lazy index. Sentence bodies and
 * review details load only when a character detail card needs the fallback.
 */
export function CharacterSentenceIndicator({ recordId, destination, hanzi }: { recordId: string; destination?: CardSourceDestination; hanzi?: string }) {
  const [loaded, setLoaded] = useState<{ recordId: string; available: boolean } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadCharacterSentenceAvailability(recordId).then(available => {
      if (!cancelled) setLoaded({ recordId, available });
    });
    return () => { cancelled = true; };
  }, [recordId]);
  return loaded?.recordId === recordId && loaded.available
    ? destination ? <CardSourceAction destination={destination} label={`Open phrases for ${hanzi ?? recordId}`}><Quote className="catalog-source-icon" aria-hidden="true"/></CardSourceAction> : <span title="In a phrase available"><Quote className="catalog-source-icon" aria-label="In a phrase available"/></span>
    : null;
}
