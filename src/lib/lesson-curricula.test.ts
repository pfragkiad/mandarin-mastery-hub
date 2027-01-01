import { describe, expect, it } from 'vitest';
import { buildCourse, courses, independentLessons, lessonCoursePills, lessonPositions, projectIndependentLessons, sectionPlacements, unresolvedPlacements, wordLessonPlacements } from './lesson-curricula';
import { loadLesson, lessonSummaries, parseDisabledLessonHskLevels, syllabusEntryFor, type LessonSummary } from './lessons';
import { words } from './mandarin';

// Course rules: order and prerequisites come only from the curriculum manifest, lessons are
// referenced (never copied), unknown lesson IDs fail closed, and lessons outside every course
// are the independent ones. Topic-lesson words resolve to Vocabulary only by HSK entry + headword.
const summary = (id: string) => ({ id, title: id }) as LessonSummary;

describe('topic card recorded course levels', () => {
  it.each([
    ['topic-personal-pronouns', 1],
    ['topic-introducing-people-by-name', 2],
    ['topic-people-and-backgrounds', 3],
    ['topic-hsk4-people-roles-and-backgrounds', 4],
  ])('keeps %s in HSK level %s', (id, level) => {
    expect(lessonCoursePills(String(id)).map(p => [p.label, p.hsk])).toEqual([[`HSK L${level}`, true]]);
  });
  it('never treats the conversational course level 1 as HSK L1', () => {
    expect(lessonCoursePills('convm-food-drinks').map(p => [p.label, p.hsk])).toEqual([['Conversational', false]]);
  });
  it('assigns no course level to an independent or absent lesson', () => {
    expect(lessonCoursePills('char-6B21')).toEqual([]);
    expect(lessonCoursePills('missing')).toEqual([]);
  });
});

describe('HSK 3.0 Level 1 course', () => {
  it('places all 21 topic lessons in manifest order and resolves every placement', () => {
    expect(unresolvedPlacements).toEqual([]);
    const hsk = courses.find(c => c.id === 'hsk3-2025')!;
    const flat = sectionPlacements(hsk.sections[0]!);
    expect(flat).toHaveLength(21);
    expect(flat[0]!.lesson.id).toBe('topic-personal-pronouns');
    for (const unit of hsk.sections[0]!.units) expect(unit.placements.map(p => p.sequence)).toEqual([...unit.placements.map(p => p.sequence)].sort((a, b) => a - b));
    expect(hsk.sections[0]!.units.map(u => u.sequence)).toEqual([...hsk.sections[0]!.units.map(u => u.sequence)].sort((a, b) => a - b));
  });
  it('keeps 次, 以, and the measure-words and time-and-dates lessons as independent lessons', () => {
    expect(projectIndependentLessons.map(s => s.id).sort()).toEqual(['char-4EE5', 'char-6B21', 'grammar-measure-words', 'grammar-time-and-dates']);
  });
  it('gives a lesson its number, previous and next inside its level', () => {
    const flat = sectionPlacements(courses.find(c => c.id === 'hsk3-2025')!.sections[0]!);
    const [p] = lessonPositions(courses, flat[1]!.lesson.id);
    expect(p?.index).toBe(2);
    expect(p?.total).toBe(21);
    expect(p?.previous?.id).toBe('topic-personal-pronouns');
    expect(p?.next?.id).toBe(flat[2]!.lesson.id);
    expect(lessonPositions(courses, 'topic-personal-pronouns')[0]?.previous).toBeNull();
  });
});

describe('course building', () => {
  const raw = { schema_version: 'mandarin-curriculum/3.0.0', curriculum_id: 'demo', sections: [{ section_id: 's', sequence: 1, units: [{ unit_id: 'u', sequence: 1, placements: [
    { placement_id: 'p2', lesson_id: 'b', sequence: 20, prerequisite_lesson_ids: ['a'] },
    { placement_id: 'p1', lesson_id: 'a', sequence: 10 },
    { placement_id: 'p3', lesson_id: 'missing', sequence: 30 },
  ] }] }] };
  const known = new Map([['a', summary('a')], ['b', summary('b')], ['c', summary('c')]]);
  it('sorts by recorded sequence and drops unknown lesson IDs', () => {
    const unresolved: string[] = [];
    const course = buildCourse(raw, id => known.get(id), unresolved)!;
    expect(sectionPlacements(course.sections[0]!).map(p => p.lesson.id)).toEqual(['a', 'b']);
    expect(sectionPlacements(course.sections[0]!)[1]!.prerequisites.map(p => p.id)).toEqual(['a']);
    expect(unresolved).toEqual(['demo:p3→missing']);
  });
  it('a lesson no course places is independent', () => {
    const course = buildCourse(raw, id => known.get(id))!;
    expect(independentLessons([course], [...known.values()]).map(s => s.id)).toEqual(['c']);
  });
  it('filters disabled HSK levels without reporting them as unresolved', () => {
    const disabled = parseDisabledLessonHskLevels('4, 5');
    expect([...disabled].sort()).toEqual([4, 5]);
    const hskRaw = {
      schema_version: 'mandarin-curriculum/3.0.0', curriculum_id: 'hsk3-2025',
      sections: [
        { section_id: 'hsk3-l1', sequence: 1, title: 'HSK 3.0 Level 1 — Foundation', units: [{ unit_id: 'u1', sequence: 1, placements: [{ placement_id: 'p1', lesson_id: 'a', sequence: 1 }] }] },
        { section_id: 'hsk3-level-4', sequence: 4, title: 'HSK 3.0 Level 4 — Upper Intermediate', units: [{ unit_id: 'u4', sequence: 1, placements: [{ placement_id: 'p4', lesson_id: 'missing4', sequence: 1 }] }] },
        { section_id: 'hsk3-level-5', sequence: 5, title: 'HSK 3.0 Level 5 — Advanced Topics', units: [{ unit_id: 'u5', sequence: 1, placements: [{ placement_id: 'p5', lesson_id: 'missing5', sequence: 1 }] }] },
      ],
    };
    const unresolved: string[] = [];
    const course = buildCourse(hskRaw, id => known.get(id), unresolved, disabled)!;
    expect(course.sections.map(s => s.id)).toEqual(['hsk3-l1']);
    expect(unresolved).toEqual([]);
  });
});

describe('topic-lesson words and Vocabulary records', () => {
  const entries = words.flatMap(w => w.entry ? [{ ...w.entry, word: w }] : []);
  it('every HSK topic-lesson word (Levels 1–6) matches exactly one Vocabulary record', async () => {
    const topics = lessonSummaries.filter(s => s.schemaVersion.startsWith('mandarin-topic-lesson/'));
    let checked = 0;
    for (const s of topics) for (const item of (await loadLesson(s.id))!.topic!.items) {
      const hit = syllabusEntryFor(item, entries);
      expect(hit?.simplified, `${s.id} ${item.hanzi}`).toBe(item.hanzi);
      checked++;
    }
    expect(checked).toBe(6011); // 300 Level 1 + 274 Level 2 + 605 Level 3 + 1180 Level 4 + 1852 Level 5 + 1800 Level 6 lesson items
  }, 20_000);
  it('all Level 1–6 word-card examples and recorded topic/subtopic IDs match the vocabulary', async () => {
    let checked = 0;
    for (const summary of lessonSummaries.filter(s => s.schemaVersion.startsWith('mandarin-topic-lesson/'))) {
      for (const item of (await loadLesson(summary.id))!.topic!.items) {
        const entry = syllabusEntryFor(item, entries);
        if (!entry) throw new Error(`Missing exact vocabulary identity: ${item.hanzi}`);
        expect(item.topic_ids).toEqual(entry.studyMetadata?.topicIds);
        expect(item.primary_subtopic_id).toBe(entry.studyMetadata?.primarySubtopicId);
        expect(item.subtopic_ids).toEqual(entry.studyMetadata?.subtopicIds);
        expect(item.examples.map(ex => [ex.hanzi, ex.pinyin, ex.english, ex.style, ex.register]), `${summary.id}: ${entry.id} ${item.hanzi}`).toEqual(
          entry.examples.map(ex => [ex.simplified, ex.pinyinDisplay, ex.english, ex.style, ex.register]));
        checked += item.examples.length;
      }
    }
    expect(checked).toBe(12057); // Source-bound Pass-only handoff: +312 selected occurrences, −277 held.
  }, 20_000);
  it('点 #33 and 点 #336 stay separate records', () => {
    const a = syllabusEntryFor({ hanzi: '点', syllabus_refs: [{ curriculum_id: 'hsk3-2025', entry_id: 33 }] }, entries);
    const b = syllabusEntryFor({ hanzi: '点', syllabus_refs: [{ curriculum_id: 'hsk3-2025', entry_id: 336 }] }, entries);
    expect(a?.hsk_index).toBe(33);
    expect(b?.hsk_index).toBe(336);
    expect(a?.id).not.toBe(b?.id);
  });
  it('a number whose headword differs, or an unknown course, matches nothing', () => {
    expect(syllabusEntryFor({ hanzi: '点', syllabus_refs: [{ curriculum_id: 'hsk3-2025', entry_id: 1 }] }, entries)).toBeNull();
    expect(syllabusEntryFor({ hanzi: '点', syllabus_refs: [{ curriculum_id: 'pimsleur', entry_id: 33 }] }, entries)).toBeNull();
  });
});

describe('course lessons on word cards', () => {
  const word = (hsk_index: number | null, over: Partial<{ entryKind: string; hskVersion: string | null }> = {}) => ({ entryKind: 'word', hskVersion: '3.0', hsk_index, ...over });
  it('the manifest names exactly the HSK entries each lesson teaches', async () => {
    for (const p of courses.find(c => c.id === 'hsk3-2025')!.sections.flatMap(sectionPlacements)) {
      const items = (await loadLesson(p.lesson.id))!.topic!.items;
      expect([...p.introducedEntryIds, ...p.reviewedEntryIds].sort((a, b) => a - b), p.lesson.id).toEqual(items.flatMap(i => i.syllabus_refs.map(r => r.entry_id)).sort((a, b) => a - b));
    }
  });
  it('会 (HSK 3.0 #82) is taught by "What I Can and Want to Do", lesson 17 of 21', () => {
    const [p, ...rest] = wordLessonPlacements(courses, word(82));
    // Later Level 2 lessons only review it.
    expect(rest.map(r => [r.section.id, r.introduced])).toEqual([['hsk3-l2', false], ['hsk3-l2', false]]);
    expect(p?.placement.lesson.id).toBe('topic-abilities-interests');
    expect(p?.index).toBe(17);
    expect(p?.introduced).toBe(true);
  });
  it('every Level 1 word is introduced by exactly one Level 1 lesson', () => {
    const level1 = words.filter(w => w.entry?.entryKind === 'word' && w.entry.hskLevel === 1);
    expect(level1.length).toBe(300);
    for (const w of level1) expect(wordLessonPlacements(courses, w.entry!).filter(p => p.introduced).map(p => p.course.id), w.hanzi).toEqual(['hsk3-2025']);
  });
  it('Level 2 is the second section of the one HSK 3.0 course and introduces all 200 Level 2 records once', () => {
    const level2 = words.filter(w => w.entry?.hskLevel === 2 && w.entry.hsk_index != null && w.entry.sentenceSource == null);
    expect(level2.length).toBe(200); // 196 words + 4 syllabus phrases
    for (const w of level2) expect(wordLessonPlacements(courses, w.entry!).filter(p => p.introduced).map(p => p.section.id), w.hanzi).toEqual(['hsk3-l2']);
    const at = (n: number) => wordLessonPlacements(courses, level2.find(w => w.entry!.hsk_index === n)!.entry!)[0]?.placement.lesson.id;
    expect(at(302)).toBe('topic-sports-games-and-hobbies'); // 爱好
    expect(at(313)).toBe('topic-asking-for-help-and-making-introductions'); // 不好意思, a syllabus phrase
    expect(courses.find(c => c.id === 'hsk3-2025')!.sections.map(s => sectionPlacements(s).length)).toEqual([21, 25, 35, 60, 84, 102]);
  });
  it('example phrases with their parent word\'s number, other editions and unnumbered words get no lessons', () => {
    expect(wordLessonPlacements(courses, word(82, { entryKind: 'phrase' }))).toEqual([]);
    expect(wordLessonPlacements(courses, word(82, { hskVersion: '2.0' }))).toEqual([]);
    expect(wordLessonPlacements(courses, word(null))).toEqual([]);
  });
});

describe('Conversational Mandarin course', () => {
  it('places its 17 lessons in manifest order, resolves every placement and teaches no HSK words', () => {
    const conv = courses.find(c => c.id === 'conversational-mandarin');
    expect(conv).toBeDefined();
    const flat = sectionPlacements(conv!.sections[0]!);
    expect(flat.map(p => p.lesson.id)).toEqual(['convm-greetings-politeness', 'convm-people-identity', 'convm-speaking-languages', 'convm-understanding-clarification', 'convm-asking-directions', 'convm-wants-intentions', 'convm-food-drinks', 'convm-places-to-meet', 'convm-with-someone', 'convm-clock-scheduling', 'convm-today-tomorrow-later', 'convm-choices-alternatives', 'convm-money-prices', 'convm-numbers-arithmetic', 'convm-permission-requests', 'convm-phone-invitations', 'convm-newspaper-shopping']);
    expect(unresolvedPlacements).toEqual([]);
    expect(flat.every(p => p.introducedEntryIds.length === 0 && p.reviewedEntryIds.length === 0)).toBe(true);
    expect(projectIndependentLessons.some(l => l.id.startsWith('convm-'))).toBe(false);
    expect(courses.map(c => c.id)).toEqual(['hsk3-2025', 'conversational-mandarin']);
  });
});
