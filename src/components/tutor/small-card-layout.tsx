import { createContext, useContext, useState, type ReactNode } from 'react';
import { RecordLayoutToggle } from './library-tools';

const SmallCardListContext = createContext(false);
/** Sentence cards use one common side-by-side format in List, regardless of source kind. */
export const useSmallCardList = () => useContext(SmallCardListContext);

/** Section-local display only: the same Finder controls switch the supplied cards
 * without rebuilding their records, audio, links or source ordering. */
export function SmallCardLayout({ children, controlledList, inlineTools = false }: { controlledList?: boolean; inlineTools?: boolean; children: (list: boolean, tools: ReactNode) => ReactNode }) {
  const [localList, setList] = useState(false);
  const list = controlledList ?? localList;
  const tools = controlledList === undefined ? <RecordLayoutToggle list={list} onChange={setList}/> : null;
  return <div className="small-card-layout">
    {!inlineTools && tools && <div className="small-card-layout-tools">{tools}</div>}
    <SmallCardListContext.Provider value={list}>{children(list, tools)}</SmallCardListContext.Provider>
  </div>;
}