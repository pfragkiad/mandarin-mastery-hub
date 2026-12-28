import { expect, it, vi } from 'vitest';
import { words, loadVocabulary } from './mandarin';
import { loadTonePairForWord } from './tone-pairs';

vi.mock('./mandarin', async importOriginal => {
  const actual = await importOriginal<typeof import('./mandarin')>();
  return { ...actual, loadVocabulary: vi.fn(actual.loadVocabulary) };
});

it('resolves the exact recorded word sound link without requesting full vocabulary', async () => {
  const word = words.find(word => word.hanzi === '水果' && word.audio?.source.includes('Yue Tan'));
  if (!word) throw new Error('Missing recorded 水果 fixture');
  const row = await loadTonePairForWord(word);
  expect(row?.vocabularyEntryId).toBe(word.id);
  expect(row?.sourceReading).toBe(word.pinyin);
  expect(row?.audio?.url).toBe(word.audio?.url);
  expect(loadVocabulary).not.toHaveBeenCalled();
});