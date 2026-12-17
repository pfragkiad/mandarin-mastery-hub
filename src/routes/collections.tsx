import { createFileRoute } from '@tanstack/react-router';
import { CollectionsPage } from '@/components/tutor/collections-page';
import { pageHead } from '@/lib/mandarin';

// The selected collection lives in the URL so Back/Forward restore it; an unknown or
// missing ID simply shows the Default collection.
export const Route = createFileRoute('/collections')({
  validateSearch: (search: Record<string, unknown>): { collection?: string } => typeof search['collection'] === 'string' && search['collection'].trim() ? { collection: search['collection'] } : {},
  head: () => pageHead('Collections', 'Organise bookmarked Mandarin words, phrases, idioms, characters, components and radicals into collections, and import or export each one as a JSON file.'),
  component: CollectionsRoute,
});
function CollectionsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <CollectionsPage selected={search.collection} onSelect={(collection, replace = false) => { void navigate({ search: collection ? { collection } : {}, resetScroll: false, replace }); }}/>;
}
