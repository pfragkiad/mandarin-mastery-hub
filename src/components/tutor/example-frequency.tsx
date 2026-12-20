import { useNavigate, useSearch } from '@tanstack/react-router';
import { FilterSelect } from './filter-select';
import { RANK_SOURCES, parseRankSource } from '@/lib/usage-frequency';
import { WORD_RANK_SOURCES, defaultWordRankSource, parseWordRankSource } from '@/lib/word-frequency';
import { useWorkspace } from './workspace';

/** Example-only source choices use the common dropdown with plain source labels.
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
    return <FilterSelect value={value} label="Frequency" className="example-frequency-select" ariaLabel={`Example frequency source: ${label}`}
      items={sources.map(source => ({ value: source.id, label: source.label }))}
      onValueChange={source => { void navigate({ to: '.', search: prev => ({ ...prev, [words ? 'exampleWordFreq' : 'exampleFreq']: source, exampleList: undefined }), resetScroll: false }); }}/>;
  };
  return { characterSource, wordSource, control };
}