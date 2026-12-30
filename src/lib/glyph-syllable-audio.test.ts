import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { pinyinNumbered } from './pinyin-tones';

beforeEach(() => vi.resetModules());
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('latest syllable recordings across glyph libraries', () => {
  it('awaits the latest set on the first click and plays the same yāo clip as the Sound chart', async () => {
    const pinyin = await import('./pinyin-guide');
    const manifest = await pinyin.loadPinyinRecordings();
    let release!: (data: typeof manifest) => void;
    vi.spyOn(pinyin, 'loadPinyinRecordings').mockReturnValue(new Promise(resolve => { release = resolve; }));
    const store = await import('./catalog-store');
    store.hydrateCatalog(readCatalog());
    const audio = vi.fn(function () { return { play: vi.fn().mockResolvedValue(undefined), pause: vi.fn(), playbackRate: 1 }; });
    vi.stubGlobal('Audio', audio);

    const playing = store.playCharacter('幺', false, 'yāo');
    expect(audio).not.toHaveBeenCalled();
    release(manifest);
    expect(await playing).toBeNull();
    expect(audio).toHaveBeenCalledExactlyOnceWith(manifest.recordings['yao1']!.url);
    expect(store.characterRecording('幺', 'yāo')).toMatchObject({
      url: manifest.recordings['yao1']!.url,
      source: manifest.recordings['yao1']!.source,
      license: manifest.recordings['yao1']!.license,
    });
  });

  it('uses the chart selection for every available exact reading, including existing word recordings', async () => {
    const store = await import('./catalog-store');
    const { loadSyllableRecordings } = await import('./audio');
    const { loadPinyinRecordings } = await import('./pinyin-guide');
    const data = readCatalog();
    const original = JSON.stringify(data);
    store.hydrateCatalog(data);
    const bindings = JSON.stringify(store.catalog.readingAudio);
    const manifest = await loadPinyinRecordings();
    await loadSyllableRecordings();
    const mismatches: string[] = [];
    let checked = 0;
    let replacedWordRecordings = 0;
    for (const [glyph, readings] of Object.entries(store.catalog.readingAudio)) {
      for (const [reading, id] of Object.entries(readings)) {
        const selected = manifest.recordings[pinyinNumbered(reading.normalize('NFC'))];
        if (!selected || Array.from(glyph).length !== 1) continue;
        checked++;
        const actual = store.characterRecording(glyph, reading);
        if (actual?.url !== selected.url || actual?.source !== (selected.source ?? `${manifest.source.name} / Chen Wang`) || actual?.license !== (selected.license ?? manifest.source.license)) mismatches.push(`${glyph} ${reading}`);
        if (id && data.audio[id]?.recordingKind === 'word' && data.audio[id]?.url !== selected.url) replacedWordRecordings++;
      }
    }
    expect(checked).toBeGreaterThan(12000);
    expect(replacedWordRecordings).toBeGreaterThan(0);
    expect(mismatches).toEqual([]);
    for (const glyph of ['幺', '吆', '夭', '妖', '腰', '邀', '䴈']) {
      expect(store.characterRecording(glyph, 'yāo')?.url).toBe(manifest.recordings['yao1']!.url);
    }
    expect(JSON.stringify(data)).toBe(original);
    expect(JSON.stringify(store.catalog.readingAudio)).toBe(bindings);
  }, 30000); // Full catalogue coverage also resolves the rare-glyph browser speech surrogates.

  it('never plays an older glyph clip when the latest manifest fails to load', async () => {
    const pinyin = await import('./pinyin-guide');
    vi.spyOn(pinyin, 'loadPinyinRecordings').mockRejectedValue(new Error('offline'));
    const store = await import('./catalog-store');
    store.hydrateCatalog(readCatalog());
    const audio = vi.fn();
    vi.stubGlobal('Audio', audio);
    expect(await store.playCharacter('幺', false, 'yāo')).toBe('The recording could not play.');
    expect(audio).not.toHaveBeenCalled();
  });

  it('keeps Vocabulary attachments and readings absent from the latest set scoped to their originals', async () => {
    const { audioCandidates, loadSyllableRecordings } = await import('./audio');
    const store = await import('./catalog-store');
    const data = readCatalog();
    store.hydrateCatalog(data);
    await loadSyllableRecordings();
    const attached = { url: '/word.mp3', source: 'original word', license: 'original licence' };
    expect(audioCandidates({ text: '幺', reading: 'yāo', audio: attached })[0]).toMatchObject({ tier: 'attached', attachment: attached });
    // The latest chart has no gu2. Never substitute gu1 or gu3 for this sourced reading.
    const originalId = store.catalog.readingAudio['骨']!['gú']!;
    expect(store.characterRecording('骨', 'gú')?.url).toBe(data.audio[originalId]!.url);
  });
});
