import { createContext, useContext, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { PracticeMode } from '@/lib/practice-mode';
import { ExpertPracticeIcon, PracticeIcon } from './practice-icons';

/** Record actions shown at the end of the Trace | Recall row
 * (Print sheet, Find similar). The practice owner provides them once; every tab row under it
 * (a word mounts one per character) reads the same actions, so nothing is threaded through
 * the writers. Absent provider = a plain tab row. */
export const PracticeRowActions = createContext<ReactNode>(null);

/** Shared non-collapsible writing-mode tabs. The caller owns the mode and mounted
 * writer; clicking the active mode leaves its progress and visible content unchanged. */
export function PracticeModeTabs({ mode, onChange }: { mode: PracticeMode; onChange?: (mode: PracticeMode) => void }) {
  const actions = useContext(PracticeRowActions);
  return <div className="stroke-guide practice-mode-tabs practice-mode-section" data-practice-mode={mode}>
    <div className="stroke-tabs">
      <div className="stroke-tab-list" role="tablist" aria-label="Writing practice mode">
        {(['trace', 'recall'] as const).map(value => {
          const Icon = value === 'recall' ? ExpertPracticeIcon : PracticeIcon;
          const open = mode === value;
          return <span className="stroke-tab-item" key={value}>
            <Button type="button" variant="ghost" role="tab" className="stroke-tab" aria-selected={open} aria-keyshortcuts={value === 'trace' ? 'T' : 'R'} title={value === 'trace' ? 'Trace (T)' : 'Recall (R)'} onClick={() => { if (!open) onChange?.(value); }}><Icon size={13} aria-hidden="true"/>{value === 'trace' ? 'Trace' : 'Recall'}<kbd className="detail-shortcut-key" aria-hidden="true">{value === 'trace' ? 'T' : 'R'}</kbd></Button>
          </span>;
        })}
      </div>
      {actions && <div className="practice-row-end"><div className="practice-row-actions">{actions}</div></div>}
    </div>
  </div>;
}
