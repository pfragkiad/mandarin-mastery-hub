import { describe, expect, it } from 'vitest';
import { rowSenses } from './record-row';

// Owner rule: the fold-out lists the rest of the meanings, and includes the primary meaning
// only when the row shows an ellipsis (its two-line lead is incomplete).
describe('List row fold-out meanings', () => {
  const full = 'fresh; bright (in color); delicious';
  it('continues after a complete primary meaning', () => {
    expect(rowSenses('fresh', full, 2, false)).toEqual([{ number: 2, text: 'bright (in color)' }, { number: 3, text: 'delicious' }]);
  });
  it('skips every sense a joined lead already shows', () => {
    expect(rowSenses('fresh; bright (in color)', full, 2, false)).toEqual([{ number: 3, text: 'delicious' }]);
  });
  it('repeats the primary meaning when it is cut by the ellipsis', () => {
    expect(rowSenses('fresh', full, 2, true).map(sense => sense.number)).toEqual([1, 2, 3]);
  });
  it('offers nothing for a single complete meaning, and the full text when that one is cut', () => {
    expect(rowSenses('one', 'one', 0, false)).toEqual([]);
    expect(rowSenses('a very long meaning', 'a very long meaning', 0, true)).toEqual([{ number: 1, text: 'a very long meaning' }]);
  });
});
