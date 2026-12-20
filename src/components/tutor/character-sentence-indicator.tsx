import { useEffect, useState } from 'react';
import { Quote } from 'lucide-react';
import { loadCharacterSentenceAvailability } from '@/lib/character-tatoeba-examples';
import { CardSourceAction, CardSourceUnavailable, type CardSourceDestination } from './record-card-footer';

/** Exact-card sentence availability from a small lazy index. Sentence bodies and
 * review details load only when a character detail card needs the fallback.
 * With `unavailableLabel` the card keeps the slot and crosses the quote out once the index
 * has answered "no phrases"; nothing shows while the lookup is still running.
 */
export function CharacterSentenceIndicator({ recordId, destination, hanzi, unavailableLabel }: { recordId: string; destination?: CardSourceDestination; hanzi?: string; unavailableLabel?: string | undefined }) {
  const [loaded, setLoaded] = useState<{ recordId: string; available: boolean } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadCharacterSentenceAvailability(recordId).then(available => {
      if (!cancelled) setLoaded({ recordId, available });
    });
    return () => { cancelled = true; };
  }, [recordId]);
  if (loaded?.recordId !== recordId) return null;
  return loaded.available
    ? destination ? <CardSourceAction destination={destination} label={`Open phrases for ${hanzi ?? recordId}`}><Quote className="catalog-source-icon" aria-hidden="true"/></CardSourceAction> : <span title="In a phrase available"><Quote className="catalog-source-icon" aria-label="In a phrase available"/></span>
    : unavailableLabel ? <CardSourceUnavailable label={unavailableLabel} text="Phrases"><Quote className="catalog-source-icon" aria-hidden="true"/></CardSourceUnavailable> : null;
}
