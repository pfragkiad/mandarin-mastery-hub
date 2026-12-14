import { readCatalog } from '@/test/catalog-fixture';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { associationNote, characterVariants, hydrateCharacterVariants, relatedGroup, scriptGroup, scriptHead, verifiedOneToOneRow, type CharacterVariantFile } from './character-variants';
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
});
