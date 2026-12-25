import { describe, expect, it } from 'vitest';
import { addOwnEntries, mergeOwnEntries, numberedPinyin, ownEntryDraft, ownEntryWord, parseOwnEntryList, restoreOwnEntries } from './own-entries';

describe('own entries', () => {
  it('turns numbered pinyin into tone marks, with 5 as the neutral tone', () => {
    expect(numberedPinyin('chi1 fan4')).toMatchObject({ ok: true, pinyin: 'chī fàn', syllables: 2 });
    expect(numberedPinyin('ma5')).toMatchObject({ ok: true, pinyin: 'ma' });
    expect(numberedPinyin('nv3')).toMatchObject({ ok: true, pinyin: 'nǚ' });
    expect(numberedPinyin('lu:4')).toMatchObject({ ok: true, pinyin: 'lǜ' });
  });
  it('keeps spaces as word separators and joins syllables typed together', () => {
    expect(numberedPinyin('zhong1guo2 ren2')).toMatchObject({ ok: true, pinyin: 'zhōngguó rén', syllables: 3 });
    expect(numberedPinyin('xi1an1')).toMatchObject({ ok: true, pinyin: "xī'ān" });
    expect(numberedPinyin('Bei3jing1')).toMatchObject({ ok: true, pinyin: 'Běijīng' });
  });
  it('rejects pinyin without a tone number on every syllable', () => {
    expect(numberedPinyin('chi fan4').ok).toBe(false);
    expect(numberedPinyin('chī').ok).toBe(false);
    expect(numberedPinyin('chi6').ok).toBe(false);
    expect(numberedPinyin('').ok).toBe(false);
  });
  it('needs Hanzi, one syllable per character and a translation', () => {
    expect(ownEntryDraft('打卡', 'da3 ka3', ' to clock in ')).toEqual({ ok: true, draft: { hanzi: '打卡', pinyin: 'dǎ kǎ', numbered: 'da3 ka3', meaning: 'to clock in' } });
    expect(ownEntryDraft('打卡', 'da3', 'to clock in')).toMatchObject({ ok: false, field: 'pinyin' });
    expect(ownEntryDraft('daka', 'da3 ka3', 'to clock in')).toMatchObject({ ok: false, field: 'hanzi' });
    expect(ownEntryDraft('打卡', 'da3 ka3', ' ')).toMatchObject({ ok: false, field: 'meaning' });
    expect(ownEntryDraft('一点儿', 'yi4 dian3 r5', 'a little')).toMatchObject({ ok: true });
  });
  it('reads a pasted list of Hanzi | pinyin | translation lines one by one', () => {
    const rows = parseOwnEntryList('唛 | mai4 | mark; label\n\n打卡｜da3ka3｜to clock in\n电脑\n书 | shu | book');
    expect(rows.map(row => row.result.ok)).toEqual([true, true, false, false]);
    expect(rows[0]?.result).toMatchObject({ draft: { hanzi: '唛', pinyin: 'mài', meaning: 'mark; label' } });
    expect(rows[1]?.result).toMatchObject({ draft: { pinyin: 'dǎkǎ' } });
  });
  it('keeps one entry per written form and reading, and builds a word card from it', () => {
    let n = 0;
    const first = addOwnEntries([], [{ hanzi: '唛', pinyin: 'mài', numbered: 'mai4', meaning: 'mark' }], () => `id${n += 1}`, 'now');
    const again = addOwnEntries(first.entries, [{ hanzi: '唛', pinyin: 'mài', numbered: 'mai4', meaning: 'label' }, { hanzi: '唛', pinyin: 'mà', numbered: 'ma4', meaning: 'other' }], () => `id${n += 1}`, 'now');
    expect(again.ids).toEqual(['own:id1', 'own:id2']);
    expect(again.entries.map(entry => entry.meaning)).toEqual(['label', 'other']);
    expect(ownEntryWord(again.entries[0]!)).toMatchObject({ id: 'own:id1', hanzi: '唛', pinyin: 'mài', meaning: 'label', entryKind: 'word' });
  });
  it('drops malformed stored entries and never overwrites a local entry on merge', () => {
    const restored = restoreOwnEntries({ entries: [{ id: 'own:a', hanzi: '唛', pinyin: 'mài', meaning: 'mark' }, { id: 'word-1', hanzi: '书', pinyin: 'shū', meaning: 'book' }, { id: 'own:b', hanzi: '', pinyin: 'x', meaning: 'y' }, 3] }, 'now');
    expect(restored.map(entry => entry.id)).toEqual(['own:a']);
    const merged = mergeOwnEntries(restored, [{ ...restored[0]!, meaning: 'changed' }, { id: 'own:c', hanzi: '卡', pinyin: 'kǎ', numbered: 'ka3', meaning: 'card', createdAt: 'now' }]);
    expect(merged.map(entry => [entry.id, entry.meaning])).toEqual([['own:a', 'mark'], ['own:c', 'card']]);
  });
});
