import { createFileRoute } from '@tanstack/react-router';
import { RoadpathPage } from '@/components/tutor/roadpath';
import { pageHead } from '@/lib/mandarin';
import { roadpathSearch } from '@/lib/roadpath-search';

// Roadpath: the second start page, opened from Start. URL search keeps the three spotlight
// choices (tone of "shi", shared part, word seed) so history and shared links restore them.
export const Route = createFileRoute('/roadpath')({
  validateSearch: roadpathSearch,
  head: () => pageHead('Roadpath', 'The mastery path: 100 radicals, 300 and 500 components, and 1,000 and 2,000 characters, connected by sound and words.'),
  component: RoadpathRoute,
});

function RoadpathRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  // A changed choice pushes history; validateSearch drops default values from the URL.
  return <RoadpathPage search={search} onSearch={next => { void navigate({ search: next, resetScroll: false }); }}/>;
}
