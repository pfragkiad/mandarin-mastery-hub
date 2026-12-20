import { expect, it } from 'vitest';
import source from '@/data/pinyin/tone-pairs.json';
import { randomDiscoveryPair, recordedDiscoveryPairs, randomDiscoveryChange, recordedDiscoveryChanges } from './overview-tone-pair';
import type { TonePairData } from './tone-pairs';

const data = source as unknown as TonePairData;

it('samples a recorded pair with its exact representative word, retaining dictionary tones', () => {
  const groups = recordedDiscoveryPairs(data);
  expect(groups.size).toBe(20);
  const fruit = groups.get('3-3')?.find(row => row.headword === '水果');
  if (!fruit) throw new Error('Missing recorded 水果 example');
  const pick = randomDiscoveryPair({ examples: [fruit] }, undefined, () => 0);
  expect(pick).toBe(fruit);
  expect(pick?.pair).toBe('3-3');
  expect(pick?.citationTones).toEqual([3, 3]);
  expect(pick?.audio.url).toBe(fruit.audio.url);
});

it('shuffle chooses another pair and keeps recorded neutral-ending words eligible', () => {
  const neutral = data.examples.find(row => row.pair === '1-5' && row.inPairMatrix);
  const first = data.examples.find(row => row.pair === '1-1' && row.inPairMatrix);
  if (!neutral || !first) throw new Error('Missing recorded pair fixtures');
  expect(randomDiscoveryPair({ examples: [first, neutral] }, '1-1', () => 0)).toBe(neutral);
});

it('does not invent examples when recordings are absent or tones disagree with the pair', () => {
  const first = data.examples[0];
  if (!first) throw new Error('Missing recorded fixture');
  expect(randomDiscoveryPair({ examples: [] })).toBeNull();
  expect(randomDiscoveryPair({ examples: [{ ...first, audio: { ...first.audio, url: '' } }] })).toBeNull();
  expect(randomDiscoveryPair({ examples: [{ ...first, pair: '4-4', citationTones: [1, 1] }] })).toBeNull();
});

it('samples Tone changes only from the eight recorded page pools and keeps exact examples', () => {
  const groups = recordedDiscoveryChanges(data);
  expect([...groups.keys()]).toEqual(['third', 'yi-2', 'yi-4', 'bu', 'neutral-1', 'neutral-2', 'neutral-3', 'neutral-4']);
  const pick = randomDiscoveryChange(data, undefined, () => 0);
  expect(pick?.rule).toBe('third');
  expect(groups.get('third')).toContain(pick?.example);
  expect(data.examples).toContain(pick?.example);
});

it('Tone changes shuffle avoids the current rule and rejects missing recordings', () => {
  expect(randomDiscoveryChange(data, 'third', () => 0)?.rule).toBe('yi-2');
  expect(randomDiscoveryChange({ examples: [] })).toBeNull();
  expect(randomDiscoveryChange({ examples: data.examples.map(row => ({ ...row, audio: { ...row.audio, url: '' } })) })).toBeNull();
});
