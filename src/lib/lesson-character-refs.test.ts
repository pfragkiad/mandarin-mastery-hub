import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import data from '@/data/study_lessons/lessons/lesson-character-refs.json';
import summaries from '@/data/study_lessons/lessons/lesson-summaries.json';
import { buildLessonCharacterRefs, lessonCharacterRefs } from './lesson-character-refs';
import { DISABLED_LESSON_HSK_LEVELS, hskLevelFromLessonPath } from './lessons';

describe('separate exact lesson-character references', () => {
  it('retains the complete source tables while shared summaries omit them', () => {
    expect(Object.keys(data.lessons)).toEqual(Object.keys(summaries.lessons));
    for (const [path, entry] of Object.entries(data.lessons)) {
      const source = JSON.parse(readFileSync(path.slice(1), 'utf8'));
      expect(entry.lesson_id).toBe(source.lesson_id);
      expect(entry.catalog_character_refs).toEqual(source.catalog_character_refs ?? {});
      expect(summaries.lessons[path as keyof typeof summaries.lessons]).not.toHaveProperty('catalog_character_refs');
      const level = hskLevelFromLessonPath(path);
      if (level != null && DISABLED_LESSON_HSK_LEVELS.has(level)) {
        expect(lessonCharacterRefs).not.toHaveProperty(entry.lesson_id);
      } else {
        expect(lessonCharacterRefs[entry.lesson_id]).toEqual(source.catalog_character_refs);
      }
    }
  });

  it('preserves exact glyph identities and drops malformed references without repair', () => {
    const records = {
      '/src/data/study_lessons/lessons/independent/LESSON.json': {
        lesson_id: 'exact', catalog_character_refs: {
          '学': 'Characters:学', '𠂆': 'Components:𠂆', '學': 'Characters:学',
          '学习': 'Characters:学习', '月': 12, '日': ':日',
        },
      },
    };
    expect(buildLessonCharacterRefs(records, new Set())).toEqual({ exact: { '学': 'Characters:学', '𠂆': 'Components:𠂆' } });
  });

  it('applies the same source-path disabled-level filter independently of lesson IDs', () => {
    const records = {
      '/src/data/study_lessons/lessons/hsk3/level4/A.json': { lesson_id: 'level-four', catalog_character_refs: { '字': 'Characters:字' } },
      '/src/data/study_lessons/lessons/independent/B.json': { lesson_id: 'independent', catalog_character_refs: { '字': 'Characters:字' } },
    };
    expect(buildLessonCharacterRefs(records, new Set([4]))).toEqual({ independent: { '字': 'Characters:字' } });
  });
});
