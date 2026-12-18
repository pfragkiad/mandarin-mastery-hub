import { useState, type ReactNode } from 'react';
import { RecordLayoutToggle } from './library-tools';

/** Section-local display only: the same Finder controls switch the supplied cards
 * without rebuilding their records, audio, links or source ordering. */
export function SmallCardLayout({ children }: { children: (list: boolean) => ReactNode }) {
  const [list, setList] = useState(false);
  return <div className="small-card-layout">
    <div className="small-card-layout-tools"><RecordLayoutToggle list={list} onChange={setList}/></div>
    {children(list)}
  </div>;
}