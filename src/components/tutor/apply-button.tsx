import { Check } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** One Apply appearance for search boxes, filters, sheets and games.
 * Callers retain submission/disabled state; only presentation is shared. */
export function ApplyButton({ className, ...props }: Omit<ButtonProps, 'children' | 'variant' | 'size'>) {
  return <Button {...props} className={cn('shared-apply-button', className)}><Check/>Apply</Button>;
}
