import { cloneElement, useRef, useState, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { HintBody } from './source-info';

/** Shared explanatory hint: click/tap or Enter/Space, never hover. An anchor rather than a
 * trigger keeps span-based stamps/pills valid inside record links and buttons. Stop the
 * activation at this target so opening information never navigates the surrounding card. */
export function ClickHint({ children, content, className = 'tile-tooltip', side = 'top' }: {
  children: ReactElement<HTMLAttributes<HTMLElement>>; content: ReactNode; className?: string; side?: 'top' | 'bottom';
}) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverAnchor asChild>{cloneElement(children, {
      ref: anchor,
      role: 'button', tabIndex: 0, 'aria-haspopup': 'dialog', 'aria-expanded': open,
      title: undefined,
      onPointerDown: event => event.stopPropagation(),
      onClick: event => { event.preventDefault(); event.stopPropagation(); setOpen(value => !value); },
      onKeyDown: event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); setOpen(value => !value); }
      },
    } as HTMLAttributes<HTMLElement> & { ref: typeof anchor })}</PopoverAnchor>
    <PopoverContent side={side} className={className} onOpenAutoFocus={event => event.preventDefault()}
      onInteractOutside={event => { if (anchor.current?.contains(event.target as Node)) event.preventDefault(); }}
      onClick={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}>{content}</PopoverContent>
  </Popover>;
}

/** Existing pill appearance and label, with its former browser title in a shared click hint. */
export function HintPill({ title, children, ...props }: HTMLAttributes<HTMLSpanElement> & { title: string }) {
  return <ClickHint content={<HintBody>{title}</HintBody>}><span {...props}>{children}</span></ClickHint>;
}