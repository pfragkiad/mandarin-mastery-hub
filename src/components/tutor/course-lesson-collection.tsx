import { useId, useState } from 'react';
import { BookOpen, Check, ChevronDown } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { FilterSelect } from './filter-select';
import { GameChoices, GameField } from './game-controls';
import { FlashcardsIcon } from './game-catalog';
import { courses, sectionPlacements, type Course } from '@/lib/lesson-curricula';
import { LESSON_CONTENT_OPTIONS, lessonContentLabel, parseLessonIdsParam, type LessonFlashcardContent } from '@/lib/course-lesson-deck';

/** Flat list of lessons in a course in recorded curriculum order. */
export function courseLessonsList(course: Course | undefined): { id: string; title: string }[] {
  if (!course) return [];
  const seen = new Set<string>();
  return course.sections.flatMap(sectionPlacements).flatMap((p, i) => {
    if (seen.has(p.lesson.id)) return [];
    seen.add(p.lesson.id);
    return [{ id: p.lesson.id, title: `${i + 1}. ${p.lesson.title}` }];
  });
}

/** Human-readable summary of a selected course-lesson custom collection. */
export function courseCollectionSummary(courseId: string, lessonIds: readonly string[], content: LessonFlashcardContent): string {
  const course = courses.find(c => c.id === courseId);
  if (!course) return '';
  const name = course.shortTitle ?? course.title;
  const countLabel = lessonIds.length === 0 ? 'All lessons' : lessonIds.length === 1 ? '1 lesson' : `${lessonIds.length} lessons`;
  return `${name} · ${countLabel} · ${lessonContentLabel(content)}`;
}

/**
 * Shared lesson-picker body: inline in Flashcards' "Course" collection (`inline` lays Course and
 * Include side by side with a two-column lesson list, and offers no "None" course) and inside the
 * Lessons-page launcher popover.
 */
export function CourseLessonPickerBody({
  courseId,
  selectedIds,
  content,
  lockCourse = false,
  inline = false,
  onCourseChange,
  onLessonsChange,
  onContentChange,
  footer,
}: {
  courseId: string;
  selectedIds: string[];
  content: LessonFlashcardContent;
  lockCourse?: boolean;
  inline?: boolean;
  onCourseChange?: (courseId: string) => void;
  onLessonsChange: (lessonIds: string[]) => void;
  onContentChange: (content: LessonFlashcardContent) => void;
  footer?: React.ReactNode;
}) {
  const listId = useId();
  const course = courses.find(c => c.id === courseId);
  const lessons = courseLessonsList(course);
  const allSelected = selectedIds.length === 0;

  const toggleLesson = (id: string) => {
    if (allSelected) {
      onLessonsChange([id]);
      return;
    }
    const next = selectedIds.includes(id) ? selectedIds.filter(x => x !== id) : [...selectedIds, id];
    onLessonsChange(next.length === lessons.length ? [] : next);
  };

  return <div className={`course-lesson-picker${inline ? ' is-inline' : ''}`}>
    <div className="course-lesson-picker-row">
    {!lockCourse && onCourseChange && (
      <GameField label="Course">
        <FilterSelect
          ariaLabel="Course"
          value={courseId}
          onValueChange={v => { onCourseChange(v); onLessonsChange([]); }}
          items={[...(inline ? [] : [{ value: '', label: 'None' }]), ...courses.map(c => ({ value: c.id, label: c.shortTitle ?? c.title }))]}
        />
      </GameField>
    )}
    {course && <GameChoices
        label="Include"
        value={content}
        options={LESSON_CONTENT_OPTIONS}
        onChange={v => onContentChange(v as LessonFlashcardContent)}
      />}
    </div>
    {course && <>
      <div className="game-setting-field">
        <div className="course-lesson-picker-head">
          <span className="game-field-label" id={listId}>Lessons{inline ? ` · ${allSelected ? 'all' : selectedIds.length} selected` : ''}</span>
          <Button type="button" variant="ghost" size="sm" className="course-lesson-all-btn"
            onClick={() => onLessonsChange([])} disabled={allSelected}>
            All ({lessons.length})
          </Button>
        </div>
        <div className="course-lesson-checklist" role="group" aria-labelledby={listId}>
          {lessons.map(l => {
            const checked = allSelected || selectedIds.includes(l.id);
            return <label key={l.id} className={`course-lesson-check${checked ? ' is-checked' : ''}`}>
              <input type="checkbox" checked={checked} onChange={() => toggleLesson(l.id)} />
              <span>{l.title}</span>
            </label>;
          })}
        </div>
      </div>
    </>}
    {footer && <div className="course-lesson-picker-footer">{footer}</div>}
  </div>;
}

/**
 * Flashcards custom collection control, sitting beside Bookmarks in GameFilters.
 * Keeps edits in the parent's draft until Apply is clicked, matching GameBookmarkCollection.
 */
export function CourseLessonCollection({
  courseId,
  lessonsParam,
  content,
  onChange,
}: {
  courseId: string;
  lessonsParam: string;
  content: LessonFlashcardContent;
  onChange: (next: { course?: string | undefined; lessons?: string | undefined; lessonContent?: LessonFlashcardContent | undefined }) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = Boolean(courseId);
  const selectedIds = parseLessonIdsParam(lessonsParam);
  const course = courses.find(c => c.id === courseId);
  const summary = active
    ? `${course?.shortTitle ?? course?.title ?? courseId} · ${selectedIds.length ? `${selectedIds.length} ${selectedIds.length === 1 ? 'lesson' : 'lessons'}` : 'All'}`
    : 'Course lessons';

  return <GameField label="Course collections">
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm"
          className={`saved-filter-toggle course-lesson-trigger${active ? ' selected' : ''}`}
          aria-pressed={active}
          aria-label={active ? `Course lessons collection: ${summary}` : 'Choose a course lessons collection'}>
          {active ? <Check aria-hidden="true" /> : <BookOpen aria-hidden="true" />}
          <span className="course-lesson-trigger-label">{summary}</span>
          <ChevronDown className={open ? 'is-open' : ''} aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="start" sideOffset={4} collisionPadding={12}
        className="game-range-popover course-lesson-popover" aria-label="Course lessons collection">
        <CourseLessonPickerBody
          courseId={courseId}
          selectedIds={selectedIds}
          content={content}
          onCourseChange={nextCourse => onChange({ course: nextCourse || undefined, lessons: undefined, lessonContent: nextCourse ? content : undefined })}
          onLessonsChange={ids => onChange({ course: courseId || undefined, lessons: ids.length ? ids.join(',') : undefined, lessonContent: courseId ? content : undefined })}
          onContentChange={nextContent => onChange({ course: courseId || undefined, lessons: lessonsParam || undefined, lessonContent: courseId ? nextContent : undefined })}
          footer={<>
            {active && <Button type="button" variant="ghost" size="sm" onClick={() => { onChange({ course: undefined, lessons: undefined, lessonContent: undefined }); setOpen(false); }}>Clear</Button>}
            <Button type="button" variant="outline" size="sm" className="game-range-done" onClick={() => setOpen(false)}>Done</Button>
          </>}
        />
      </PopoverContent>
    </Popover>
  </GameField>;
}

/**
 * Launcher button on /lessons (course header or unit header) that opens a popover
 * pre-populated with that course or unit's lessons and links directly to /flashcards.
 */
export function CourseLessonFlashcardLauncher({
  course,
  initialLessonIds = [],
  label = 'Flashcards',
  compact = false,
}: {
  course: Course;
  initialLessonIds?: string[];
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialLessonIds);
  const [content, setContent] = useState<LessonFlashcardContent>('both');

  const handleOpenChange = (next: boolean) => {
    if (next) setSelectedIds(initialLessonIds);
    setOpen(next);
  };

  const lessonsParam = selectedIds.length ? selectedIds.join(',') : undefined;

  return <Popover open={open} onOpenChange={handleOpenChange}>
    <PopoverTrigger asChild>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={compact ? 'lesson-flashcard-trigger is-compact' : 'lesson-flashcard-trigger'}
        onClick={e => e.stopPropagation()}
        aria-label={`Play flashcards from ${course.shortTitle ?? course.title}`}
      >
        <FlashcardsIcon />
        <span>{label}</span>
      </Button>
    </PopoverTrigger>
    <PopoverContent side="bottom" align="end" sideOffset={4} collisionPadding={12}
      className="game-range-popover course-lesson-popover" aria-label="Play flashcards from lessons"
      onClick={e => e.stopPropagation()}>
      <CourseLessonPickerBody
        courseId={course.id}
        selectedIds={selectedIds}
        content={content}
        lockCourse
        onLessonsChange={setSelectedIds}
        onContentChange={setContent}
        footer={<>
          <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
          <Button asChild size="sm">
            <Link
              to="/flashcards"
              search={{ category: 'Course', course: course.id, ...(lessonsParam ? { lessons: lessonsParam } : {}), lessonContent: content }}
              onClick={() => setOpen(false)}
            >
              <FlashcardsIcon />Open in Flashcards
            </Link>
          </Button>
        </>}
      />
    </PopoverContent>
  </Popover>;
}