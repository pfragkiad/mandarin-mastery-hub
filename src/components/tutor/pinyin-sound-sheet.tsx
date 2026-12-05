// Floating home of the Sound chart's selected-syllable card: the same modal,
// top-anchored window as the Glyphs/Vocabulary details (shared .detail-sheet styles), so
// the card's top edge never moves when a tone adds or removes its "In a character" list —
// only its bottom grows, and the body scrolls on its own.
// Inputs: `open`, the syllable `title`, the card's Back step (`back`, from soundTrail) with
// `onBack`, the card's whole live back chain (`steps`, newest first, from backTrailSteps) with
// `onJump` (a dropdown beside Back lets the learner jump straight to any earlier step, exactly
// as in the shared details window), the syllable's `position`/`total` among the cards the grid
// currently shows
// (position < 0 hides the arrows), `onPrevious`/`onNext`, `onClose` and `onClosed` (runs
// after the window has gone so the chart can focus the syllable's grid card).
// Left/Right keys step like the arrow buttons, except inside editable controls or with
// modifier keys, exactly like DetailSheet.
import { useEffect, useRef, type ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogPortal, DialogOverlay, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DetailSheetBar, DetailSheetResizeHandle, handleDetailSheetKeyDown, useDetailSheetResize } from './detail-sheet';
import { type TrailStep } from '@/lib/detail-trail';

export function PinyinSoundSheet({ open, title, back, steps, onJump, position, total, previousLabel, nextLabel, onBack, onPrevious, onNext, onClose, onClosed, onLeave, children }: {
  open: boolean; title: string; back?: { label: string; lang?: string | undefined } | undefined;
  /** The live back chain, newest first; the dropdown appears only when it holds more than one step. */
  steps?: TrailStep[] | undefined; onJump?: ((step: TrailStep) => void) | undefined;
  /** Includes quick-card links in React portals, which bypass the example tile's handler. */
  onLeave?: (() => void) | undefined;
  position: number; total: number;
  previousLabel?: string | undefined; nextLabel?: string | undefined;
  onBack: () => void; onPrevious?: (() => void) | undefined; onNext?: (() => void) | undefined; onClose: () => void; onClosed: () => void; children: ReactNode;
}) {
  const resize = useDetailSheetResize();
  const body = useRef<HTMLDivElement>(null);
  // A different syllable starts at the top of the window; tone changes keep the scroll.
  useEffect(() => { body.current?.scrollTo?.({ top: 0 }); }, [title]);
  const inList = position >= 0 && total > 0;
  return <Dialog modal open={open} onOpenChange={value => { if (!value) onClose(); }}>
    <DialogPortal><DialogOverlay/><DialogPrimitive.Content className="detail-sheet pinyin-sound-sheet" ref={resize.sheet}
      style={resize.width === null ? undefined : { ['--detail-sheet-width' as string]: `${resize.width}px` }}
      onCloseAutoFocus={event => { event.preventDefault(); onClosed(); }}
      // A click on the dimmed backdrop closes the window (via onOpenChange);
      // clicks inside portaled popovers or on a toast must not.
      onInteractOutside={event => {
        if (event.target instanceof Element && event.target.closest('[data-radix-popper-content-wrapper], [data-sonner-toaster]')) event.preventDefault();
      }}
      onKeyDown={event => handleDetailSheetKeyDown(event, { open, onPrevious, onNext })}>
      <DialogTitle className="sr-only">{title}</DialogTitle>
      <DialogDescription className="sr-only">Selected sound</DialogDescription>
      <DetailSheetBar back={back} backSteps={steps} backLang="zh-Latn-pinyin" onBack={onBack} onJump={onJump} inList={inList} position={position} total={total} neighbourLabel="syllable" previousLabel={previousLabel} nextLabel={nextLabel} neighbourKind="pinyin" onPrevious={onPrevious} onNext={onNext} closeLabel="Close and show the syllable in the chart" closeTitle="Close" onClose={onClose}/>
      <div ref={body} className="detail-sheet-body" onClickCapture={event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
        if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
        const url = new URL(link.href, window.location.href);
        if (url.origin !== window.location.origin || url.href === window.location.href || !['/characters', '/vocabulary', '/strokes'].includes(url.pathname)) return;
        onLeave?.();
      }}>{children}</div>
      <DetailSheetResizeHandle resize={resize}/>
    </DialogPrimitive.Content></DialogPortal>
  </Dialog>;
}
