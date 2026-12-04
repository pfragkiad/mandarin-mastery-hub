import { afterEach, expect, it } from 'vitest';
import { detailTrail, historyEntry, rememberStartDetails, soundTrail } from './detail-trail';

afterEach(() => { detailTrail.clear(); soundTrail.clear(); });

it('random record Details keeps the exact Start entry for Back and Close', () => {
  window.history.replaceState({ __TSR_index: 4, __TSR_key: 'start-record' }, '', '/');
  detailTrail.push({ label: 'Old card', href: '/characters?id=old' });
  rememberStartDetails();
  expect(detailTrail.get()).toEqual([{ label: 'Start', lang: 'en', href: historyEntry(), index: 4, key: 'start-record' }]);
  expect(soundTrail.get()).toEqual([]);
});

it('random sound Details uses the sound window trail and discards unrelated record returns', () => {
  window.history.replaceState({ __TSR_index: 8, __TSR_key: 'start-sound' }, '', '/');
  detailTrail.push({ label: 'Old word', href: '/vocabulary?word=old' });
  soundTrail.push({ label: 'Old sound', href: '/pinyin?s=old' });
  rememberStartDetails('sound');
  expect(soundTrail.get()).toEqual([{ label: 'Start', lang: 'en', href: historyEntry(), index: 8, key: 'start-sound' }]);
  expect(detailTrail.get()).toEqual([]);
});