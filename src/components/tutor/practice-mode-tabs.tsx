import { Button } from '@/components/ui/button';
import type { PracticeMode } from '@/lib/practice-mode';
import { ExpertPracticeIcon, PracticeIcon } from './practice-icons';

/** Trace | Recall is a section switch inside Practice, not a sibling of the card's
 * Details | Practice segments. Reuse the "In a…" / drawer section-tab row exactly:
 * small underlined labels on one ruled line, with no collapse arrow because the
 * writing mode itself cannot collapse. Mode changes remain owned by the caller. */
export function PracticeModeTabs({ mode, onChange }: { mode: PracticeMode; onChange?: (mode: PracticeMode) => void }) {
  return <div className="stroke-guide practice-mode-tabs practice-mode-section">
    <div className="stroke-tabs">
      <div className="stroke-tab-list" role="tablist" aria-label="Writing practice mode">
        {(['trace', 'recall'] as const).map(value => {
          const Icon = value === 'recall' ? ExpertPracticeIcon : PracticeIcon;
          return <span className="stroke-tab-item" key={value}>
            <Button type="button" variant="ghost" role="tab" className="stroke-tab" aria-selected={mode === value} onClick={() => onChange?.(value)}><Icon size={13} aria-hidden="true"/>{value === 'trace' ? 'Trace' : 'Recall'}</Button>
          </span>;
        })}
      </div>
    </div>
  </div>;
}