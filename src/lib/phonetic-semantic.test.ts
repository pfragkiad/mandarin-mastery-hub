import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { howellRoles, shuowenRoles, soundMeaningParts, radicalPartRoles, type PartRoles } from './phonetic-semantic';

/** Every recorded shard, so the owner's examples are checked against the real source text. */
const characters: Record<string, { entries: { sourceId: string; text: string }[] }> = {};
const dir = 'public/data/etymology/glyphs';
for (const file of readdirSync(dir).filter(name => name.endsWith('.json'))) Object.assign(characters, JSON.parse(readFileSync(`${dir}/${file}`, 'utf8')).characters);
const parts = (glyph: string) => soundMeaningParts(characters[glyph]?.entries ?? []);

describe('sound and meaning parts stated by the sources', () => {
  it('shows an exact radical meaning part once, keeping its sound part separate', () => {
    const rows = parts('清');
    const grouped = radicalPartRoles(rows, ['水']);
    expect(grouped.meaningMatches).toEqual(rows);
    expect(grouped.meanings).toEqual([]);
    expect(grouped.sounds).toEqual(rows);
    expect(grouped.soundMatches).toEqual([]);
  });

  it('shows an exact radical sound part once without changing its meaning role', () => {
    const rows: PartRoles[] = [{ sourceId: 'howell', sound: '土', meaning: '才' }];
    const grouped = radicalPartRoles(rows, ['土']);
    expect(grouped.soundMatches).toEqual(rows);
    expect(grouped.sounds).toEqual([]);
    expect(grouped.meanings).toEqual(rows);
  });

  it('does not merge side forms or discard a differing source part', () => {
    expect(radicalPartRoles(parts('清'), ['氵']).meanings).toEqual(parts('清'));
    const rows = parts('傍');
    const grouped = radicalPartRoles(rows, ['旁']);
    expect(grouped.soundMatches.map(row => row.sound)).toEqual(['旁']);
    expect(grouped.sounds.map(row => row.sound)).toEqual(['㫄']);
  });
  it('reads the 青 family and other owner examples from Howell', () => {
    expect(parts('清')).toEqual([{ sourceId: 'howell', sound: '青', soundGloss: 'clean/pure', meaning: '水', gloss: 'water' }]);
    expect(parts('情')[0]).toMatchObject({ sound: '青', meaning: '心' });
    expect(parts('晴')[0]).toMatchObject({ sound: '青', meaning: '日' });
    expect(parts('河')[0]).toMatchObject({ sound: '可', meaning: '水' });
    expect(parts('想')[0]).toMatchObject({ sound: '相', meaning: '心' });
    expect(parts('判')[0]).toMatchObject({ sound: '半', meaning: '刀' });
    expect(parts('刻')[0]).toMatchObject({ sound: '亥', meaning: '刀' });
    expect(parts('跑')).toEqual([{ sourceId: 'howell', sound: '包', soundGloss: 'envelop', meaning: '足', gloss: 'leg/foot' }]);
  });

  it('reads the traditional form the simplified one borrows from (请 → 請)', () => {
    expect(parts('请')).toEqual([]);
    expect(parts('請')).toEqual([{ sourceId: 'shuowen', sound: '青', meaning: '言' }]);
  });

  it('keeps a differing Shuowen sound part as its own row, never merged', () => {
    expect(parts('傍').map(row => [row.sourceId, row.sound])).toEqual([['howell', '旁'], ['shuowen', '㫄']]);
  });

  it('marks abbreviated sound parts', () => {
    expect(parts('霅')).toEqual([{ sourceId: 'shuowen', sound: '譶', meaning: '雨', abbreviated: true }]);
  });

  it('states nothing when the note does not use a plain formula', () => {
    expect(howellRoles('The relevant oracle bone form of this character combines 子# child + 人 person → child.')).toBeNull();
    expect(howellRoles('甹# is 丂 as described in 号 (extend then bend) + 由.')).toBeNull();
    expect(howellRoles('A# one + B two + 水 water → x.')).toBeNull();
    expect(howellRoles('A pictograph of a horse.')).toBeNull();
    expect(shuowenRoles('中也。从人从中，中亦聲。')).toBeNull();
    expect(shuowenRoles('鐙中火主也。从纹，象形。从丶，丶亦聲。')).toBeNull();
    expect(parts('不存在')).toEqual([]);
  });

  it('keeps Howell’s separate sound and meaning wording, including 国’s traditional note', () => {
    expect(parts('國')).toEqual([{ sourceId: 'howell', sound: '或', soundGloss: 'enclosed land', meaning: '囗', gloss: 'circular enclosure' }]);
    expect(parts('国')).toEqual([]);
  });

  it('drops punctuation from Howell glosses and never keeps a list of meanings as one', () => {
    expect(howellRoles('As per 骨# (circulate) + 水 water. However, more follows.')).toMatchObject({ soundGloss: 'circulate', meaning: '水', gloss: 'water' });
    expect(howellRoles('叚# false + 人: *false*; *deceptive* → *temporary*.')).toEqual({ sourceId: 'howell', sound: '叚', soundGloss: 'false', meaning: '人' });
  });
});
