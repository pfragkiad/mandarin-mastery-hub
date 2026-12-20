import { createFileRoute } from '@tanstack/react-router';
import { FlashcardsPage, type FlashcardFilters } from '@/components/tutor/flashcards';
import { collections, pageHead } from '@/lib/mandarin';
import { normalizeFlashcardCategory } from '@/lib/flashcard-filters';
export const Route = createFileRoute('/flashcards')({
  validateSearch: (search: Record<string, unknown>): Partial<FlashcardFilters> => ({ ...Object.fromEntries(['category', 'collection', 'subtopic', 'level', 'pos', 'style', 'usage', 'strokes', 'course', 'lesson', 'lessons', 'lessonContent', 'savedCollection'].flatMap(key => typeof search[key] === 'string' && search[key].trim() ? [[key, search[key]]] : [])), ...(search['saved'] === true || search['saved'] === '1' ? { saved: true } : {}), ...(search['rank'] === 'written' || search['rank'] === 'subtlex' || search['rank'] === 'chipola' ? { rank: search['rank'] } : {}), ...(search['usageUpTo'] === '1' || search['usageUpTo'] === true ? { usageUpTo: '1' as const } : {}), ...(search['strokesUpTo'] === '1' || search['strokesUpTo'] === true ? { strokesUpTo: '1' as const } : {}) }),
  head: () => pageHead('Flashcards', 'Practise Mandarin characters, components, radicals, words and phrases with shuffled flashcards by topic, course, lesson, level, rank and stroke count.'),
  component: FlashcardsRoute,
});
function FlashcardsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  // Older links kept a collection name (or "All vocabulary") in `category`; read them as Words + that collection.
  const normalized = normalizeFlashcardCategory(search.category, search.collection, collections);
  // "Course" is the Collections group's course-lesson deck; older links named only course + lessonContent.
  const savedCollection = search.category === 'Saved';
  const courseCollection = search.category === 'Course' || (!search.category && Boolean(search.lessonContent));
  const category = savedCollection ? 'Saved' : courseCollection ? 'Course' : normalized.category;
  const collection = courseCollection || savedCollection ? '' : normalized.collection;
  return <FlashcardsPage category={category} collection={collection} subtopic={search.subtopic} level={search.level ?? 'All levels'} pos={search.pos ?? 'All types'} usage={search.usage ?? ''} strokes={search.strokes ?? ''} saved={search.saved} usageUpTo={search.usageUpTo} strokesUpTo={search.strokesUpTo} style={search.style} course={search.course} lesson={search.lesson} lessons={search.lessons} lessonContent={search.lessonContent} rank={search.rank} savedCollection={savedCollection ? search.savedCollection : undefined} onFiltersChange={filters => { void navigate({ search: { ...filters, collection: filters.collection || undefined, subtopic: filters.subtopic || undefined, course: filters.course || undefined, lesson: filters.lesson || undefined, lessons: filters.lessons || undefined, lessonContent: filters.lessonContent || undefined, savedCollection: filters.category === 'Saved' ? filters.savedCollection || undefined : undefined }, resetScroll: false }); }} />;
}
