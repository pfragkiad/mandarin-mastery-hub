import { describe, expect, it } from 'vitest';
import { primaryReadings } from './catalog-store';
import { groupHintReadings, groupHintTranslations, hintReadingMatchesHero, lessonGlyphHint, lessonGlyphHintById, lessonGlyphHints } from './lesson-hints';

describe('hint reading reuse', () => {
  it('ignores capitalisation without discarding tone differences', () => {
    expect(hintReadingMatchesHero('好', 'Hǎo', 'hǎo')).toBe(true);
    expect(hintReadingMatchesHero('好', 'Hǎo', 'hào')).toBe(false);
  });
  it('reuses the hero pronunciation for an exact single-character reading', () => {
    expect(hintReadingMatchesHero('就', 'jiù', 'jiù')).toBe(true);
  });
  it('keeps a different single-character reading independently pronounceable', () => {
    expect(hintReadingMatchesHero('觉', 'jué', 'jiào')).toBe(false);
    expect(hintReadingMatchesHero('就', '', '')).toBe(false);
  });
  it('never removes pronunciation from a multi-character word', () => {
    expect(hintReadingMatchesHero('今天', 'jīntiān', 'jīntiān')).toBe(false);
  });
});

describe('lessonGlyphHint', () => {
  it('uses the exact Characters record before a radical card of the same form', () => {
    const hint = lessonGlyphHint('心', false)!;
    expect(hint.kind).toBe('Characters');
    expect(hint.search).toEqual({ tab: 'Characters', id: 'Characters:心' });
    expect(hint.radicalNumber).toBe(61);
  });
  it('reads one character only and never guesses an unknown glyph', () => {
    expect(lessonGlyphHint('次第', false)).toBeNull();
    expect(lessonGlyphHint('A', false)).toBeNull();
  });
  it('keeps the recorded reading and stroke count', () => {
    const hint = lessonGlyphHint('次', false)!;
    expect(hint.pinyin).toBe('cì');
    expect(hint.strokes).toBe(6);
  });
  it('opens exact stroke symbols with their recorded name reading and identity', () => {
    const hint = lessonGlyphHint('㇇', false);
    expect(hint?.search).toEqual({ tab: 'Strokes', id: 'Strokes:㇇' });
    expect(hint?.pinyin).toBe('héng piě');
    expect(hint?.spoken).toBe('横撇');
    expect(hint?.meaning).toBe('Horizontal followed by a left-falling segment.');
    expect(lessonGlyphHintById('Strokes:㇇', false)).toEqual(hint);
    expect(lessonGlyphHints('㇇', false).map(row => row.id)).toEqual(['Strokes:㇇']);
  });
  it('keeps the lexical record as the head for a form that is also a stroke sample', () => {
    expect(lessonGlyphHint('一', false)!.kind).toBe('Characters');
    expect(lessonGlyphHints('一', false).some(row => row.kind === 'Strokes')).toBe(false);
  });
});

describe('lessonGlyphHintById', () => {
  it('resolves a recorded catalog_character_refs ID to its exact record', () => {
    const hint = lessonGlyphHintById('Characters:次', false)!;
    expect(hint.id).toBe('Characters:次');
    expect(hint.pinyin).toBe('cì');
    expect(hint.search).toEqual({ tab: 'Characters', id: 'Characters:次' });
  });
  it('fails closed on a mismatched glyph, unknown kind or missing record', () => {
    expect(lessonGlyphHintById('Characters:A', false)).toBeNull();
    expect(lessonGlyphHintById('Words:次', false)).toBeNull();
    expect(lessonGlyphHintById('Characters', false)).toBeNull();
    expect(lessonGlyphHintById('Characters:次第', false)).toBeNull();
  });
});

// Owner rule: popup rows keep each record's identity colour; 八 is a radical, so every row is gold.
describe('lessonGlyphHints ink', () => {
  it('includes 车 as the exact simplified form of radical #159, not as 車', () => {
    const row = lessonGlyphHints('车', false).find(hint => hint.kind === 'Radicals');
    expect(row?.glyph).toBe('车');
    expect(row?.radicalNumber).toBe(159);
    expect(primaryReadings(row?.spoken ?? '', row?.pinyin ?? '').pinyin).toBe('chē');
    expect(row?.search.tab).toBe('Radicals');
    expect(row?.search.id).toBe('Radicals:車');
    expect(row?.search.variant).toBe('159-0');
    expect(row?.ink).toBe('card-ink-radical');
  });
  it('does not offer an ordinary character as its dictionary radical', () => {
    expect(lessonGlyphHints('你', false).some(row => row.kind === 'Radicals')).toBe(false);
  });
  it('preserves 西’s own reading on its radical-family form', () => {
    expect(lessonGlyphHints('西', false).find(row => row.kind === 'Radicals')?.pinyin).toBe('xī');
  });
  it('colours every 八 record (character, component, radical) radical gold', () => {
    const rows = lessonGlyphHints('八', false);
    expect(rows.map(row => row.kind)).toEqual(['Characters', 'Components', 'Radicals']);
    expect(rows.every(row => row.ink === 'card-ink-radical')).toBe(true);
  });
  it('colours an ordinary character green', () => {
    expect(lessonGlyphHint('我', false)!.ink).toBe('card-ink-character');
  });
});

// Owner request (2026-12-18): a variant-only radical form found in the Finder (牜) gets a real
// quick card, radical gold and a family-qualified link, instead of "No Glyphs card".
describe('variant-only radical forms', () => {
  it('resolves 牜 to its exact form in family #93 with the family reading and audio', () => {
    const hint = lessonGlyphHint('牜', false);
    expect(hint?.glyph).toBe('牜');
    expect(hint?.kind).toBe('Radicals');
    expect(hint?.radicalNumber).toBe(93);
    expect(hint?.pinyin).toBe('niú');
    expect(hint?.spoken).toBe('牛');
    expect(hint?.search).toEqual({ tab: 'Radicals', id: 'Radicals:牛', variant: '93-2' });
    expect(hint?.ink).toBe('card-ink-radical');
    expect(lessonGlyphHints('牜', false).map(row => row.id)).toEqual([hint?.id]);
  });
});

// Owner's two mockups: group identical translations only, with every role intact.
describe('quick-card translation groups', () => {
  it('shows one translation for matching character, component and radical roles', () => {
    const rows = lessonGlyphHints('隶', false);
    expect(rows.map(row => row.kind)).toEqual(['Characters', 'Components', 'Radicals']);
    const groups = groupHintTranslations(rows);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.rows).toEqual(rows);
  });
  it('keeps the radical-owned translation separate from matching character and component meanings', () => {
    const rows = lessonGlyphHints('几', false);
    const groups = groupHintTranslations(rows);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.meaning).toBe('how many; how much');
    expect(groups[0]?.rows.map(row => row.kind)).toEqual(['Characters', 'Components']);
    expect(groups[1]?.meaning).toBe('small table');
    expect(groups[1]?.rows.map(row => row.kind)).toEqual(['Radicals']);
  });
  it('groups dual-character 么 Character and Component under one shared lead meaning', () => {
    const rows = lessonGlyphHints('么', false);
    const charRow = rows.find(row => row.kind === 'Characters');
    const compRow = rows.find(row => row.kind === 'Components');
    expect(charRow).toBeDefined();
    expect(compRow).toBeDefined();
    expect(compRow?.meaning).toBe(charRow?.meaning);
    const groups = groupHintTranslations(rows);
    const shared = groups.find(group => group.rows.some(row => row.kind === 'Characters'));
    expect(shared?.rows.map(row => row.kind)).toEqual(['Characters', 'Components']);
  });
  it('does not normalize similar text or replace independently recorded readings and destinations', () => {
    const rows = lessonGlyphHints('几', false);
    const first = rows[0];
    if (!first) throw new Error('Missing character fixture');
    const alternative = { ...first, id: 'independent', pinyin: 'jǐ', meaning: first.meaning + ' ' };
    expect(groupHintTranslations([first, alternative])).toHaveLength(2);
    const sameMeaning = { ...alternative, meaning: first.meaning };
    expect(groupHintTranslations([first, sameMeaning])[0]?.rows).toEqual([first, sameMeaning]);
  });
});

// Owner mockup: reading containers add structure without merging translation cards.
describe('quick-card pronunciation groups', () => {
  it('groups capitalised readings together, using lowercase phonetic headings while preserving entry spelling', () => {
    const items = ['Hǎo', 'hǎo', 'hào'];
    expect(groupHintReadings(items, item => item)).toEqual([
      { reading: 'hǎo', items: ['Hǎo', 'hǎo'] }, { reading: 'hào', items: ['hào'] },
    ]);
  });
  it('retains 好莱坞’s genuinely different final tones', () => {
    const items = ['Hǎo lái wù', 'hǎo lái wù', 'hǎo lái wū'];
    expect(groupHintReadings(items, item => item)).toEqual([
      { reading: 'hǎo lái wù', items: items.slice(0, 2) }, { reading: 'hǎo lái wū', items: [items[2]] },
    ]);
  });
  it('places the word, character and component under hǎo while keeping hào separate', () => {
    const items = [
      { id: 'word-primary', pinyin: 'hǎo', meaning: 'good' },
      { id: 'word-alternate', pinyin: 'hào', meaning: 'to be fond of; to like' },
      { id: 'character', pinyin: 'hǎo', meaning: 'good; excellent; well' },
      { id: 'component', pinyin: 'hǎo', meaning: 'good, excellent, fine, well' },
    ];
    const groups = groupHintReadings(items, item => item.pinyin);
    expect(groups.map(group => group.reading)).toEqual(['hǎo', 'hào']);
    expect(groups[0]?.items).toEqual([items[0], items[2], items[3]]);
    expect(groups[1]?.items).toEqual([items[1]]);
  });
  it('keeps missing and differently toned readings separate without inventing a pronunciation', () => {
    const items = ['hǎo', '', 'hào'];
    expect(groupHintReadings(items, item => item).map(group => group.reading)).toEqual(items);
  });
});

it('keeps distinct 舍 entries under lowercase shè regardless of surname-first order', () => {
  const items = [
    { id: 'surname', pinyin: 'Shè', meaning: 'surname She' },
    { id: 'residence', pinyin: 'shè', meaning: 'residence; house' },
    { id: 'give-up', pinyin: 'shě', meaning: 'to give up' },
  ];
  const groups = groupHintReadings(items, item => item.pinyin);
  expect(groups.map(group => group.reading)).toEqual(['shè', 'shě']);
  expect(groups[0]?.items).toEqual([items[0], items[1]]);
  expect(items[0]?.pinyin).toBe('Shè');
});
