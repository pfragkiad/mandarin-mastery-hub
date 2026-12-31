import { readCatalog } from '@/test/catalog-fixture';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { associationNote, characterVariants, hydrateCharacterVariants, oneToOnePairHint, oneToOneRecordedWordHint, regionalFormSentences, regionalFormsFor, regionalTraditionalTag, regionalTraditionalTriple, relatedGroup, scriptGroup, scriptHead, selectorScriptGroup, VERIFIED_PAIR_HINT, verifiedOneToOneRow, type CharacterVariantFile } from './character-variants';
import { splitReadings, isMultiReading } from '@/components/tutor/reading-speakers';

beforeAll(() => hydrateCharacterVariants(JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8')) as CharacterVariantFile));

describe('context-dependent associations keep separate cards', () => {
  it('了 and 瞭 never share a card but stay linked as related forms', () => {
    expect(scriptGroup('了')).toEqual(['了']);
    expect(scriptHead('瞭')).toBe('瞭');
    expect(relatedGroup('瞭')).toEqual(['了', '瞭']);
  });
  it('a key with any context-dependent pair splits its whole set (发 → 發, 髮; 苏 → 囌, 蘇)', () => {
    expect(scriptGroup('发')).toEqual(['发']);
    expect(relatedGroup('髮')).toEqual(['发', '發', '髮']);
    expect(scriptGroup('苏')).toEqual(['苏']);
  });
  it('ordinary script equivalents still share one card', () => {
    expect(scriptGroup('书')).toEqual(['书', '書']);
    expect(relatedGroup('书')).toEqual([]);
  });
  it('simplified/traditional radical pair 卤 ↔ 鹵 shares one card while 滷 stays separate', () => {
    expect(scriptGroup('卤')).toEqual(['卤', '鹵']);
    expect(scriptHead('鹵')).toBe('卤');
    expect(scriptGroup('滷')).toEqual(['滷']);
    expect(relatedGroup('卤')).toEqual(['卤', '滷']);
    expect(relatedGroup('滷')).toEqual(['卤', '滷']);
  });
});

describe('"also traditional" needs a documented unchanged use', () => {
  it('了 (吃了 → 吃了) and 后 (皇后 → 皇后) are documented as unchanged', () => {
    expect(characterVariants.alsoTraditional.has('了')).toBe(true);
    expect(characterVariants.alsoTraditional.has('后')).toBe(true);
  });
  it('发 has no documented unchanged use, so it stays plain Simplified', () => {
    expect(characterVariants.alsoTraditional.has('发')).toBe(false);
  });
});

describe('one speaker per recorded reading', () => {
  it('splits "liào / liǎo" into two readings and leaves a single reading alone', () => {
    expect(splitReadings('liào / liǎo')).toEqual(['liào', 'liǎo']);
    expect(isMultiReading('liào / liǎo')).toBe(true);
    expect(isMultiReading('le')).toBe(false);
  });
  it('了 records le and liǎo, with liǎo bound to its own recording', () => {
    const catalog = readCatalog();
    expect(catalog.characters.find(row => row[0] === '了')?.[1]).toBe('le / liǎo');
    expect(catalog.readingAudio['了']?.['liǎo']).toBe('cmn-syl-liao3');
  });
});

describe('full 2013 & OpenCC variant audit coverage', () => {
  it('covers every pair in groups with either verified1to1 or associationNotes', () => {
    const file = JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8')) as CharacterVariantFile;
    let total = 0;
    let missing = 0;
    for (const [simplified, traditionals] of Object.entries(file.groups)) {
      for (const traditional of traditionals) {
        total += 1;
        if (!associationNote(simplified, traditional) && !verifiedOneToOneRow(simplified, traditional)) {
          missing += 1;
        }
      }
    }
    expect(total).toBe(2006);
    expect(missing).toBe(0);
  });

  it('records 2013 row numbers for verified 1-to-1 pairs and splits newly audited contextual pairs', () => {
    expect(verifiedOneToOneRow('书', '書')).toMatch(/^\d{4}$/);
    expect(verifiedOneToOneRow('爱', '愛')).toMatch(/^\d{4}$/);
    expect(scriptGroup('松')).toEqual(['松']);
    expect(relatedGroup('松')).toEqual(['松', '鬆']);
    expect(scriptGroup('霉')).toEqual(['霉']);
    expect(relatedGroup('霉')).toEqual(['霉', '黴']);
    expect(scriptGroup('丰')).toEqual(['丰', '豐']);
    expect(scriptGroup('广')).toEqual(['广', '廣']);
  });

  // Owner rule (2026-12-22): one-to-one correspondence, relationship type and regional
  // preference are separate facts.
  it('keeps 数/數 as a verified simplification pair', () => {
    expect(verifiedOneToOneRow('数', '數')).toBe('2999');
    expect(scriptGroup('数')).toEqual(['数', '數']);
  });
  it('treats 着/著 as context-dependent, on separate cards', () => {
    expect(associationNote('着', '著')?.classification).toBe('context_dependent_not_error');
    expect(scriptGroup('着')).toEqual(['着']);
    expect(scriptGroup('著')).toEqual(['著']);
    expect(relatedGroup('著')).toEqual(['着', '著']);
  });
  it('never groups Hong Kong with Taiwan for printed-shape pairs Hong Kong writes the mainland way', () => {
    const shared = associationNote('兑', '兌');
    expect(shared?.classification).toBe('regional_variant');
    expect(shared?.explanation).toBe('兑 and 兌 are two printed shapes of the same character, not a simplification. Mainland China and Hong Kong write 兑; Taiwan writes 兌.');
    expect(associationNote('黄', '黃')?.explanation).toBe('黄 and 黃 are two printed shapes of the same character, not a simplification. Mainland China writes 黄; Taiwan and Hong Kong write 黃.');
    const stale = Object.values(characterVariants.notes).flatMap(forms => Object.values(forms)).filter(note => note.usageCaveat?.includes('Taiwan/Hong Kong conventions use the traditional glyph'));
    expect(stale).toEqual([]);
  });
  it('explains shape pairs in plain words, naming each region and the mainland list', () => {
    // Owner, 2026-12-22: no "Appendix 1", row numbers or OpenCC in the learner sentence.
    expect(associationNote('说', '說')?.explanation).toBe('說 and 説 are two shapes of the same traditional character. Taiwan writes 說; Hong Kong writes 説, which is also the traditional form in mainland China’s official character list (2013).');
    expect(associationNote('为', '為')?.explanation).toBe('為 and 爲 are two shapes of the same traditional character. Taiwan and Hong Kong write 為; mainland China’s official character list (2013) gives 爲 as the traditional form.');
    const jargon = Object.values(characterVariants.notes).flatMap(forms => Object.values(forms)).filter(note => /Taiwan\/Hong Kong and OpenCC/.test(note.explanation ?? ''));
    expect(jargon).toEqual([]);
  });
  it('keeps printed-shape notes free of table and software names', () => {
    const shapes = Object.values(characterVariants.notes).flatMap(forms => Object.values(forms)).filter(note => note.oneToOneShape);
    expect(shapes).toHaveLength(67);
    expect(shapes.filter(note => /OpenCC|Appendix|8,105|新旧字形/.test(`${note.explanation} ${note.usageCaveat}`))).toEqual([]);
  });
  it('gives the 1-1 marker separate hints for simplification and printed-shape pairs', () => {
    expect(oneToOnePairHint('数', '數')).toBe(VERIFIED_PAIR_HINT);
    expect(oneToOnePairHint('兑', '兌')).toBe('These are a one-to-one pair: two printed shapes of the same character, not a simplification. Mainland China and Hong Kong write 兑; Taiwan writes 兌.');
    // A shape pair is never promoted to a verified simplification pair.
    expect(verifiedOneToOneRow('兑', '兌')).toBeUndefined();
    expect(oneToOnePairHint('着', '著')).toBeUndefined();
    expect(oneToOnePairHint('说', '說')).toBeUndefined();
  });
  it('marks a recorded word pair only when every changed character is verified one-to-one', () => {
    expect(oneToOneRecordedWordHint('没有', '沒有')).toContain('没 / 沒');
    expect(oneToOneRecordedWordHint('了解', '瞭解')).toBeUndefined();
    expect(oneToOneRecordedWordHint('恶心', '惡心')).toBeUndefined();
    expect(oneToOneRecordedWordHint('没有', '没')).toBeUndefined();
  });
  it('links unpaired regional forms without merging their cards', () => {
    expect(regionalFormSentences('峰')).toEqual(['Where Hong Kong writes 峯, Taiwan writes 峰.']);
    expect(regionalFormSentences('峯')).toEqual(['Where Hong Kong writes 峯, Taiwan writes 峰.']);
    expect(scriptGroup('峰')).toEqual(['峰']);
    expect(relatedGroup('峯')).toEqual([]);
  });
  it('states multiple candidates and narrower forms without claiming a one-to-one swap', () => {
    expect(regionalFormSentences('梁')).toEqual(['For 樑: Taiwan writes 梁 or 樑; Hong Kong writes 樑.']);
    expect(regionalFormSentences('参')).toContain('Where Hong Kong writes 蔘, Taiwan writes 參.');
    expect(regionalFormSentences('里')).toEqual(['Where Hong Kong writes 裏, Taiwan writes 裡.']);
  });
  it('does not repeat a regional difference its pair note already explains', () => {
    expect(regionalFormSentences('兑')).toEqual([]);
    expect(regionalFormSentences('说')).toEqual([]);
    expect(regionalFormSentences('着')).toEqual([]);
    expect(regionalFormSentences('数')).toEqual([]);
    // 説 has its own card, so 说 still links to it without repeating the sentence.
    expect(regionalFormsFor('说').map(item => item.entry.glyph)).toEqual(['說']);
    expect(regionalFormSentences('粽')).toEqual(['For 糉: Taiwan writes 粽; Hong Kong writes 粽, 糉 or 糭.']);
  });
  it('surfaces clean Simplified + Traditional (TW)/(HK) triples in the selector without merging meaning-differing pairs', () => {
    const cleanTriples: [string, string, string][] = [
      ['湿', '溼', '濕'], ['说', '說', '説'], ['卫', '衛', '衞'], ['钩', '鉤', '鈎'],
      ['娴', '嫻', '嫺'], ['缰', '韁', '繮'], ['蕴', '蘊', '藴'], ['酝', '醞', '醖'],
      ['锐', '銳', '鋭'], ['阅', '閱', '閲'], ['缊', '縕', '緼'], ['辒', '轀', '輼'],
      ['鲶', '鯰', '鮎'],
    ];
    for (const [simplified, tw, hk] of cleanTriples) {
      for (const form of [simplified, tw, hk]) {
        expect(regionalTraditionalTriple(form)).toEqual({ simplified, taiwan: tw, hongKong: hk });
        expect(selectorScriptGroup(form).slice(0, 3)).toEqual([simplified, tw, hk]);
        expect(regionalTraditionalTag(form, tw)).toBe('TW');
        expect(regionalTraditionalTag(form, hk)).toBe('HK');
        expect(regionalTraditionalTag(form, simplified)).toBeNull();
      }
    }
    // Meaning-differing (顎 jaw vs 齶 palate), context-dependent, printed-shape and regional-only pairs stay out.
    for (const excluded of ['腭', '顎', '齶', '台', '臺', '檯', '参', '參', '蔘', '里', '裏', '裡', '着', '著', '兑', '兌', '峰', '峯']) {
      expect(regionalTraditionalTriple(excluded)).toBeNull();
      expect(selectorScriptGroup(excluded)).toEqual(scriptGroup(excluded));
    }
  });
});
