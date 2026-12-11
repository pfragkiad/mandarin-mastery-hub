// The three character-frequency sources stay independent: each rank is the source's own,
// by exact glyph, and a glyph a source does not list is unranked there (never zero/borrowed).
import { describe, expect, it } from 'vitest';
import usage from '../../public/data/usage-order.json';
import { characterFrequency, hydrateUsageOrder, parseRankSource, sortByUsage, usageRank, usageRankMatches, type UsageOrderFile } from './usage-frequency';

hydrateUsageOrder(usage as unknown as UsageOrderFile);
const entry = (hanzi: string) => ({ id: `Characters:${hanzi}`, hanzi });

describe('character frequency sources', () => {
  it('reads 啥 as Written #2,082, SUBTLEX #1,060 and Chipola #568', () => {
    expect(characterFrequency('啥', 'written', true)?.rank).toBe(2082);
    expect(characterFrequency('啥', 'subtlex', true)?.rank).toBe(1060);
    expect(characterFrequency('啥', 'chipola', true)?.rank).toBe(568);
  });
  it('keeps percent as the individual 0–100 share, not corpus coverage', () => {
    expect(characterFrequency('啥', 'subtlex', true)?.percent).toBeCloseTo(0.0093272794, 9);
    expect(characterFrequency('啥', 'chipola', true)?.percent).toBeCloseTo(0.0221231905, 9);
  });
  it('defaults to Written and accepts only the recorded source IDs', () => {
    expect(parseRankSource(undefined)).toBe('written');
    expect(parseRankSource('average')).toBe('written');
    expect(parseRankSource('chipola')).toBe('chipola');
    expect(usageRank(entry('啥'), 'Characters', true)).toBe(2082);
  });
  it('leaves a glyph a source does not list unranked instead of borrowing a rank', () => {
    const sources = (usage as unknown as UsageOrderFile).characterFrequencySources!;
    const onlyWritten = Object.keys(sources.written!.characters).find(glyph => !(glyph in sources.chipola!.characters))!;
    expect(characterFrequency(onlyWritten, 'written', true)).not.toBeNull();
    expect(characterFrequency(onlyWritten, 'chipola', true)).toBeNull();
    expect(usageRank(entry(onlyWritten), 'Characters', true, 'chipola')).toBeNull();
    expect(usageRankMatches('Characters', usageRank(entry(onlyWritten), 'Characters', true, 'chipola'), 'unranked')).toBe(true);
  });
  it('sorts and filters by the chosen source and never changes component ranks', () => {
    // 啥 falls in 501–1,000 for Chipola but 2,001–3,500 for Written.
    expect(usageRankMatches('Characters', usageRank(entry('啥'), 'Characters', true, 'chipola'), '501-1000')).toBe(true);
    expect(usageRankMatches('Characters', usageRank(entry('啥'), 'Characters', true, 'written'), '501-1000')).toBe(false);
    expect(sortByUsage([entry('的'), entry('我')], 'Characters', true, 'subtlex').map(e => e.hanzi)).toEqual(['我', '的']);
    expect(sortByUsage([entry('我'), entry('的')], 'Characters', true, 'written').map(e => e.hanzi)).toEqual(['的', '我']);
    const component = { id: 'Components:口', hanzi: '口' };
    expect(usageRank(component, 'Components', true, 'chipola')).toBe(usageRank(component, 'Components', true));
  });
});
