import { describe, expect, it } from 'vitest';
import { HANZI_LIST_MODES, parseHanziList, resolveHanziList, type HanziListKind } from './hanzi-list';

describe('plain Hanzi lists for collections', () => {
  it('reads one entry per line, taking only the first column and skipping lines without Hanzi', () => {
    const text = '\uFEFFhanzi,meaning\n他们\n\n "其他" , others\r\n木\tmù\n他们\n# my notes\n';
    expect(parseHanziList(text)).toEqual({ entries: ['他们', '其他', '木'], skipped: 2 });
  });

  it('picks the most advanced card: word, then character, then component, then radical', () => {
    const libraries: Partial<Record<HanziListKind, Record<string, string>>> = {
      Words: { '他们': 'w-1', '木': 'w-2' },
      Characters: { '木': 'Characters:木', '他': 'Characters:他', '氵': 'Characters:氵' },
      Components: { '他': 'Components:他', '氵': 'Components:氵', '亻': 'Components:亻', '冂': 'Components:冂' },
      Radicals: { '冂': 'Radicals:冂', '⼍': 'Radicals:⼍' },
    };
    const result = resolveHanziList(['他们', '木', '他', '亻', '冂', '⼍', '火星人'], (kind, hanzi) => libraries[kind]?.[hanzi]);
    expect(result.items).toEqual([
      { id: 'w-1', kind: 'Words', hanzi: '他们' },
      { id: 'w-2', kind: 'Words', hanzi: '木' },
      { id: 'Characters:他', kind: 'Characters', hanzi: '他' },
      { id: 'Components:亻', kind: 'Components', hanzi: '亻' },
      { id: 'Components:冂', kind: 'Components', hanzi: '冂' },
      { id: 'Radicals:⼍', kind: 'Radicals', hanzi: '⼍' },
    ]);
    expect(result.counts).toEqual([{ kind: 'Words', count: 2 }, { kind: 'Characters', count: 1 }, { kind: 'Components', count: 2 }, { kind: 'Radicals', count: 1 }]);
    expect(result.missing).toEqual(['火星人']);
  });

  it('keeps to the chosen type: words only or characters only', () => {
    const libraries: Partial<Record<HanziListKind, Record<string, string>>> = { Words: { '他们': 'w-1', '木': 'w-2' }, Characters: { '木': 'Characters:木', '他': 'Characters:他' }, Components: { '亻': 'Components:亻' } };
    const lookup = (kind: HanziListKind, hanzi: string) => libraries[kind]?.[hanzi];
    const words = resolveHanziList(['他们', '木', '他', '亻'], lookup, HANZI_LIST_MODES.words);
    expect([words.items.map(item => item.id), words.missing]).toEqual([['w-1', 'w-2'], ['他', '亻']]);
    const characters = resolveHanziList(['他们', '木', '他', '亻'], lookup, HANZI_LIST_MODES.characters);
    expect([characters.items.map(item => item.id), characters.missing]).toEqual([['Characters:木', 'Characters:他'], ['他们', '亻']]);
  });
});
