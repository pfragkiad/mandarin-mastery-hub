import { createFileRoute } from '@tanstack/react-router';
import { CollectionsPage } from '@/components/tutor/collections-page';
import { pageHead } from '@/lib/mandarin';

// The selected collection and its open tab (Cards, Merge or Print) live in the URL so Back/Forward
// restore them; an unknown or missing ID simply shows the Default collection.
export const Route = createFileRoute('/collections')({
  validateSearch: (search: Record<string, unknown>): { collection?: string; q?: string; tab?: 'merge' | 'print' } => ({
    ...(typeof search['q'] === 'string' && search['q'].trim() ? { q: search['q'].trim() } : {}),
    ...(typeof search['collection'] === 'string' && search['collection'].trim() ? { collection: search['collection'] } : {}),
    ...(search['tab'] === 'merge' || search['tab'] === 'print' ? { tab: search['tab'] } : {}),
  }),
  head: () => pageHead('Collections', 'Organise bookmarked Mandarin words, phrases, idioms, characters, components and radicals into collections, and import or export your workspace as JSON or ZIP.'),
  component: CollectionsRoute,
});
function CollectionsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab = search.tab ?? 'cards';
  // One navigation sets both values; a call that names no tab keeps the open one.
  return <CollectionsPage selected={search.collection} tab={tab} query={search.q ?? ''} onQuery={q => { void navigate({ search: previous => { const { q: _oldQuery, ...rest } = previous; return { ...rest, ...(q ? { q } : {}) }; }, resetScroll: false }); }} onSelect={(collection, options = {}) => { const next = options.tab ?? tab; void navigate({ search: { ...(collection ? { collection } : {}), ...(next !== 'cards' ? { tab: next } : {}), ...(!options.clearQuery && collection === search.collection && search.q ? { q: search.q } : {}) }, resetScroll: false, replace: options.replace ?? false }); }}/>;
}
