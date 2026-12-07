import { useSyncExternalStore } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PracticeMode } from '@/lib/practice-mode';
import { ExpertPracticeIcon, PracticeIcon } from './practice-icons';

/* One collapsed/expanded state for every writing card in this session: the characters of a
   word each mount their own tab row, so a shared store keeps the drawer as the learner left
   it when the practised character changes. Session only, so a new visit starts expanded. */
let collapsedState = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const setCollapsed = (next: boolean) => { if (next === collapsedState) return; collapsedState = next; listeners.forEach(listener => listener()); };

/** Trace | Recall is a section drawer inside Practice, not a sibling of the card's
 * Usage | Practice segments. It reuses the "In a…" section-tab row exactly: small underlined
 * labels on one ruled line with the collapse arrow at the right. Clicking the open tab or the
 * arrow folds the writing area (CSS hides the tab row's siblings, so the writer stays mounted
 * and keeps its progress); clicking a tab while folded opens it in that mode.
 * Mode changes remain owned by the caller. */
export function PracticeModeTabs({ mode, onChange }: { mode: PracticeMode; onChange?: (mode: PracticeMode) => void }) {
  const collapsed = useSyncExternalStore(subscribe, () => collapsedState, () => false);
  return <div className={`stroke-guide practice-mode-tabs practice-mode-section${collapsed ? ' is-collapsed' : ''}`}>
    <div className="stroke-tabs">
      <div className="stroke-tab-list" role="tablist" aria-label="Writing practice mode">
        {(['trace', 'recall'] as const).map(value => {
          const Icon = value === 'recall' ? ExpertPracticeIcon : PracticeIcon;
          const open = !collapsed && mode === value;
          return <span className="stroke-tab-item" key={value}>
            <Button type="button" variant="ghost" role="tab" className="stroke-tab" aria-selected={open} onClick={() => { if (open) setCollapsed(true); else { setCollapsed(false); if (mode !== value) onChange?.(value); } }}><Icon size={13} aria-hidden="true"/>{value === 'trace' ? 'Trace' : 'Recall'}</Button>
          </span>;
        })}
      </div>
      <Button type="button" variant="ghost" size="icon" className="stroke-tabs-collapse" aria-label={collapsed ? 'Expand writing practice' : 'Collapse writing practice'} title={collapsed ? 'Expand' : 'Collapse'} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronDown size={18} aria-hidden="true"/> : <ChevronUp size={18} aria-hidden="true"/>}</Button>
    </div>
  </div>;
}
