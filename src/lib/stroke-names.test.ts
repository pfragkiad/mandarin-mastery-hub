import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { strokeNames } from './stroke-names';
import { radicalForm } from './radical-strokes';

afterEach(() => vi.unstubAllGlobals());
function serveStrokeData() {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    try { return new Response(readFileSync(`public${url}`)); }
    catch { return new Response(null, { status: 404 }); }
  }));
}

describe('stroke names from cnchar-order', () => {
  it('names every stroke of 门, including the compound 横折钩', async () => {
    const names = await strokeNames('门');
    expect(names?.map(stroke => stroke.name)).toEqual(['点', '竖', '横折钩']);
    expect(names?.[2]?.pinyin).toBe('héng zhé gōu');
  });

  it('keeps 很’s recorded 横折 as the complete compound name', async () => {
    const names = await strokeNames('很');
    expect(names?.[3]).toEqual({ name: '横折', pinyin: 'héng zhé' });
  });

  it('keeps 鱻’s fallback version provisional when its exact recorded source has none', async () => {
    serveStrokeData();
    const names = await strokeNames('鱻');
    expect(names).toHaveLength(33);
    expect(names?.[1]).toMatchObject({ name: '横钩', provisional: true });
  });

  it('reports 九’s second stroke as 横折弯钩, correcting cnchar-order’s conflation', async () => {
    const names = await strokeNames('九');
    expect(names?.map(stroke => stroke.name)).toEqual(['撇', '横折弯钩']);
    expect(names?.[1]?.pinyin).toBe('héng zhé wān gōu');
  });

  it('keeps the true 横斜钩 for characters like 飞', async () => {
    const names = await strokeNames('飞');
    expect(names?.[0]?.name).toBe('横斜钩');
    expect(names?.[0]?.pinyin).toBe('héng xié gōu');
  });

  it('keeps one syllable per character in the pinyin', async () => {
    const names = await strokeNames('我');
    expect(names?.length).toBe(7);
    for (const stroke of names ?? []) {
      expect(stroke.name).toBeTruthy();
      expect(stroke.pinyin.split(' ').length).toBe([...stroke.name].length);
    }
  });

  it('names 爱’s fifth stroke plain 点 (diǎn), never cnchar’s “点2” variant tag', async () => {
    const names = await strokeNames('爱');
    expect(names?.[4]?.name).toBe('点');
    expect(names?.[4]?.pinyin).toBe('diǎn');
  });

  it('names 宀 from the verified supplement, matching the radical decomposition', async () => {
    const names = await strokeNames('宀');
    expect(names?.map(stroke => stroke.name)).toEqual(['点', '点', '横钩']);
    expect(names?.map(stroke => stroke.pinyin)).toEqual(['diǎn', 'diǎn', 'héng gōu']);
  });

  it('preserves 魚’s existing 横撇 instead of replacing it with any complementary version', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    expect((await strokeNames('魚'))?.[1]).toEqual({ name: '横撇', pinyin: 'héng piě' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('adds the exact 長 sequence in its own previously unrecorded family selection', async () => {
    serveStrokeData();
    expect((await strokeNames('長', radicalForm(168, '168-kangxi')))?.map(stroke => stroke.name))
      .toEqual(['横', '竖', '横', '横', '横', '竖提', '撇', '捺']);
  });

  it('names 辶 with 横折折撇 and 捺 rather than legacy 横折 and 提捺', async () => {
    const names = await strokeNames('辶');
    expect(names?.map(stroke => stroke.name)).toEqual(['点', '横折折撇', '捺']);
    expect(names?.map(stroke => stroke.pinyin)).toEqual(['diǎn', 'héng zhé zhé piě', 'nà']);
  });
});
