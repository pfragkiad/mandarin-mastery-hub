import { createContext, useContext, type ReactNode } from 'react';
import type { PracticeMode } from '@/lib/practice-mode';
import { ExampleTabBar } from './example-tabs';
import { ExpertPracticeIcon, PracticeIcon } from './practice-icons';

/** Record actions shown at the end of the Trace | Recall row
 * (Print sheet, Find similar). The practice owner provides them once; every tab row under it
 * (a word mounts one per character) reads the same actions, so nothing is threaded through
 * the writers. Absent provider = a plain tab row. */
export const PracticeRowActions = createContext<ReactNode>(null);

const MODES = [
  { id: 'trace', label: 'Trace', icon: PracticeIcon, shortcut: 'T' },
  { id: 'recall', label: 'Recall', icon: ExpertPracticeIcon, shortcut: 'R' },
] satisfies { id: PracticeMode; label: string; icon: typeof PracticeIcon | typeof ExpertPracticeIcon; shortcut: string }[];

/** Writing-mode tabs, rendered by the shared section tab row (ExampleTabBar) so they match
 * the In a… row exactly. The caller owns the mode and mounted writer; clicking the active
 * mode leaves its progress and visible content unchanged. The row actions sit outside the
 * scrolling strip and stay visible however narrow the row gets. */
export function PracticeModeTabs({ mode, onChange }: { mode: PracticeMode; onChange?: (mode: PracticeMode) => void }) {
  const actions = useContext(PracticeRowActions);
  return <ExampleTabBar className="practice-mode-tabs practice-mode-section" mode={mode} label="Writing practice mode" sections={MODES} active={mode === 'recall' ? 'recall' : 'trace'} onSelect={value => onChange?.(value)}
    trailing={actions ? <div className="practice-row-end"><div className="practice-row-actions">{actions}</div></div> : undefined}/>;
}
