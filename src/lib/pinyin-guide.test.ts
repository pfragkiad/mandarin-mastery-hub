import { describe, expect, it } from 'vitest';
import { loadPinyinData, recordingFor, allSounds, randomRecordedSyllable, recordedTones, checkTyped, hasRecording, missingRecordings, matchesInitial, matchesSyllable, parsePinyin, soundAlikes, soundChartSummary, toneMark, type PinyinData } from './pinyin-guide';

const rec = { url: '/x.mp3', ms: 900 };
const data: PinyinData = {
  syllables: [
    { base: 'zhi', initial: 'zh', final: 'i', tones: [1, 2, 3, 4, 5], note: null },
    { base: 'zi', initial: 'z', final: 'i', tones: [1, 3, 4, 5], note: null },
    { base: 'ji', initial: 'j', final: 'i', tones: [1, 2, 3, 4], note: null },
    { base: 'lü', initial: 'l', final: 'ü', tones: [2, 3, 4], note: null },
    { base: 'lu', initial: 'l', final: 'u', tones: [1, 2, 3, 4], note: null },
  ],
  recordings: { zhi1: rec, zhi2: rec, zhi3: rec, zhi4: rec, zi1: rec, zi3: rec, zi4: rec, ji1: rec, ji2: rec, ji3: rec, ji4: rec, 'lü3': rec, 'lü4': rec, lu3: rec, lu4: rec, zhi5: rec },
  inventorySource: { name: 'CC-CEDICT', url: '', license: '' },
  audioSource: { name: 'audio-cmn', url: '', license: '' },
};

describe('pinyin input', () => {
  it('accepts tone marks, numbers, v and u: for ü', () => {
    expect(parsePinyin('rén')).toEqual({ base: 'ren', tone: 2 });
    expect(parsePinyin('ren2')).toEqual({ base: 'ren', tone: 2 });
    expect(parsePinyin('lv4')).toEqual({ base: 'lü', tone: 4 });
    expect(parsePinyin('lu:4')).toEqual({ base: 'lü', tone: 4 });
    expect(parsePinyin('jü3')).toEqual({ base: 'ju', tone: 3 });
    expect(parsePinyin('má3')).toBeNull();
  });
  it('places tone marks on the right vowel', () => {
    expect(toneMark('lü', 3)).toBe('lǚ');
    expect(toneMark('liu', 2)).toBe('liú');
    expect(toneMark('hui', 4)).toBe('huì');
    expect(toneMark('zhou', 1)).toBe('zhōu');
  });
  it('searches by prefix, or by exact attested tone', () => {
    expect(matchesSyllable(data.syllables[0]!, 'zh')).toBe(true);
    expect(matchesSyllable(data.syllables[1]!, 'zi2')).toBe(false);
    expect(matchesInitial(data.syllables[2]!, 'group:3')).toBe(true);
  });
});

describe('recordings', () => {
  it('never plays the neutral tone, even if a file is listed', () => {
    expect(hasRecording(data, 'zhi', 5)).toBe(false);
    expect(allSounds(data).some(s => s.tone === 5)).toBe(false);
  });
  it('lists only real sound-alikes recorded in the same tone', () => {
    expect(soundAlikes(data, 'zhi', 1)).toEqual(['ji', 'zi']);
    expect(soundAlikes(data, 'zhi', 2)).toEqual(['ji']); // zi has no 2nd tone recording
    expect(soundAlikes(data, 'lü', 3)).toEqual(['lu']);
  });
});

describe('typed answers', () => {
  it('grades syllable and tone; a missing tone is a prompt, not a mistake', () => {
    expect(checkTyped('zhi1', 'zhi', 1).verdict).toBe('correct');
    expect(checkTyped('zhī', 'zhi', 1).verdict).toBe('correct');
    expect(checkTyped('zhi4', 'zhi', 1).verdict).toBe('wrong-tone');
    expect(checkTyped('zi1', 'zhi', 1).verdict).toBe('wrong');
    expect(checkTyped('zhi', 'zhi', 1).verdict).toBe('missing-tone');
    expect(checkTyped('42', 'zhi', 1).verdict).toBe('invalid');
  });
});

describe('shipped pinyin sidecars', () => {
  it('uses the owner-confirmed gē clip while retaining its original source label', async () => {
    const data = await loadPinyinData();
    expect(data.recordings['ge1']).toMatchObject({
      word: '歌', reading: 'gē',
      url: '/__l5e/assets-v1/96a0dd64-db3a-4f12-802c-ee97f11a8047/cmn-638fb020bd58.mp3',
      sourceFiles: [{ reading: 'gēge', file: 'cmn-ad8978af.mp3' }],
      listeningReview: { reviewer: 'owner', observedReading: 'gē', matchesExpectedReading: true },
    });
    const review = (await import('../../importer/data/hsk-audio/pinyin-listening-review.json')).default;
    for (const row of review.reviews.slice(1)) {
      const sound = parsePinyin(row.expectedReading)!;
      expect(recordingFor(data, sound.base, sound.tone!)?.url).not.toBe(row.attachment.url);
    }
  });
  it('prefers the exact Yue Tan clips while retaining uncovered sounds and neutral recordings', async () => {
    const data = await loadPinyinData();
    const preferred = (await import('@/data/pinyin/preferred-audio.json')).default.recordings;
    const original = (await import('@/data/pinyin/audio.json')).default.recordings;
    const neutral = (await import('@/data/pinyin/neutral-audio.json')).default.recordings;
    expect(data.recordings['pa4']).toMatchObject({
      word: '怕', reading: 'pà', speaker: 'Yue Tan',
      url: '/__l5e/assets-v1/6e070dd8-e655-408a-b9f7-5be0a08f1444/hsk3-0e09ad48dd81999e.mp3',
      license: 'CC BY-SA 3.0 US',
    });
    expect(missingRecordings(data)).toEqual([]);
    expect(Object.keys(data.recordings)).toEqual(Object.keys(original));
    for (const [id, clip] of Object.entries(original)) {
      expect(data.recordings[id]).toEqual((preferred as Record<string, unknown>)[id] ?? clip);
    }
    expect(data.neutral).toEqual(neutral);
    expect(data.recordings['pa4']?.url).not.toBe(data.recordings['pai4']?.url);
  });
  it('have a recording for every attested tone 1–4 (incl. shang, sha, shi, xi, zhen)', async () => {
    const inventory = (await import('@/data/pinyin/inventory.json')).default;
    const audio = (await import('@/data/pinyin/audio.json')).default;
    const data = { syllables: inventory.syllables as never, recordings: audio.recordings as never };
    expect(missingRecordings(data)).toEqual([]);
    expect(Object.keys(audio.recordings)).toHaveLength(1288);
    for (const id of ['shang1', 'shang3', 'shang4', 'sha1', 'shi4', 'xi1', 'zhen1']) expect(audio.recordings).toHaveProperty(id);
  });
  it('flags a half-imported recording list instead of silently showing no recordings', () => {
    const data = { syllables: [{ base: 'shang', initial: 'sh', final: 'ang', tones: [1, 3, 4, 5], note: null }] as never, recordings: {} };
    expect(missingRecordings(data)).toEqual(['shang1', 'shang3', 'shang4']);
  });
});

describe('Start page random sound', () => {
  // Only zhi5 is "recorded" for a tone-5-only syllable: neutral tones never count.
  const sparse: PinyinData = { ...data, syllables: [...data.syllables, { base: 'm', initial: 'm', final: '', tones: [5], note: null }], recordings: { ...data.recordings, m5: rec } };
  it('never picks a syllable without at least one recorded tone', () => {
    for (let i = 0; i < 50; i++) {
      const picked = randomRecordedSyllable(sparse, undefined, () => i / 50)!;
      expect(picked.base).not.toBe('m');
      expect(recordedTones(sparse, picked).length).toBeGreaterThan(0);
    }
  });
  it('offers only recorded tones, never the neutral tone', () => {
    expect(recordedTones(data, data.syllables[0]!)).toEqual([1, 2, 3, 4]);
    expect(recordedTones(data, data.syllables[3]!)).toEqual([3, 4]);
  });
  it('shuffles to a different syllable when another exists', () => {
    for (let i = 0; i < 20; i++) expect(randomRecordedSyllable(data, 'ji', () => i / 20)!.base).not.toBe('ji');
  });
});

describe('neutral-tone recordings', () => {
  const word = { url: '/ba.mp3', ms: 800, word: '吧', reading: 'ba', entryId: 'w', hskIndex: 4, source: 'Shtooka', license: 'CC BY-SA 3.0 US', recordingKind: 'word' };
  const withNeutral: PinyinData = { ...data, syllables: [...data.syllables, { base: 'ba', initial: 'b', final: 'a', tones: [1, 5], note: null }], recordings: { ...data.recordings, ba1: rec }, neutral: { ba5: word } };
  it('plays a neutral tone only from a word recorded in that reading', () => {
    expect(hasRecording(withNeutral, 'ba', 5)).toBe(true);
    expect(recordingFor(withNeutral, 'ba', 5)?.url).toBe('/ba.mp3');
    // A tone-5 clip in the syllable set (withdrawn by audio-cmn) still never counts.
    expect(hasRecording(withNeutral, 'zhi', 5)).toBe(false);
  });
  it('keeps games and the Start card on tones 1-4', () => {
    expect(allSounds(withNeutral).some(s => s.tone === 5)).toBe(false);
    expect(recordedTones(withNeutral, withNeutral.syllables.at(-1)!)).toEqual([1]);
  });
});

describe('sound chart summary', () => {
  it('counts only attested syllables, exactly recorded sounds and the groups that hold them', () => {
    // zhi/zi/ji/lü/lu: 15 tone 1-4 clips; the stale zhi5 entry in the syllable set
    // is not a recording, so it never inflates the count.
    expect(soundChartSummary(data)).toEqual({ syllables: 5, sounds: 15, groups: 4 });
  });
  it('adds a neutral word recording and its group once one exists', () => {
    const word = { url: '/ba.mp3', ms: 800, word: '吧', reading: 'ba', entryId: 'w', hskIndex: 4, source: 'Shtooka', license: 'CC BY-SA 3.0 US', recordingKind: 'word' };
    const withNeutral: PinyinData = { ...data, syllables: [...data.syllables, { base: 'ba', initial: 'b', final: 'a', tones: [1, 5], note: null }], recordings: { ...data.recordings, ba1: rec }, neutral: { ba5: word } };
    expect(soundChartSummary(withNeutral)).toEqual({ syllables: 6, sounds: 17, groups: 5 });
  });
});

describe('neutral-audio.json', () => {
  it('lists exactly the thirteen single-character words recorded in a neutral reading', async () => {
    const neutral = (await import('@/data/pinyin/neutral-audio.json')).default.recordings as Record<string, { word: string }>;
    expect(Object.fromEntries(Object.entries(neutral).map(([id, r]) => [id, r.word]))).toEqual({
      a5: '啊', ba5: '吧', de5: '的', guo5: '过', la5: '啦', le5: '了', ma5: '吗', men5: '们', ne5: '呢', tou5: '头', wa5: '哇', zhe5: '着', zi5: '子',
    });
  });
});
