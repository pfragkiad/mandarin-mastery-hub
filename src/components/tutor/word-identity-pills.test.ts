import { describe, expect, it } from 'vitest';
import { words } from '@/lib/mandarin';
import { wordHskPill } from './word-identity-pills';

// The detail card and grid card share this pill, so 爸爸 (HSK 3.0 level 1, official ID 3) reads the same in both.
describe('wordHskPill', () => {
  it('merges the recorded level and official ID into one HSK pill', () => {
    const baba = words.find(w => w.hanzi === '爸爸' && w.entry?.hskLevel === 1);
    expect(baba).toBeDefined();
    expect(wordHskPill(baba!)?.label).toBe(`HSK L1/#${baba!.hskId}`);
  });
  // HSK 3.0 records the advanced band as the single number 7 while naming it "7-9", so the pill
  // must never print a bare "L7"; data-contract's formatHskLevel owns that mapping.
  it('names the advanced band L7-9', () => {
    const seven = words.find(w => w.entry?.hskLevel === 7 && w.hskId != null);
    expect(seven).toBeDefined();
    expect(wordHskPill(seven!)?.label).toBe(`HSK L7-9/#${seven!.hskId}`);
  });
});
