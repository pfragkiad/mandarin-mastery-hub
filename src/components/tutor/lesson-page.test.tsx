import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LessonPage } from './lesson-page';
import { lessonSummaries, loadLesson, type LessonDocument } from '@/lib/lessons';
import { CardRevealToggle } from './card-reveal-toggle';
import type { Preferences } from '@/lib/learning-preferences';
import { readProgress } from '@/lib/lesson-progress';
import { hydrateWordFrequency } from '@/lib/word-frequency';

const router = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => router.navigate,
  Link: ({ children, className, to }: { children?: React.ReactNode; className?: string; to?: string }) => <a className={className} data-to={to}>{children}</a>,
}));
const prefs = vi.hoisted(() => ({ gridHints: true, cardReveal: 'all' as Preferences['cardReveal'], items: [] as unknown[] }));
vi.mock('./workspace', () => {
  const useWorkspace = () => ({ items: prefs.items, vocabularyReady: true, saved: [], preferences: { includeTraditional: false, pinyin: true, slow: false, gridHints: prefs.gridHints, cardReveal: prefs.cardReveal }, setPreferences: (next: Preferences) => { prefs.gridHints = next.gridHints === true; prefs.cardReveal = next.cardReveal; }, catalogVersion: 0, theme: 'light' });
  return { useWorkspace, useOptionalWorkspace: useWorkspace };
});
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: () => true }));
// Render the settled page with its recorded sidecar instead of leaving associated
// cards in their frequency-loading placeholders.
beforeAll(() => hydrateWordFrequency(JSON.parse(readFileSync('public/data/word-frequency.json', 'utf8'))));
afterEach(() => { cleanup(); prefs.gridHints = true; prefs.cardReveal = 'all'; prefs.items = []; });

// Every source pattern must produce one heading in the existing per-lesson render
// sweep. Count recorded blocks independently of the DOM without rendering each
// full lesson a second time in one long-lived test/root registry.
const recordedPatternCount = (lesson: LessonDocument) => (lesson.topic?.plan?.patterns.length ?? 0)
  + (lesson.sections.blocks?.filter(block => block.kind === 'grammar_pattern').length ?? 0)
  + (lesson.sections.constructions?.enabled ? lesson.sections.constructions.items.length : 0);

describe('LessonPage', () => {
  it('copies each conversation sentence exactly without opening a hint or completing its task', async () => {
    const lesson = (await loadLesson('topic-counting-numbers'))!;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const conversation = container.querySelector('#lesson-conversation');
    if (!conversation) throw new Error('Missing conversation');
    const turns = lesson.topic!.plan!.dialogue.turns;
    expect(conversation.querySelectorAll('.sentence-copy')).toHaveLength(turns.length);
    const sentence = turns[0]!.hanzi;
    const before = readProgress();
    fireEvent.click(within(conversation as HTMLElement).getByRole('button', { name: `Copy ${sentence}` }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(sentence));
    expect(within(conversation as HTMLElement).getByRole('button', { name: `Copied ${sentence}` })).toBeInTheDocument();
    expect(container.querySelector('.lesson-hint-card')).toBeNull();
    expect(readProgress()).toEqual(before);
  });
  it('shares the latest face values between pages and lessons after navigation', async () => {
    const lesson = await loadLesson('char-6B21');
    if (!lesson) throw new Error('Missing lesson fixture');
    render(<CardRevealToggle/>);
    fireEvent.click(screen.getByRole('button', { name: /Hanzi$/ }));
    expect(prefs.cardReveal).toBe('hanzi');
    cleanup();
    render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const hanzi = screen.getAllByRole('button', { name: /Hanzi$/ })[0];
    if (!hanzi) throw new Error('Missing lesson Hanzi control');
    expect(hanzi.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(hanzi);
    expect(prefs.cardReveal).toBe('all');
    cleanup();
    render(<CardRevealToggle/>);
    expect(screen.getByRole('button', { name: /Hanzi$/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('shares the latest Glyph quick cards value between pages and lessons', async () => {
    const lesson = await loadLesson('char-6B21');
    if (!lesson) throw new Error('Missing lesson fixture');
    prefs.gridHints = false;
    render(<CardRevealToggle/>);
    fireEvent.click(screen.getByRole('switch', { name: 'Glyph quick cards' }));
    expect(prefs.gridHints).toBe(true);
    cleanup();
    render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const hints = screen.getAllByRole('switch', { name: 'Glyph quick cards' })[0];
    if (!hints) throw new Error('Missing lesson quick cards control');
    expect(hints.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(hints);
    expect(prefs.gridHints).toBe(false);
    cleanup();
    render(<CardRevealToggle/>);
    expect(screen.getByRole('switch', { name: 'Glyph quick cards' }).getAttribute('aria-checked')).toBe('false');
  });

  it.each(lessonSummaries.map(s => s.id))('renders lesson %s from its JSON', async id => {
    const lesson = (await loadLesson(id))!;
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    expect(container.querySelector('h1')?.textContent).toContain(lesson.summary.title);
    expect(['mandarin-character-lesson/3.2.0', 'mandarin-topic-lesson/3.3.0', 'mandarin-topic-lesson/3.4.0', 'mandarin-topic-lesson/3.4.1', 'mandarin-general-lesson/3.2.0', 'mandarin-general-lesson/3.3.0', 'mandarin-general-lesson/3.4.0']).toContain(lesson.summary.schemaVersion);
    if (lesson.topic?.plan) {
      // v3.1: teaching path first, every word once in the word bank, no source examples repeated.
      expect(container.querySelectorAll('.lesson-details .lesson-vocab-grid > .glyph-parent-card')).toHaveLength(lesson.topic.items.length);
      expect(container.querySelectorAll('.lesson-turn')).toHaveLength(lesson.topic.plan.dialogue.turns.length);
      expect(container.querySelector('.lesson-topic-word')).toBeNull();
    } else if (lesson.sections.blocks) {
      const blocks = lesson.sections.blocks;
      const turns = blocks.reduce((n, b) => n + (b.kind === 'dialogue' ? b.turns.length : 0), 0);
      const expressions = blocks.reduce((n, b) => n + (b.kind === 'review_set' ? b.items.length : 0), 0);
      expect(container.querySelectorAll('.lesson-turn')).toHaveLength(turns);
      expect(container.querySelectorAll('.lesson-vocab-grid > .glyph-parent-card')).toHaveLength(expressions);
      expect(container.querySelectorAll('.lesson-question')).toHaveLength(lesson.sections.practice!.questions.length);
      expect(container.querySelector('.lesson-hero .eyebrow')?.textContent).toContain(lesson.summary.lessonType === 'dialogue' ? 'CONVERSATION LESSON' : 'TOPIC LESSON');
    } else expect(container.querySelectorAll('#lesson-examples .lesson-example')).toHaveLength(lesson.sections.examples!.items.length);
    const patterns = container.querySelectorAll('.lesson-pattern-heading');
    expect(patterns).toHaveLength(recordedPatternCount(lesson));
    patterns.forEach(line => {
      expect(line.querySelector('.lesson-hanzi')?.textContent, `${id} hanzi ${line.textContent}`).toBeTruthy();
      expect(line.querySelector('.pinyin')?.textContent, `${id} pinyin ${line.textContent}`).toBeTruthy();
      expect(line.querySelector('.lesson-pattern-gloss')?.textContent, `${id} gloss ${line.textContent}`).toBeTruthy();
      expect(line.querySelector('button'), id).toBeNull();
    });
    expect(container.querySelector('#lesson-sources, .lesson-provenance')).toBeNull();
    // The full canonical Measure Words lesson has 245 cards; allow its render
    // under the complete-suite fixture load without treating this as a speed test.
  }, 15_000);

  it('Key expressions show a recorded usage note below the phrase, never speak it, and omit it when absent', async () => {
    const lesson = (await loadLesson('convm-with-someone'))!;
    const items = lesson.sections.blocks!.flatMap(b => b.kind === 'review_set' ? b.items : []);
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const cards = Array.from(container.querySelectorAll('.lesson-vocab-grid > .glyph-parent-card'));
    expect(cards).toHaveLength(items.length);
    items.forEach((item, i) => {
      const note = cards[i]?.querySelector('.small-card-same-footer');
      if (!item.usage_note) { expect(note).toBeNull(); return; }
      expect(note?.querySelector('.lesson-usage-label')?.textContent).toBe(item.usage_label);
      // Pronunciation stays on the original phrase: no speaker names the note's alternative forms.
      expect(note?.querySelector('button')).toBeNull();
      const speakers = Array.from(cards[i]?.querySelectorAll('button[aria-label^="Listen to"]') ?? []).map(b => b.getAttribute('aria-label'));
      expect(speakers.length).toBeGreaterThan(0);
      expect(speakers.every(label => label === `Listen to ${item.hanzi}` || label === `Listen to sentence ${item.hanzi}`)).toBe(true);
    });
    expect(items.filter(i => i.usage_note)).toHaveLength(1);
  });

  it('keeps calendar sequences in recorded order even when only some months have a Vocabulary record', async () => {
    const { container } = render(<LessonPage lesson={(await loadLesson('grammar-time-and-dates'))!} priority={undefined} onPriority={() => {}}/>);
    const text = (id: string) => container.querySelector(`#lesson-block-${id}`)!.textContent!;
    const inOrder = (value: string, forms: string[]) => forms.reduce((at, form) => { const next = value.indexOf(form, at); expect(next, form).toBeGreaterThanOrEqual(at); return next + form.length; }, 0);
    inOrder(text('sequence-months'), ['January', 'March', 'April', 'May', 'June', 'July', 'December']);
    inOrder(text('sequence-weekdays'), ['Monday', 'Tuesday', 'Saturday', 'Sunday']);
  });

  it('names each measure-word group in the outline by its recorded label, keeping Key expressions for unlabelled sets', async () => {
    const outline = (container: HTMLElement) => Array.from(container.querySelectorAll('.lesson-toc-list a[data-section^="block-"]')).map(a => a.firstChild?.textContent);
    const grammar = render(<LessonPage lesson={(await loadLesson('grammar-measure-words'))!} priority={undefined} onPriority={() => {}}/>);
    const titles = outline(grammar.container);
    expect(titles).toEqual(expect.arrayContaining(['P1 · Essential', 'P2 · Common', 'P3 · Intermediate', 'P4 · Specialized', 'P5 · Advanced', 'Measurement unit', 'HSK 1–9 · Additional']));
    expect(titles).not.toContain('Key expressions');
    cleanup();
    // One labelled item among unlabelled ones does not rename the whole set.
    const conversation = render(<LessonPage lesson={(await loadLesson('convm-with-someone'))!} priority={undefined} onPriority={() => {}}/>);
    expect(outline(conversation.container)).toContain('Key expressions');
  }, 20_000); // A cold render of all 245 measure-word cards can exceed the default 5s.

  it('shows final vocabulary with its own reading and meaning when no library word exists', async () => {
    const lesson = (await loadLesson('convm-speaking-languages'))!;
    const bank = lesson.sections.blocks!.find(b => b.kind === 'review_set' && b.id === 'study-vocabulary');
    expect(bank?.kind).toBe('review_set');
    if (bank?.kind !== 'review_set') throw new Error('Missing final vocabulary');
    // This supplied word has no exact library word; it must still be studyable.
    const item = bank.items.find(item => item.expression_id === 'L01-E006')!;
    expect(item.hanzi).toBe('英文');
    prefs.items = [];
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const section = container.querySelector('#lesson-block-study-vocabulary')!;
    expect(section.textContent).toContain('Vocabulary');
    expect(section.textContent).toContain(item.hanzi);
    expect(section.textContent).toContain(item.pinyin);
    expect(section.textContent).toContain(item.meaning_en);
    expect(section.querySelectorAll('.glyph-parent-card')).toHaveLength(bank.items.length);
    expect(section.querySelector('.small-card-target')).toBeNull();
  });

  it('a pattern whose example repeats the formula and function shows each once', async () => {
    const lesson = (await loadLesson('convm-greetings-politeness'))!;
    const blocks = lesson.sections.blocks!.map(b => b.kind === 'grammar_pattern' ? { ...b, pattern_hanzi: b.example.hanzi, pattern_pinyin: b.example.pinyin, example: { ...b.example, teaching_note: b.function_en } } : b);
    const { container } = render(<LessonPage lesson={{ ...lesson, sections: { ...lesson.sections, blocks } }} priority={undefined} onPriority={() => {}}/>);
    const cards = container.querySelectorAll('.lesson-pattern');
    expect(cards.length).toBeGreaterThan(0);
    cards.forEach(card => {
      // The repeated Hanzi/pinyin hide; the pseudo-translation is not a repeat and stays.
      expect(card.querySelector('.lesson-pattern-line .lesson-hanzi')).toBeNull();
      expect(card.querySelector('.lesson-pattern-line .lesson-pattern-gloss')).not.toBeNull();
      expect(card.querySelector('.lesson-teaching')).toBeNull();
    });
  });

  it('a hidden face blurs, and a click reveals only that piece without opening its hint card', async () => {
    prefs.cardReveal = 'hanzi';
    const lesson = (await loadLesson('convm-greetings-politeness'))!;
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    expect(container.querySelector('.lesson-page')!.classList.contains('lesson-hide-hanzi')).toBe(true);
    const [first, second] = Array.from(container.querySelectorAll('.lesson-pattern-line .lesson-hanzi'));
    const char = first!.querySelector('[data-lesson-hint]')!;
    fireEvent.click(char);
    expect(first!.hasAttribute('data-lesson-revealed')).toBe(true);
    expect(second!.hasAttribute('data-lesson-revealed')).toBe(false);
    expect(document.querySelector('.lesson-hint-card')).toBeNull();
  });

  it('a revealed piece blurs back when its non-interactive part is clicked', async () => {
    prefs.cardReveal = 'pinyin';
    const lesson = (await loadLesson('convm-greetings-politeness'))!;
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const pinyin = container.querySelector('.lesson-pattern-line .pinyin')!;
    fireEvent.click(pinyin);
    expect(pinyin.hasAttribute('data-lesson-revealed')).toBe(true);
    fireEvent.click(pinyin);
    expect(pinyin.hasAttribute('data-lesson-revealed')).toBe(false);
  });

  // Core v3.6.0 migration report: every released pattern shows Hanzi, pinyin and pseudo-translation;
  // owner decision 2026-11-24: pattern lines carry no speaker (the worked example keeps its audio).
  it('retains the recorded pattern inventory across all three lesson families', async () => {
    let total = 0;
    for (const summary of lessonSummaries) {
      const lesson = (await loadLesson(summary.id))!;
      total += recordedPatternCount(lesson);
    }
    expect(total).toBe(48 + 42 + 50 + 70 + 11 + 120 + 168 + 204 + 12); // Time and Dates adds 12 recorded patterns.
  }, 60_000);

  it('the pseudo-translation keeps <slots> visible and fixed Mandarin bold', async () => {
    const lesson = (await loadLesson('convm-asking-directions'))!;
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const gloss = Array.from(container.querySelectorAll('.lesson-pattern-gloss')).find(g => g.textContent === '<place you’re looking for> + 在 + 哪儿？')!;
    expect(gloss.querySelector('.lesson-pattern-slot')!.textContent).toBe('<place you’re looking for>');
    expect(Array.from(gloss.querySelectorAll('strong'), s => s.textContent)).toEqual(['在', '哪儿？']);
  });

  it('a topic lesson word links to the Vocabulary record with its HSK number and headword', async () => {
    const lesson = (await loadLesson('topic-abilities-interests'))!;
    const item = lesson.topic!.items[0]!; // 会 huì, HSK 3.0 entry 82
    const ref = item.syllabus_refs[0]!;
    const entry = (index: number, simplified: string) => ({ simplified, entryKind: 'word', hskVersion: '3.0', hskLevel: 1, hsk_index: index });
    prefs.items = [
      { id: 'other-number', hanzi: item.hanzi, pinyin: item.pinyin, audio: null, hskId: ref.entry_id + 1, entry: entry(ref.entry_id + 1, item.hanzi) },
      { id: 'exact', hanzi: item.hanzi, pinyin: item.pinyin, audio: null, hskId: ref.entry_id, entry: entry(ref.entry_id, item.hanzi) },
    ];
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const card = container.querySelector('.lesson-details .glyph-parent-card');
    expect(card?.querySelector('a.small-card-target')?.getAttribute('data-to')).toBe('/vocabulary');
    expect(card?.textContent).toContain(`HSK L1/#${ref.entry_id}`);
  });

  it('a topic lesson word with no exact record stays plain text', async () => {
    const lesson = (await loadLesson('topic-abilities-interests'))!;
    const item = lesson.topic!.items[0]!;
    prefs.items = [{ id: 'same-form-other-number', hanzi: item.hanzi, pinyin: item.pinyin, audio: null, entry: { simplified: item.hanzi, entryKind: 'word', hskVersion: '3.0', hskLevel: 1, hsk_index: 9999 } }];
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    expect(container.querySelector('.lesson-details .small-card-target')).toBeNull();
  });

  it('renders the recorded corpus comparison without source IDs in v2.5', async () => {
    const lesson = (await loadLesson('char-4EE5'))!;
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    expect(container.querySelector('.lesson-preference')?.textContent).toContain('166 abstract · 23 concrete');
    expect(container.querySelector('.lesson-preference')?.textContent).toContain('146 abstract · 173 concrete');
  });

  it('still displays provenance when an older lesson records it', async () => {
    const lesson = structuredClone((await loadLesson('char-6B21'))!);
    lesson.summary.schemaVersion = 'mandarin-character-lesson/2.4.0';
    lesson.sections.examples!.items[0]!.provenance = 'report_extracted';
    lesson.sections.extensions!.items[0]!.verification_status = 'needs_review';
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    expect(container.querySelector('.lesson-example .lesson-register')?.textContent).toBe('report extracted');
    expect(container.querySelector('#lesson-more')?.textContent).toContain('needs review');
  });

  it('a wrong pick is marked wrong and the recorded answer is marked', async () => {
    const lesson = (await loadLesson('char-6B21'))!;
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const question = container.querySelectorAll('.lesson-question')[1]!;
    const choices = question.querySelectorAll('.lesson-choice');
    fireEvent.click(choices[1]!); // 上次 — recorded correct ID is "a" (下次)
    expect(choices[1]!.classList.contains('is-wrong')).toBe(true);
    expect(choices[0]!.classList.contains('is-answer')).toBe(true);
    expect(question.querySelector('.lesson-verdict')?.textContent).toContain('Not quite');
    fireEvent.click(choices[0]!); // locked after answering
    expect(choices[0]!.classList.contains('is-correct')).toBe(false);
  });

  it('a right pick is marked correct and Try again resets', async () => {
    const lesson = (await loadLesson('char-6B21'))!;
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const question = container.querySelectorAll('.lesson-question')[1]!;
    fireEvent.click(question.querySelectorAll('.lesson-choice')[0]!);
    expect(question.querySelector('.lesson-choice.is-correct')).not.toBeNull();
    expect(question.querySelector('.lesson-verdict')?.textContent).toBe('Correct!');
    fireEvent.click(screen.getAllByRole('button', { name: 'Try again' })[0]!);
    expect(question.querySelector('.is-correct, .is-wrong, .lesson-verdict')).toBeNull();
  });

  it('multi-selection grades only on Check and needs every correct choice', async () => {
    const lesson = structuredClone((await loadLesson('char-6B21'))!);
    lesson.sections.practice = { enabled: true, questions: [
      { id: 'multi', kind: 'multi_selection', prompt: 'Which mean a time?', choices: [{ id: 'a', text: 'Next' }, { id: 'b', text: 'Apple' }, { id: 'c', text: 'Last' }], correct_choice_ids: ['a', 'c'], explanation: '' },
    ] };
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(container.querySelector('.lesson-verdict')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(container.querySelector('.lesson-verdict')?.textContent).toContain('Not quite');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Last' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(container.querySelector('.lesson-verdict')?.textContent).toBe('Correct!');
  }, 15000);

  it('legacy questions without answer IDs are never graded', async () => {
    const lesson = structuredClone((await loadLesson('char-6B21'))!);
    lesson.sections.practice = { enabled: true, questions: [
      { id: 'legacy', kind: 'selection', prompt: 'Choose.', choices: [{ hanzi: '下次', pinyin: 'xià cì' }, { hanzi: '上次', pinyin: 'shàng cì' }], answer: '下次', explanation: '' },
    ] };
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    fireEvent.click(container.querySelectorAll('.lesson-choice')[1]!);
    expect(container.querySelector('.lesson-answer')?.textContent).toContain('下次');
    expect(container.querySelector('.is-correct, .is-wrong, .lesson-verdict')).toBeNull();
  });

  it('reveals recorded text choices and legacy answer text', async () => {
    const lesson = structuredClone((await loadLesson('char-6B21'))!);
    lesson.sections.practice = { enabled: true, questions: [
      { id: 'text-choice', kind: 'selection', prompt: 'What does it count?', choices: [{ id: 'a', text: 'Occurrences' }, { id: 'b', text: 'Objects' }], correct_choice_ids: ['a'], explanation: 'An action count.' },
      { id: 'legacy-choice', kind: 'selection', prompt: 'Choose next time.', choices: [{ hanzi: '下次', pinyin: 'xià cì' }], answer: 'Recorded legacy answer.', explanation: '' },
    ] };
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Objects' }));
    expect(container.querySelector('.lesson-answer')?.textContent).toContain('Occurrences');
    // Class locator: once the syllable inventory is warm, hover pairing wraps each
    // choice glyph in its own span, which changes the button's computed name.
    fireEvent.click(container.querySelectorAll('.lesson-choice')[2]!);
    expect(container.querySelectorAll('.lesson-answer')[1]?.textContent).toContain('Recorded legacy answer.');
  });

  it('the priority filter shows only that priority\'s words', async () => {
    const lesson = (await loadLesson('char-6B21'))!;
    const a = lesson.sections.vocabulary!.items.filter(v => v.priority === 'A').length;
    const { container } = render(<LessonPage lesson={lesson} priority="A" onPriority={() => {}}/>);
    expect(container.querySelectorAll('#lesson-vocabulary .glyph-parent-card')).toHaveLength(a);
  });

  it('character hints: every hanzi is a hint target by default, plain text with no links when switched off', async () => {
    const lesson = (await loadLesson('char-6B21'))!;
    const on = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const headword = on.container.querySelector('.lesson-headword-glyph')!;
    expect(headword.querySelectorAll('[data-lesson-hint]')).toHaveLength(Array.from(lesson.headword!.hanzi).length);
    expect(on.container.querySelector('.lesson-example [data-lesson-hint]')).not.toBeNull();
    cleanup();
    prefs.gridHints = false;
    const off = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    expect(off.container.querySelector('[data-lesson-hint]')).toBeNull();
    expect(off.container.querySelector('.lesson-main a.lesson-hanzi, .lesson-example a.sentence-char')).toBeNull();
    expect(off.container.querySelector('.lesson-headword-glyph')?.textContent).toBe(lesson.headword!.hanzi);
  });

  it('character hints appear in a practice question only after it is answered', async () => {
    const lesson = (await loadLesson('char-6B21'))!;
    const { container } = render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    const question = container.querySelectorAll('.lesson-question')[1]!;
    expect(question.querySelector('[data-lesson-hint]')).toBeNull();
    fireEvent.click(question.querySelectorAll('.lesson-choice')[1]!);
    expect(question.querySelector('[data-lesson-hint]')).not.toBeNull();
  });

  it('Complete lesson marks it done and returns to its course on the Lessons page', async () => {
    const lesson = (await loadLesson('topic-personal-pronouns'))!;
    router.navigate.mockClear();
    render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Complete lesson' }));
    expect(router.navigate).toHaveBeenCalledWith({ to: '/lessons' });
    expect(readProgress()[lesson.summary.id]?.completed).toBe(true);
  });

  it('lesson titles carry no Draft pill', async () => {
    const lesson = (await loadLesson('topic-personal-pronouns'))!;
    render(<LessonPage lesson={lesson} priority={undefined} onPriority={() => {}}/>);
    expect(screen.queryByText('Draft')).toBeNull();
  });
});
