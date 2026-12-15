import * as React from 'react';
import { X } from 'lucide-react';
import { Button, type ButtonProps } from './button';
import { cn } from '@/lib/utils';

/** The original detail-form dismissal button, shared by every window and quick card.
 * Callers supply only positioning, accessible wording and their own close action.
 * Forwarding the ref/props preserves Radix Close's asChild behavior and menu focus. */
export const CloseButton = React.forwardRef<HTMLButtonElement, Omit<ButtonProps, 'children' | 'variant' | 'size' | 'asChild'>>(
  ({ className, 'aria-label': label = 'Close', title, type = 'button', ...props }, ref) =>
    <Button ref={ref} type={type} variant="ghost" size="icon" className={cn('close-x', className)} aria-label={label} title={title ?? label} {...props}><X aria-hidden="true"/></Button>,
);
CloseButton.displayName = 'CloseButton';