import { createFileRoute } from '@tanstack/react-router';
import { RoadpathPage } from '@/components/tutor/roadpath';
import { pageHead } from '@/lib/mandarin';
import { roadpathSearch } from '@/lib/roadpath-search';

// Roadpath: the second start page, opened from Start. URL search keeps the three spotlight
// choices (tone of "shi", shared part, word seed) so history and shared links restore them.
export const Route = createFileRoute('/roadpath')({
  validateSearch: roadpathSearch,
  head: () => pageHead('Roadpath', 'The 4-stage mastery path: 100 radicals, 1,000 components, 1,000 characters and 2,000 characters, with the sound and word bridges that connect them.'),
  component: RoadpathRoute,
});

function RoadpathRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  // A changed choice pushes history; validateSearch drops default values from the URL.
  return <RoadpathPage search={search} onSearch={next => { void navigate({ search: next, resetScroll: false }); }}/>;
}
