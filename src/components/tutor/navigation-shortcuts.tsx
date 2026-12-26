import { Fragment, type ReactElement, type ReactNode } from 'react';
import { Keyboard } from 'lucide-react';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';

/** Shared keyboard help for navigation arrows. There is no separate keyboard button: the
 * hint appears when the pointer rests on the wrapped arrow or
 * arrow group, and its heading carries the keyboard icon so it reads as keyboard help.
 * Context chooses page or record keys. `enabled={false}` (embedded lists with their own
 * keyboard context) renders the child untouched. Touch never opens it, so phones simply
 * keep the arrows; the key handlers themselves live with each owner and are unaffected. */
export function NavigationShortcuts({ context, enabled = true, lead, children }: {
  context: 'pages' | 'records'; enabled?: boolean;
  /** What this particular arrow does (e.g. "Next character: 一"), shown first, above a divider. */
  lead?: ReactNode;
  children: ReactElement;
}) {
  if (!enabled) return children;
  const shortcuts: readonly (readonly [string, string])[] = context === 'pages'
    ? [['← / →', 'Previous / next page'], ['Home / End', 'First / last page']]
    : [['← / →', 'Previous / next record'], ['Esc', 'Close']];
  return <HoverCard openDelay={350} closeDelay={80}>
    {/* Hover only: a card moves focus to its first arrow on opening, and a focus-opened hint
        would cover the card every time. Cancelling the focus event skips Radix's open-on-focus. */}
    <HoverCardTrigger asChild onFocus={event => event.preventDefault()}>{children}</HoverCardTrigger>
    {/* Wide enough for every description to fit on one line beside its keys. */}
    <HoverCardContent align="center" className="navigation-shortcuts-hint w-80" aria-label="Keyboard shortcuts">
      {lead && <p className="mb-3 border-b border-border pb-3 text-sm">{lead}</p>}
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Keyboard className="size-4 text-muted-foreground" aria-hidden="true"/>{context === 'pages' ? 'Page navigation' : 'Record navigation'}</p>
      {/* Two-column grid keeps every key label and description in fixed columns,
          so wrapped rows stay vertically aligned instead of drifting apart. */}
      <dl className="grid grid-cols-[minmax(7.5rem,auto)_1fr] gap-x-5 gap-y-2 text-xs">
        {shortcuts.map(([keys, action]) => <Fragment key={keys}><dt className="whitespace-nowrap"><span className="inline-flex items-center gap-1">{keys.split(' / ').map((key, index) => <Fragment key={key}>{index > 0 && <span className="text-muted-foreground">/</span>}<kbd className={`keyboard-keycap${Array.from(key).length === 1 ? ' keyboard-keycap-single' : ''}`}>{key}</kbd></Fragment>)}</span></dt><dd className="self-center">{action}</dd></Fragment>)}
      </dl>
    </HoverCardContent>
  </HoverCard>;
}
