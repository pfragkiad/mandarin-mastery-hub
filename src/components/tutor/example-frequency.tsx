import { useNavigate, useSearch } from '@tanstack/react-router';
import { Check, ChevronDown } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { RANK_SOURCES, parseRankSource } from '@/lib/usage-frequency';
import { WORD_RANK_SOURCES, defaultWordRankSource, parseWordRankSource } from '@/lib/word-frequency';
import { useWorkspace } from './workspace';

/** Example-only source choices use the library's existing frequency menu styling.
 * URL state restores the override on Back; neither Preferences nor grid filters change. */
export function useExampleFrequency() {
  const search = useSearch({ strict: false });
  const navigate = useNavigate();
  const { preferences } = useWorkspace();
  const characterSource = parseRankSource(search.exampleFreq ?? preferences.rankSource);
  const wordSource = parseWordRankSource(search.exampleWordFreq, defaultWordRankSource(preferences.wordRankSource));
  const control = (words = false) => {
    const sources = words ? WORD_RANK_SOURCES : RANK_SOURCES;
    const value = words ? wordSource : characterSource;
    const label = sources.find(source => source.id === value)?.label;
    return <div className="library-sort-toolbar"><div className="face-toggles is-toolbar library-sort-segments"><DropdownMenu>
      <DropdownMenuTrigger asChild><button type="button" className="face-toggle library-sort-source" aria-label={`Example frequency source: ${label}`}>Frequency: {label}<ChevronDown aria-hidden="true"/></button></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="record-kind-menu library-sort-source-menu">
        {sources.map(source => <DropdownMenuItem key={source.id} data-current={source.id === value || undefined} className="record-kind-option" onSelect={() => { void navigate({ to: '.', search: prev => ({ ...prev, [words ? 'exampleWordFreq' : 'exampleFreq']: source.id, exampleList: undefined }), resetScroll: false }); }}>
          <span className="record-kind-option-label">{source.label}</span><span className="record-kind-option-note">{source.register}</span><span className="record-kind-option-check" aria-hidden="true">{source.id === value && <Check/>}</span>
        </DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu></div></div>;
  };
  return { characterSource, wordSource, control };
}