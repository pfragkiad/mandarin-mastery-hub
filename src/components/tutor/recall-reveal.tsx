import { useEffect, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

const REVEAL_REQUEST = 'tutor:confirm-recall-reveal';

/** The heading and writer live in separate parts of the same card. Only its visible,
 * locked writer accepts a confirmed request, so mounted sibling characters stay hidden. */
export function requestRecallReveal(cardKey: string) {
  window.dispatchEvent(new CustomEvent(REVEAL_REQUEST, { detail: cardKey }));
}

export function useRecallRevealRequest(cardKey: string, active: boolean, onReveal: () => void) {
  useEffect(() => {
    if (!active) return;
    const receive = (event: Event) => {
      if (event instanceof CustomEvent && event.detail === cardKey) onReveal();
    };
    window.addEventListener(REVEAL_REQUEST, receive);
    return () => window.removeEventListener(REVEAL_REQUEST, receive);
  }, [cardKey, active, onReveal]);
}

/** The heading's confirmation asks for the character currently practised, so it belongs to that
 * character alone: once it is finished or revealed, the headword keeps no dead reveal target. */
export function recallHeroNeedsReveal(recall: boolean, revealed: string, selected: string): boolean {
  return recall && !revealed.includes(selected);
}

/** Transparent hit target over a blurred heading or hidden picture. The existing alert
 * dialog keeps Cancel focused and never exposes the answer before confirmation. */
export function RecallRevealTarget({ children, onReveal, multiCharacter = false }: { children: ReactNode; onReveal: () => void; multiCharacter?: boolean }) {
  return <span className="recall-reveal-target">
    {children}
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant="ghost" className="recall-reveal-hit" aria-label="Reveal selected character" title="Reveal selected character" onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}/></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Reveal this character?</AlertDialogTitle><AlertDialogDescription>This shows the selected character and unlocks its details.{multiCharacter && ' Other characters stay hidden.'}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={onReveal}>Reveal</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </span>;
}