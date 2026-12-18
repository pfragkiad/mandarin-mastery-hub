import type { ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogPortal, DialogOverlay, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DetailSheetBar, DetailSheetResizeHandle, useDetailSheetResize } from './detail-sheet';

/** Finder's separate window reuses the record/sound shell, dismissal and resize
 * controls. The caller owns navigation; drawing stays mounted while filters change. */
export function HanziFinderSheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const resize = useDetailSheetResize('tutor-finder-window-width');
  return <Dialog modal open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogPortal><DialogOverlay/><DialogPrimitive.Content ref={resize.sheet} className="detail-sheet finder-sheet"
      style={resize.width === null ? undefined : { ['--detail-sheet-width' as string]: `${resize.width}px` }}
      onInteractOutside={event => event.preventDefault()}>
      <DialogTitle className="sr-only">Hanzi finder</DialogTitle>
      <DialogDescription className="sr-only">Draw a character and browse matching glyphs.</DialogDescription>
      <DetailSheetBar back={{ label: 'Glyphs' }} onBack={onClose} inList={false} position={-1} total={0} neighbourLabel="glyph" neighbourKind="hanzi" closeLabel="Close Hanzi finder" onClose={onClose}/>
      <div className="detail-sheet-body finder-sheet-body">{children}</div>
      <DetailSheetResizeHandle resize={resize}/>
    </DialogPrimitive.Content></DialogPortal>
  </Dialog>;
}