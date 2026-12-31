/** Exact recorded lesson-character references, kept out of the shared summary bundle.
 * Lesson pages and lesson-based games import this module through their route chunks.
 * Source paths retain the same disabled-HSK-level filtering as the lesson index;
 * malformed identities are dropped without normalizing or repairing a glyph/ID.
 */
import data from '@/data/study_lessons/lessons/lesson-character-refs.json';
import { DISABLED_LESSON_HSK_LEVELS, hskLevelFromLessonPath } from './lessons';

type ReferenceEntry = { lesson_id?: unknown; catalog_character_refs?: unknown };

function validCharacterRefs(raw: unknown): Record<string, string> {
  const refs: Record<string, string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return refs;
  for (const [glyph, id] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.from(glyph).length !== 1 || typeof id !== 'string') continue;
    const sep = id.indexOf(':');
    if (sep <= 0 || id.slice(sep + 1) !== glyph) continue;
    refs[glyph] = id;
  }
  return refs;
}

export function buildLessonCharacterRefs(files: Record<string, ReferenceEntry>, disabledHskLevels: ReadonlySet<number>): Record<string, Record<string, string>> {
  return Object.fromEntries(Object.entries(files).flatMap(([path, entry]) => {
    const level = hskLevelFromLessonPath(path);
    if (level != null && disabledHskLevels.has(level)) return [];
    const id = typeof entry.lesson_id === 'string' ? entry.lesson_id : '';
    return id ? [[id, validCharacterRefs(entry.catalog_character_refs)]] : [];
  }));
}

export const lessonCharacterRefs = buildLessonCharacterRefs(
  data.lessons as Record<string, ReferenceEntry>, DISABLED_LESSON_HSK_LEVELS,
);
