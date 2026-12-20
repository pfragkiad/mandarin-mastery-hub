import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { clearRecentSearches, readRecentSearches, rememberSearch } from '@/lib/recent-searches';

/** Isolated history state: typing never writes a cookie or changes the result owner. */
export function useRecentSearches(scope: string | undefined) {
  const [terms, setTerms] = useState<string[]>([]);
  useEffect(() => { setTerms(scope ? readRecentSearches(scope) : []); }, [scope]);
  return { terms, remember: (query: string) => { if (scope) setTerms(rememberSearch(scope, query)); }, clear: () => { if (scope) clearRecentSearches(scope); setTerms([]); } };
}

/** Shared existing popover/buttons; choosing a term drafts it, leaving Apply explicit. */
export function RecentSearches({ terms, onSelect, onClear }: { terms: string[]; onSelect: (term: string) => void; onClear: () => void }) {
  const [open, setOpen] = useState(false);
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button type="button" variant="ghost" size="icon" disabled={!terms.length} title="Recent searches" aria-label="Recent searches"><History/></Button></PopoverTrigger><PopoverContent align="start" className="max-w-[calc(100vw-2rem)] p-2"><p className="px-2 py-1 text-sm text-muted-foreground">Recent searches</p><div className="flex flex-col">{terms.map(term => <Button key={term} type="button" variant="ghost" className="h-auto justify-start whitespace-normal break-all text-left" onClick={() => { onSelect(term); setOpen(false); }}>{term}</Button>)}</div><div className="mt-2 border-t pt-2"><Button type="button" variant="ghost" className="w-full justify-start text-muted-foreground" onClick={() => { onClear(); setOpen(false); }}>Clear recent searches</Button></div></PopoverContent></Popover>;
}