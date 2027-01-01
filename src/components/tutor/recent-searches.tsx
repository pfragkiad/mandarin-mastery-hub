import { useEffect, useState, type ReactNode } from 'react';
import { History, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { clearRecentSearches, readRecentSearchEntries, rememberSearchEntry, removeRecentSearch, type RecentSearchEntry, type RecentSearchMode } from '@/lib/recent-searches';
import { containsHanzi } from '@/lib/site-search';

const recentModeLabel = (entry: RecentSearchEntry) =>
  containsHanzi(entry.term) ? 'Hanzi' : entry.mode === 'exact' ? 'Exact' : entry.mode === 'pinyin' ? 'Pinyin' : entry.mode === 'english' ? 'English' : 'Auto';

/** Isolated history state: typing never writes a cookie or changes the result owner. */
export function useRecentSearches(scope: string | undefined) {
  const [entries, setEntries] = useState<RecentSearchEntry[]>([]);
  useEffect(() => { setEntries(scope ? readRecentSearchEntries(scope) : []); }, [scope]);
  return { entries, terms: entries.map(entry => entry.term), remember: (query: string, mode: RecentSearchMode = 'all') => { if (scope) setEntries(rememberSearchEntry(scope, query, mode)); }, remove: (entry: RecentSearchEntry) => { if (scope) setEntries(removeRecentSearch(scope, entry)); }, clear: () => { if (scope) clearRecentSearches(scope); setEntries([]); } };
}

/** The optional search-box render keeps the clock's trigger inside a whole-box anchor.
 * Picking history drafts the exact text/mode; only Apply submits library searches. */
export function RecentSearches({ terms, entries, onSelect, onClear, onRemove, children }: { terms: string[]; entries?: RecentSearchEntry[]; onSelect: (term: string, mode?: RecentSearchMode) => void; onClear: () => void; onRemove?: (entry: RecentSearchEntry) => void; children?: (trigger: ReactNode) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const rows = entries ?? terms.map(term => ({ term, mode: 'all' as const }));
  const trigger = <PopoverTrigger asChild><Button type="button" variant="ghost" size="icon" className="recent-search-trigger" disabled={!rows.length} title="Recent searches" aria-label="Recent searches"><History/></Button></PopoverTrigger>;
  return <Popover open={open} onOpenChange={setOpen}>{children ? <PopoverAnchor asChild>{children(trigger)}</PopoverAnchor> : trigger}<PopoverContent align="start" className={`recent-search-popover${children ? ' is-search-anchored' : ''}`} aria-label="Recent searches" onOpenAutoFocus={event => event.preventDefault()}>
    <p className="px-2 py-1 text-sm text-muted-foreground">Recent searches</p>
    <div className="flex flex-col">{rows.map(entry => { const modeLabel = recentModeLabel(entry); return <div className="recent-search-row" key={JSON.stringify(entry)}><Button type="button" variant="ghost" className="recent-search-choice" aria-label={entries ? `${entry.term} · ${modeLabel}` : entry.term} onClick={() => { onSelect(entry.term, entry.mode); setOpen(false); }}><span>{entry.term}</span>{entries && <span className="recent-search-mode">{modeLabel}</span>}</Button>{onRemove && <Button type="button" variant="ghost" size="icon" className="recent-search-remove" aria-label={`Remove ${entry.term} · ${entry.mode} from recent searches`} onClick={() => onRemove(entry)}><X/></Button>}</div>; })}</div>
    <div className="mt-2 border-t pt-2"><Button type="button" variant="ghost" className="w-full justify-start text-muted-foreground" onClick={() => { onClear(); setOpen(false); }}>Clear recent searches</Button></div>
  </PopoverContent></Popover>;
}
