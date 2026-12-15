import { describe, expect, it } from 'vitest';
import { rowAdditionalMeaningCount, rowSenses, rowToolsNeedMenu } from './record-row';

// Owner rule: the fold-out lists the rest of the meanings, and includes the primary meaning
// only when the row shows an ellipsis (its two-line lead is incomplete).
describe('List row fold-out meanings', () => {
  const full = 'fresh; bright (in color); delicious';
  it('continues after a complete primary meaning', () => {
    expect(rowSenses('fresh', full, 2, false)).toEqual([{ number: 2, text: 'bright (in color)' }, { number: 3, text: 'delicious' }]);
  });
  it('skips every sense a joined lead already shows', () => {
    expect(rowSenses('fresh; bright (in color)', full, 2, false)).toEqual([{ number: 2, text: 'delicious' }]);
  });
  it('numbers the items after a three-gloss primary meaning as 2, 3, 4', () => {
    const lead = "of; ~'s (possessive particle); (used after an attribute when it modifies a noun)";
    const rest = ['(used at the end of a declarative sentence for emphasis)', '(used after a noun to form a nominal expression)', 'also pr. di in poetry and songs'];
    const complete = [lead, ...rest].join('; ');
    expect(rowSenses(lead, complete, 3, false)).toEqual(rest.map((text, index) => ({ number: index + 2, text })));
    expect(rowSenses(lead, complete, 3, true)).toEqual([{ number: 1, text: lead }, ...rest.map((text, index) => ({ number: index + 2, text }))]);
  });
  it('repeats the primary meaning when it is cut by the ellipsis', () => {
    expect(rowSenses('fresh', full, 2, true).map(sense => sense.number)).toEqual([1, 2, 3]);
  });
  it('counts the three displayed additional items even when the card preview reports two', () => {
    const lead = "of; ~'s (possessive particle); (used after an attribute when it modifies a noun)";
    const rest = ['(used at the end of a declarative sentence for emphasis)', '(used after a noun to form a nominal expression)', 'also pr. di in poetry and songs'];
    const complete = [lead, ...rest].join('; ');
    expect(rowAdditionalMeaningCount(rowSenses(lead, complete, 2, false))).toBe(3);
    expect(rowAdditionalMeaningCount(rowSenses(lead, complete, 2, true))).toBe(3);
  });
  it('does not count revealing a clipped primary as an additional meaning', () => {
    expect(rowAdditionalMeaningCount(rowSenses('one', 'one', 0, true))).toBe(0);
  });
  it('offers nothing for a single complete meaning, and the full text when that one is cut', () => {
    expect(rowSenses('one', 'one', 0, false)).toEqual([]);
    expect(rowSenses('a very long meaning', 'a very long meaning', 0, true)).toEqual([{ number: 1, text: 'a very long meaning' }]);
  });
});

// Owner rule: all actions own a single header line; fold only if they exceed the full
// record width. Trace and Recall never enter it, and the bookmark stays
// the rightmost control. The decision uses the measured button width, never a screen width.
describe('List row action rail', () => {
  const allButtons = 222; // six 32px buttons with 6px gaps
  it('keeps every button inline while the row has room for all of them', () => {
    expect(rowToolsNeedMenu(allButtons, 1200)).toBe(false);
    expect(rowToolsNeedMenu(allButtons, 443)).toBe(false);
    expect(rowToolsNeedMenu(allButtons, 350)).toBe(false);
    expect(rowToolsNeedMenu(allButtons, 222)).toBe(false);
  });
  it('folds the secondary actions once they would crowd the record', () => {
    expect(rowToolsNeedMenu(allButtons, 220)).toBe(true);
    expect(rowToolsNeedMenu(allButtons, 180)).toBe(true);
  });
});
