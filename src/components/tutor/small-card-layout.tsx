import { createContext, useContext, useState, type ReactNode } from 'react';
import { RecordLayoutToggle } from './library-tools';

const SmallCardListContext = createContext(false);
/** Sentence cards use one common side-by-side format in List, regardless of source kind. */
export const useSmallCardList = () => useContext(SmallCardListContext);

/** Section-local display only: the same Finder controls switch the supplied cards
 * without rebuilding their records, audio, links or source ordering. */
export function SmallCardLayout({ children, controlledList }: { controlledList?: boolean; children: (list: boolean) => ReactNode }) {
  const [localList, setList] = useState(false);
  const list = controlledList ?? localList;
  return <div className="small-card-layout">
    {controlledList === undefined && <div className="small-card-layout-tools"><RecordLayoutToggle list={list} onChange={setList}/></div>}
    <SmallCardListContext.Provider value={list}>{children(list)}</SmallCardListContext.Provider>
  </div>;
}