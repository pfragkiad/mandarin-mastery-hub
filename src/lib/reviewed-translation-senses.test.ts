import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { groupedTranslationSenses } from './translation-senses';
import { matchingReviewedTranslation, type ReviewedTranslationFile } from './reviewed-translation-senses';

const data = JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')) as ReviewedTranslationFile;

afterEach(() => vi.unstubAllGlobals());

describe('source-bound editorial translation senses', () => {
  it('shows 会 moment only under huǐ when its exact Taiwan reading is present', () => {
    const readings = data.entries['会'];
    const main = readings?.['huì'];
    const taiwan = readings?.['huǐ'];
    if (!main || !taiwan) throw new Error('Missing reviewed 会 readings');
    const senses = groupedTranslationSenses([main.originalText], main, main.pinyin, [main, taiwan]);
    expect(senses).toHaveLength(5);
    expect(senses.some(sense => sense.glosses.some(gloss => gloss.text === 'a moment'))).toBe(false);
    const regional = groupedTranslationSenses([taiwan.originalText], taiwan, taiwan.pinyin, [main, taiwan]);
    expect(regional).toHaveLength(1);
    expect(regional[0]?.glosses.map(gloss => gloss.text)).toEqual(['a moment']);
    expect(taiwan.region).toBe('tw');
    expect(main.senses).toHaveLength(6);
  });

  it('keeps annotated senses if the exact regional sibling is absent or differs', () => {
    const readings = data.entries['会'];
    const main = readings?.['huì'];
    const taiwan = readings?.['huǐ'];
    if (!main || !taiwan) throw new Error('Missing reviewed 会 readings');
    expect(groupedTranslationSenses([main.originalText], main, main.pinyin)).toHaveLength(6);
    const other = structuredClone(taiwan);
    const sense = other.senses[0];
    if (!sense) throw new Error('Missing Taiwan sense');
    sense.glosses = ['a different meaning'];
    expect(groupedTranslationSenses([main.originalText], main, main.pinyin, [other])).toHaveLength(6);
  });

  it('preserves 南 nā meaning when its only sense also appears under Taiwan ná', () => {
    const readings = data.entries['南'];
    const main = readings?.['nā'];
    const taiwan = readings?.['ná'];
    if (!main || !taiwan) throw new Error('Missing reviewed 南 readings');
    const senses = groupedTranslationSenses([main.originalText], main, main.pinyin, [main, taiwan]);
    expect(senses).toHaveLength(1);
    expect(senses[0]?.glosses.map(gloss => gloss.text)).toEqual(['used in 南無 / 南无 (nā mó)']);
    expect(main.region).toBeNull();
  });

  it('removes both 听 Taiwan repeats from tīng while retaining them under tìng', () => {
    const readings = data.entries['听'];
    const main = readings?.['tīng'];
    const taiwan = readings?.['tìng'];
    if (!main || !taiwan) throw new Error('Missing reviewed 听 readings');
    const siblings = Object.values(readings ?? {});
    const senses = groupedTranslationSenses([main.originalText], main, main.pinyin, siblings);
    expect(senses).toHaveLength(4);
    expect(senses.flatMap(sense => sense.glosses.map(gloss => gloss.text))).not.toContain('to let be');
    expect(senses.flatMap(sense => sense.glosses.map(gloss => gloss.text))).not.toContain('to administer');
    expect(groupedTranslationSenses([taiwan.originalText], taiwan, taiwan.pinyin, siblings)).toHaveLength(2);
  });

  it('removes 和 conjunction from hé but preserves the single-sense huó reading', () => {
    const readings = data.entries['和'];
    const main = readings?.['hé'];
    const powder = readings?.['huó'];
    if (!main || !powder) throw new Error('Missing reviewed 和 readings');
    const siblings = Object.values(readings ?? {});
    const senses = groupedTranslationSenses([main.originalText], main, main.pinyin, siblings);
    expect(senses).toHaveLength(8);
    expect(senses[0]?.glosses.map(gloss => gloss.text)).toEqual(['to make peace']);
    expect(groupedTranslationSenses([powder.originalText], powder, powder.pinyin, siblings)).toHaveLength(1);
  });

  it('recognizes sense-scoped Taiwan usage without labeling all of 著 zhuó regional', () => {
    const readings = data.entries['著'];
    const main = readings?.['zhāo'];
    const target = readings?.['zhuó'];
    if (!main || !target) throw new Error('Missing reviewed 著 readings');
    const senses = groupedTranslationSenses([main.originalText], main, main.pinyin, Object.values(readings ?? {}));
    expect(senses).toHaveLength(3);
    expect(senses.flatMap(sense => sense.glosses.map(gloss => gloss.text))).not.toContain('a move in chess');
    expect(target.region).toBeNull();
    expect(target.senses.find(sense => sense.glosses.includes('a move in chess'))?.notes.map(note => note.text)).toContain('Taiwan reading');
  });

  it('rejects an invalid regional sibling as evidence to remove a meaning', () => {
    const readings = data.entries['会'];
    const main = readings?.['huì'];
    const taiwan = readings?.['huǐ'];
    if (!main || !taiwan) throw new Error('Missing reviewed 会 readings');
    const invalid = structuredClone(taiwan);
    const unit = invalid.sourceUnits[0];
    if (!unit) throw new Error('Missing reviewed source unit');
    unit.text = 'a changed source unit';
    expect(groupedTranslationSenses([main.originalText], main, main.pinyin, [invalid])).toHaveLength(6);
  });

  it('leaves none of the 3,260 reviewed readings without a displayed meaning', () => {
    let checked = 0;
    for (const readings of Object.values(data.entries)) {
      const siblings = Object.values(readings).filter(record => matchingReviewedTranslation(record, record.pinyin, [record.originalText]));
      for (const record of siblings) {
        const senses = groupedTranslationSenses([record.originalText], record, record.pinyin, siblings);
        expect(senses.length, `${record.pinyin}: ${record.originalText}`).toBeGreaterThan(0);
        checked += 1;
      }
    }
    expect(checked).toBe(3260);
  });

  it('separates finishing from understanding without changing either gloss', () => {
    const record = data.entries['了']!['liǎo']!;
    expect(groupedTranslationSenses([record.originalText], record, 'liǎo').map(sense => sense.glosses.map(gloss => gloss.text)))
      .toEqual([['to finish'], ['to understand (as in 了解)']]);
    expect(record.originalText).toBe('to finish; to understand (as in 了解)');
  });

  it('separates the mathematical sum from peace-making and keeps references last', () => {
    const record = data.entries['和']!['hé']!;
    const senses = groupedTranslationSenses([record.originalText], record, 'hé');
    expect(senses[0]?.glosses.map(gloss => gloss.text)).toEqual(['and', 'together with', 'with']);
    expect(senses.find(sense => sense.labels?.includes('math.'))?.glosses.map(gloss => gloss.text)).toEqual(['sum']);
    expect(senses.some(sense => sense.glosses.map(gloss => gloss.text).join('; ') === 'to make peace')).toBe(true);
    expect(senses.at(-1)?.glosses[0]?.text).toBe('old variant of 和 (hé)');
  });

  it('does not present a pronunciation note as another meaning', () => {
    const record = data.entries['和']!['huó']!;
    const senses = groupedTranslationSenses([record.originalText], record, 'huó');
    expect(senses).toHaveLength(1);
    expect(senses[0]?.notes).toEqual(['Taiwan pr. [huo4]']);
  });

  it('fails closed after a reading, English text or source partition changes', () => {
    const record = data.entries['了']!['liǎo']!;
    expect(matchingReviewedTranslation(record, 'liào', [record.originalText])).toBeNull();
    expect(matchingReviewedTranslation(record, 'liǎo', [record.originalText + ' changed'])).toBeNull();
    expect(matchingReviewedTranslation(record, 'liǎo', [record.originalText, 'another source'])).toBeNull();
    const changed = structuredClone(record);
    changed.senses[1]!.sourceUnits = changed.senses[0]!.sourceUnits;
    expect(matchingReviewedTranslation(changed, 'liǎo', [record.originalText])).toBeNull();
  });

  it('keeps reading regions distinct from a Taiwan-qualified sense in a shared reading', () => {
    expect(data.entries['和']!['hàn']!.region).toBe('tw');
    const shared = data.entries['和']!['huò']!;
    expect(shared.region).toBeNull();
    expect(shared.senses.some(sense => sense.notes.some(note => note.text === 'Taiwan reading'))).toBe(true);
    const borrowed = structuredClone(shared);
    borrowed.senses[0]!.notes.push({ text: 'unsupported', sourceUnit: 999, inherited: true });
    expect(matchingReviewedTranslation(borrowed, shared.pinyin, [shared.originalText])).toBeNull();
  });

  it('keeps the mountain and food/person meanings on their own exact 艮 readings', () => {
    const colloquial = data.entries['艮']!['gěn']!;
    const mountain = data.entries['艮']!['gèn']!;
    expect(colloquial.senses.map(sense => sense.glosses.join('; '))).toContain('tough; chewy; not crisp (of food)');
    expect(colloquial.originalText).not.toContain('trigram');
    expect(mountain.senses.map(sense => sense.glosses.join('; '))).toContain('mountain trigram ☶');
  });

  it('validates every authored runtime partition against its exact reading and original', () => {
    for (const readings of Object.values(data.entries)) for (const record of Object.values(readings)) {
      expect(matchingReviewedTranslation(record, record.pinyin, [record.originalText]), `${record.pinyin}: ${record.originalText}`).toBe(record);
    }
  });

  it('shares lazy requests and retries a failed request', async () => {
    vi.resetModules();
    const { loadReviewedTranslationSenses } = await import('./reviewed-translation-senses');
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: false }).mockResolvedValue({ ok: true, json: async () => data });
    vi.stubGlobal('fetch', fetcher);
    expect(fetcher).not.toHaveBeenCalled();
    expect(await loadReviewedTranslationSenses()).toBeNull();
    const [first, second] = await Promise.all([loadReviewedTranslationSenses(), loadReviewedTranslationSenses()]);
    expect(first).toBe(data);
    expect(second).toBe(data);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenLastCalledWith('/data/translation-senses.json');
  });
});
