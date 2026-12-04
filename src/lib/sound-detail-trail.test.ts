import { afterEach, expect, it } from 'vitest';
import { detailTrail, historyEntry, rememberSoundDetail, soundTrail } from './detail-trail';

afterEach(() => { detailTrail.clear(); soundTrail.clear(); });

it('retains earlier sounds and the exact selected tone when a sound opens record details', () => {
  window.history.replaceState({ __TSR_index: 10, __TSR_key: 'bing' }, '', '/pinyin?s=bing&t=1');
  soundTrail.push({ label: 'bīng', href: historyEntry() });
  window.history.replaceState({ __TSR_index: 11, __TSR_key: 'ping' }, '', '/pinyin?s=ping&t=1');
  rememberSoundDetail('pīng');
  expect(detailTrail.get().map(step => [step.label, step.index, step.key])).toEqual([
    ['bīng', 10, 'bing'], ['pīng', 11, 'ping'],
  ]);
  expect(detailTrail.get().at(-1)?.href).toBe(historyEntry());
  // Capture and quick-card handlers must not overwrite the inherited chain.
  rememberSoundDetail('pīng');
  expect(detailTrail.get()).toHaveLength(2);
  expect(soundTrail.get().map(step => step.label)).toEqual(['bīng']);
});