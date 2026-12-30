import { readCatalog } from '@/test/catalog-fixture';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import preferred from '@/data/pinyin/preferred-audio.json';
import original from '@/data/pinyin/audio.json';

import { audioCandidates, pickMandarinVoice, clampRate, SLOW_RATE, pronunciationRate, pronunciationAvailable, playPronunciation, loadSyllableRecordings } from './audio';
import wordRecordingConflicts from '@/data/pinyin/word-recording-conflicts.json';
import { characterAudioRequest, characterRecording, hydrateCatalog, isNeutralReading } from './catalog-store';
const preferredById = preferred.recordings as Record<string, { url: string; source: string; license: string; recordingKind: string }>;
const originalById = original.recordings as Record<string, { url: string }>;
const selectedUrl = (id: string) => (preferredById[id] ?? originalById[id])!.url;
const rec = { url: '/api/media/a.mp3', source: 'Shtooka', license: 'CC BY-SA 3.0 US', recordingKind: 'word' };
const char = { url: '/api/media/zhong1.mp3', source: 'audio-cmn', license: 'CC BY-SA 3.0', recordingKind: 'syllable', glyph: '中', reading: 'zhōng' };
describe('Audio fallback order', () => {
  const reportedZhi = { ...rec, url: '/__l5e/assets-v1/9c7c4d8f-ec3d-46b7-899a-a44aa7bf65c6/cmn-97e234dd55bd.mp3' };
  const reportedHai = { ...rec, url: '/__l5e/assets-v1/98dc819c-9845-4174-a9ed-d899133f5316/cmn-5d26e0f8d773.mp3' };
  const syllable = (id: string) => ({ kind: 'recording', tier: 'character-reading', attachment: { url: selectedUrl(id), source: preferredById[id]?.source ?? 'audio-cmn / Chen Wang', recordingKind: preferredById[id]?.recordingKind ?? 'syllable' } });
  it('keeps a source-conflicting clip until an exact recording of the reading is known', () => {
    expect(audioCandidates({ text: '只', reading: 'zhī', audio: reportedZhi })[0]).toMatchObject({ tier: 'attached', attachment: reportedZhi });
  });
  it('sets aside every one-character word clip the source index labels with another reading', async () => {
    await loadSyllableRecordings();
    for (const request of [
      { text: '只', reading: 'zhī', audio: reportedZhi },
      { text: '只', reading: 'zhī', audio: reportedZhi, characterAudio: [{ ...char, glyph: '只', reading: 'zhǐ' }] },
    ]) expect(audioCandidates(request)[0]).toMatchObject(syllable('zhi1'));
    expect(audioCandidates({ text: '还', reading: 'hái', audio: reportedHai })[0]).toMatchObject(syllable('hai2'));
    // The generated list drives the rule: every tone 1–4 conflict resolves to its own syllable.
    const tones: Record<string, string> = { 'gē': 'ge1', 'hái': 'hai2', 'nǎ': 'na3', 'zhī': 'zhi1', 'cháng': 'chang2', 'dé': 'de2', 'wéi': 'wei2' };
    const toned = wordRecordingConflicts.conflicts.filter(c => !isNeutralReading(c.reading));
    for (const c of toned) {
      expect(tones[c.reading], `${c.word} ${c.reading}`).toBeDefined();
      expect(audioCandidates({ text: c.word, reading: c.reading, audio: { ...rec, url: `/x/${c.file}` } })[0]).toMatchObject(syllable(tones[c.reading]!));
    }
  });
  it('keeps a conflicting neutral-tone clip when no other exact recording exists, and swaps it when one does', async () => {
    await loadSyllableRecordings();
    const le = wordRecordingConflicts.conflicts.find(c => c.word === '了')!;
    const attached = { ...rec, url: `/x/${le.file}` };
    expect(audioCandidates({ text: '了', reading: 'le', audio: attached })[0]).toMatchObject({ tier: 'attached', attachment: attached });
    const de = { ...char, glyph: '地', reading: 'de', url: '/x/de5.mp3' };
    const di = wordRecordingConflicts.conflicts.find(c => c.word === '地')!;
    expect(audioCandidates({ text: '地', reading: 'de', audio: { ...rec, url: `/x/${di.file}` }, characterAudio: [de] })[0]).toMatchObject({ tier: 'character-reading', attachment: de });
  });
  it('plays the exact syllable for a one-character word without a recording instead of browser speech', async () => {
    await loadSyllableRecordings();
    expect(audioCandidates({ text: '还', reading: 'huán', audio: null })[0]).toMatchObject(syllable('huan2'));
    expect(audioCandidates({ text: '还', reading: 'huán', audio: null, characterAudio: [{ ...char, glyph: '还', reading: 'hái' }] })[0]).toMatchObject(syllable('huan2'));
  });
  it('uses the owner-approved Yue Tan pà clip with its own source and licence', async () => {
    await loadSyllableRecordings();
    expect(audioCandidates({ text: '帕', reading: 'pà' })[0]).toMatchObject({
      kind: 'recording', attachment: {
        url: '/__l5e/assets-v1/6e070dd8-e655-408a-b9f7-5be0a08f1444/hsk3-0e09ad48dd81999e.mp3',
        source: 'audio-cmn / Shtooka (cmn-caen-tan) / Yue Tan',
        license: 'CC BY-SA 3.0 US', recordingKind: 'word',
      },
    });
    expect(selectedUrl('pai4')).not.toBe(selectedUrl('pa4'));
  });
  it('retains the confirmed gē attachment despite the preserved conflicting source label', async () => {
    await loadSyllableRecordings();
    const confirmed = { ...rec, source: 'audio-cmn / Shtooka (cmn-caen-tan) / Yue Tan',
      url: '/__l5e/assets-v1/96a0dd64-db3a-4f12-802c-ee97f11a8047/cmn-638fb020bd58.mp3' };
    expect(audioCandidates({ text: '歌', reading: 'gē', audio: confirmed })[0]).toMatchObject({
      kind: 'recording', tier: 'attached', attachment: confirmed,
    });
  });
  it('does not present the reviewed full-tone word clips as neutral-reading recordings', () => {
    const fixtures = [
      { file: 'level-5.json', id: '89675cda-481b-5aae-b640-b9b3529880a3', text: '精神', reading: 'jīngshen' },
      { file: 'level-6-part-1.json', id: '67fabf65-98a8-5df3-bd51-ae78cf87edb3', text: '地道', reading: 'dìdao' },
    ];
    for (const fixture of fixtures) {
      const entries = JSON.parse(readFileSync(`src/data/vocabulary/${fixture.file}`, 'utf8')) as { id: string; pinyinDisplay: string; audio: null }[];
      const entry = entries.find(e => e.id === fixture.id)!;
      expect(entry.pinyinDisplay).toBe(fixture.reading);
      expect(entry.audio).toBeNull();
      expect(audioCandidates({ text: fixture.text, reading: fixture.reading, audio: entry.audio }).map(c => c.kind)).toEqual(['tts']);
    }
  });
  it('qualifies reviewed recordings by their actual reading and rejects other alternatives', async () => {
    await loadSyllableRecordings();
    const review = JSON.parse(readFileSync('importer/data/hsk-audio/pinyin-application-review.json', 'utf8')).rows as {
      entryId: string; observedReading: string; recordedEntry: { simplified: string }; applied: { pinyinDisplay: string; audio: typeof rec & { reading?: string } | null };
    }[];
    for (const glyph of ['谁', '熟', '买卖', '媳妇', '费用', '教训']) {
      const row = review.find(r => r.recordedEntry.simplified === glyph)!;
      const request = { text: glyph, reading: row.applied.pinyinDisplay, audio: row.applied.audio };
      expect(audioCandidates(request)[0]).toMatchObject({ tier: 'attached', label: `Recording · ${row.observedReading}` });
      const secondary = row.applied.pinyinDisplay.split('/').map(s => s.trim()).find(s => s !== row.observedReading)!;
      expect(audioCandidates({ ...request, reading: secondary }).some(c => c.kind === 'recording' && c.attachment.url === row.applied.audio!.url)).toBe(false);
    }
    const outside = review.find(r => r.recordedEntry.simplified === '外边')!;
    expect(audioCandidates({ text: '外边', reading: outside.applied.pinyinDisplay, audio: outside.applied.audio })[0])
      .toMatchObject({ label: 'Recording · wàibiān', tier: 'attached' });
    expect(audioCandidates({ text: '外边', reading: 'wàibian', audio: outside.applied.audio }).map(c => c.kind)).toEqual(['tts']);
  });
  it('leaves unlisted attachments, multi-character words and toneless readings alone', async () => {
    await loadSyllableRecordings();
    expect(audioCandidates({ text: '还', reading: 'huán', audio: rec })[0]).toMatchObject({ tier: 'attached', attachment: rec });
    expect(audioCandidates({ text: '只', reading: 'zhǐ', audio: reportedZhi })[0]).toMatchObject({ tier: 'attached', attachment: reportedZhi });
    expect(audioCandidates({ text: '中国', reading: 'zhōngguó' }).map(c => c.kind)).toEqual(['tts']);
    expect(audioCandidates({ text: '吗', reading: 'ma' }).map(c => c.kind)).toEqual(['tts']);
  });
  it('does not substitute a character primary recording for a different word reading', () => {
    expect(audioCandidates({ text: '只', reading: 'zhī', characterAudio: [{ ...char, glyph: '只', reading: 'zhǐ' }] }).some(c => c.kind === 'recording' && c.attachment.url === char.url)).toBe(false);
  });
  it('prefers the attached recording, then TTS', () => { expect(audioCandidates({ text: '中国', audio: rec }).map(c => c.kind)).toEqual(['recording', 'tts']); });
  it('uses a character recording only for the exact reading', () => {
    expect(audioCandidates({ text: '中', reading: 'zhōng', characterAudio: [char] })[0]).toMatchObject({ tier: 'character-reading' });
    expect(audioCandidates({ text: '中', reading: 'zhòng', characterAudio: [char] }).some(c => c.kind === 'recording' && c.attachment.url === char.url)).toBe(false);
  });
  it('never builds a word from syllable recordings', () => { expect(audioCandidates({ text: '中国', reading: 'zhōng', characterAudio: [char] }).map(c => c.kind)).toEqual(['tts']); });
  it('labels TTS as Browser TTS', () => { expect(audioCandidates({ text: '水' })[0]?.label).toBe('Browser TTS'); });
});
describe('Mandarin voice selection', () => {
  it('rejects Cantonese voices', () => { expect(pickMandarinVoice([{ lang: 'zh-HK' }, { lang: 'yue-HK' }])).toBeUndefined(); });
  it('prefers zh-CN', () => { expect(pickMandarinVoice([{ lang: 'zh-TW' }, { lang: 'zh-CN' }])?.lang).toBe('zh-CN'); });
});
describe('Pronunciation availability', () => {
  it('disables a component without pinyin even when browser speech exists', () => {
    expect(pronunciationAvailable(false, null, true)).toBe(false);
  });
  it('disables unrecorded pronunciation until a Mandarin voice is confirmed', () => {
    expect(pronunciationAvailable(false, 'shuǐ', false)).toBe(false);
  });
  it('enables browser speech for a known reading and Mandarin voice', () => {
    expect(pronunciationAvailable(false, 'shuǐ', true)).toBe(true);
  });
  it('keeps attached recordings playable without browser speech or pinyin', () => {
    expect(pronunciationAvailable(true, null, false)).toBe(true);
  });
  it('does not offer standalone browser speech for the non-syllabic erhua suffix', async () => {
    for (const reading of ['r', 'r5']) {
      expect(pronunciationAvailable(false, reading, true)).toBe(false);
      expect(audioCandidates({ text: '儿', reading })).toEqual([]);
      expect(await playPronunciation({ text: '儿', reading }, false, true)).toMatchObject({ ok: false, canUseTts: false });
    }
    expect(pronunciationAvailable(false, 'ér', true)).toBe(true);
    expect(audioCandidates({ text: '玩儿', reading: 'wánr' })[0]?.kind).toBe('tts');
    expect(pronunciationAvailable(true, 'r', false)).toBe(true);
  });
});
describe('Rates', () => {
  it('clamps to 0.5–1.2 and slow is 0.65', () => { expect([clampRate(0.1), clampRate(2)]).toEqual([0.5, 1.2]); expect(SLOW_RATE).toBe(0.65); });
});

describe('Character recording lookup', () => {
  hydrateCatalog({ version: 1, source: 'test', characters: [], radicals: [], components: [], trees: {}, readingAudio: { '中': { 'zhōng': 'zhong1' }, '讠': { 'yán': 'cmn-syl-yan2' }, '言': { 'yán': 'cmn-syl-yan2' }, '颜': { 'yán': 'cmn-syl-yan2' }, '门': { 'mén': 'cmn-syl-men2' } }, audio: { zhong1: { url: '/api/media/zhong1.mp3', source: 'audio-cmn', license: 'CC BY-SA 3.0' }, 'cmn-syl-yan2': { url: '/reported-wrong-yan.mp3', source: 'audio-cmn', license: 'CC BY-SA 3.0' }, 'cmn-syl-men2': { url: '/correct-men.mp3', source: 'audio-cmn', license: 'CC BY-SA 3.0' } } });
  it('uses the latest yán selection instead of the quarantined clip for all its glyph bindings', async () => {
    await loadSyllableRecordings();
    for (const glyph of ['讠', '言', '颜']) {
      expect(characterRecording(glyph, 'yán')?.url).toBe(selectedUrl('yan2'));
      expect(characterRecording(glyph, 'yán')?.url).not.toBe('/reported-wrong-yan.mp3');
    }
    expect(characterRecording('门', 'mén')?.url).toBe(selectedUrl('men2'));
  });
  it('returns the latest exact-reading recording only when the reading is known', async () => {
    await loadSyllableRecordings();
    expect(characterRecording('中', 'zhōng')?.url).toBe(selectedUrl('zhong1'));
    expect(characterRecording('中', 'zhòng')?.url).toBe(selectedUrl('zhong4'));
    expect(characterRecording('中')).toBeNull();
    expect(characterRecording('水', 'shuǐ')?.url).toBe(selectedUrl('shui3'));
  });
});

describe('Reviewed yán replacements', () => {
  it('replaces every quarantined binding with its selected Yue Tan word recording', () => {
    const catalog = JSON.parse(readFileSync('public/data/catalog.json', 'utf8'));
    const review = JSON.parse(readFileSync('importer/data/missing-audio/listening-review.json', 'utf8'));
    const clips = JSON.parse(readFileSync('importer/data/missing-audio/manifest.json', 'utf8')).clips;
    expect(review.characters).toHaveLength(25);
    for (const selected of review.characters) {
      const id = catalog.readingAudio[selected.glyph]?.[selected.reading];
      expect(id).not.toBe('cmn-syl-yan2');
      expect(catalog.audio[id]?.source).toBe('audio-cmn / Shtooka (cmn-caen-tan) / Yue Tan');
      expect(catalog.audio[id]?.url).toContain(`missing-${clips[selected.clipId].sha256.slice(0, 16)}`);
      expect(catalog.audio[id]?.recordingKind).toBe('word');
    }
  });
});

describe('Neutral-tone character readings', () => {
  it('never plays the catalogue binding for a neutral-tone reading', () => {
    hydrateCatalog({ version: 1, source: 'test', characters: [], radicals: [], components: [], trees: {}, readingAudio: { '吧': { 'ba': 'cmn-syl-ba5', 'bā': 'cmn-syl-ba1' } }, audio: { 'cmn-syl-ba5': { url: '/french.mp3', source: 'audio-cmn', license: 'CC BY-SA 3.0' }, 'cmn-syl-ba1': { url: '/ba1.mp3', source: 'audio-cmn', license: 'CC BY-SA 3.0' } } });
    expect(characterRecording('吧', 'ba')?.url).not.toBe('/french.mp3');
    expect(audioCandidates(characterAudioRequest('了', 'le')).map(c => c.kind)).toEqual(['recording', 'tts']);
    expect(characterRecording('吧', 'bā')?.url).toBe(selectedUrl('ba1'));
    expect(isNeutralReading('ba')).toBe(true);
    expect(isNeutralReading('bā')).toBe(false);
  });
  it('plays the Sound chart neutral recording for any glyph read in exactly that toneless syllable', () => {
    hydrateCatalog({ version: 1, source: 'test', characters: [], radicals: [], components: [], trees: {}, readingAudio: { '吧': { 'ba': 'cmn-syl-ba5' }, '地': { 'dì': 'cmn-syl-di4' } }, audio: { 'cmn-syl-ba5': { url: '/french.mp3', source: 'audio-cmn', license: 'CC BY-SA 3.0' }, 'cmn-syl-di4': { url: '/di4.mp3', source: 'audio-cmn', license: 'CC BY-SA 3.0' } } });
    const ba = characterRecording('吧', 'ba');
    expect(ba?.url).toMatch(/cmn-5e672cf35336\.mp3$/);
    expect(ba?.license).toBe('CC BY-SA 3.0 US');
    expect(characterRecording('吗', 'ma')?.url).toMatch(/cmn-efb8320d2b52\.mp3$/);
    // 地 de, 嘛 ma and 著 zhe share the chart's neutral de / ma / zhe recordings.
    expect(characterRecording('地', 'de')?.url).toMatch(/cmn-6b192093367f\.mp3$/);
    expect(characterRecording('嘛', 'ma')?.url).toMatch(/cmn-efb8320d2b52\.mp3$/);
    expect(characterRecording('著', 'zhe')?.url).toMatch(/hsk2-d0c1708fa56e7cbf\.mp3$/);
    // The toned reading uses the latest exact syllable, independently of neutral de.
    expect(characterRecording('地', 'dì')?.url).toBe(selectedUrl('di4'));
    // A toned reading never borrows the neutral recording: it plays its own exact syllable.
    expect(characterRecording('吧', 'bā')?.url).toBe(selectedUrl('ba1'));
    // Exact word recordings supply le / a / la / wa and the three newly reviewed neutral readings.
    expect(characterRecording('了', 'le')?.url).toMatch(/missing-e2dafa559bf7224a\.mp3$/);
    expect(characterRecording('啊', 'a')?.url).toMatch(/missing-863b8ff6668e7500\.mp3$/);
    expect(characterRecording('啦', 'la')?.url).toMatch(/hsk6-6ba151632e3cadb6\.mp3$/);
    expect(characterRecording('哇', 'wa')?.url).toMatch(/missing-8f80d73d89eea3e0\.mp3$/);
    expect(characterRecording('哇', 'wā')?.url).toBe(selectedUrl('wa1'));
    expect(characterRecording('过', 'guo')?.url).toMatch(/missing-9c307f8facc8ed33\.wav$/);
    expect(characterRecording('头', 'tou')?.url).toMatch(/missing-/);
    expect(characterRecording('子', 'zi')?.url).toMatch(/missing-/);
    expect(characterRecording('呀', 'ya')).toBeNull();
  });
});

// The third pace must be genuinely slower; older boolean saves keep their rates.
describe('Three pronunciation speeds', () => {
  it('preserves Normal at full speed', () => expect(pronunciationRate(false)).toBe(1));
  it('preserves Slower at 0.65', () => expect(pronunciationRate(true)).toBe(0.65));
  it('plays Slowest more slowly than Slower', () => {
    expect(pronunciationRate('slowest')).toBe(0.5);
    expect(pronunciationRate('slowest')).toBeLessThan(pronunciationRate(true));
  });
});

it('matches capitalised surname readings to the same-tone recording, never the primary tone', () => {
  const she3 = { ...char, glyph: '舍', reading: 'shě' };
  const she4 = { ...char, glyph: '舍', reading: 'shè', url: '/she4.mp3' };
  expect(audioCandidates({ text: '舍', reading: 'Shè', characterAudio: [she3, she4] })[0]).toMatchObject({ attachment: she4 });
  expect(audioCandidates({ text: '舍', reading: 'Shè', characterAudio: [she3] }).some(c => c.kind === 'recording' && c.attachment.url === she3.url)).toBe(false);
  expect(audioCandidates({ text: '舍', reading: 'Shè', alternativeAudio: [she4] })[0]).toMatchObject({ attachment: she4 });
  hydrateCatalog(readCatalog());
  expect(audioCandidates(characterAudioRequest('舍', 'Shè'))[0]).toMatchObject({ kind: 'recording', tier: 'character-reading', attachment: { reading: 'shè' } });
});
