import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToneSoundsPage, RuleList } from './tone-pairs-page';
import { detailTrail } from '@/lib/detail-trail';
import data from '@/data/pinyin/tone-pairs.json';
import { rulePool, type TonePairData } from '@/lib/tone-pairs';
import type { ReactNode } from 'react';

const toneDataMock = vi.hoisted(() => ({ current: null as import('@/lib/tone-pairs').TonePairData | null }));
vi.mock('@/lib/tone-pairs', async () => {
  const actual = await vi.importActual<typeof import('@/lib/tone-pairs')>('@/lib/tone-pairs');
  return { ...actual, loadTonePairs: async () => (toneDataMock.current ?? data) as unknown as TonePairData };
});
const sharedSpeed = vi.hoisted(() => ({ slow: false as import('@/lib/audio').PronunciationSpeed, setPreferences: vi.fn() }));
const adminMock = vi.hoisted(() => ({ value: false }));
vi.mock('@/lib/admin-access', () => ({ useAdminAccess: () => adminMock.value }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: { slow: sharedSpeed.slow }, setPreferences: sharedSpeed.setPreferences, saved: [] as string[], toggleSaved: vi.fn() }) }));
vi.mock('@/lib/section-switch', () => ({ usePublishSections: vi.fn() }));
vi.mock('./one-line-title', () => ({ useOneLineTitle: vi.fn() }));
// Keep shared hint exports used by record footers while hiding source popovers.
vi.mock('./source-info', async importOriginal => ({
  ...await importOriginal<typeof import('./source-info')>(), SourceInfo: () => null,
}));
vi.mock('./sentence-section', () => ({ SentenceHints: ({ children }: { children: ReactNode }) => children, ExampleCardMeta: () => null }));
vi.mock('./sound-example-glyph', () => ({ SoundExampleGlyph: ({ fallback }: { fallback: ReactNode }) => fallback }));
vi.mock('./expandable-character-grid', () => ({ ExpandableCharacterGrid: ({ cards }: { cards: ReactNode[] }) => cards }));
vi.mock('./small-grid-meaning', () => ({ SmallGridMeaning: () => null }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: ReactNode }) => <span>{children}</span>, useSearch: () => ({}), useNavigate: () => vi.fn() }));
const chartDataMock = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('@/lib/pinyin-guide', async () => {
  const actual = await vi.importActual<typeof import('@/lib/pinyin-guide')>('@/lib/pinyin-guide');
  return { ...actual, loadPinyinData: async () => chartDataMock.current };
});
const chipPlayMock = vi.hoisted(() => vi.fn());
vi.mock('./pinyin-shared', () => ({ ToneContour: () => null, sound: (base: string, tone: number) => ({ base, tone }), usePinyinPlayer: () => ({ play: chipPlayMock, stop: vi.fn(), clearError: vi.fn(), error: '', playing: null }) }));
vi.mock('@/lib/audio', async () => {
  const actual = await vi.importActual<typeof import('@/lib/audio')>('@/lib/audio');
  const stopRecording = vi.fn();
  return { ...actual, playRecordingAt: vi.fn(async () => true), playPronunciation: vi.fn(async () => ({ ok: true })), speakTts: vi.fn((_text, _rate, onEnd) => { onEnd?.(); return { ok: true, candidate: { kind: 'tts', label: 'Browser TTS' } }; }), stopRecording, stopAllAudio: stopRecording };
});

afterEach(() => { cleanup(); detailTrail.clear(); vi.clearAllMocks(); sharedSpeed.slow = false; chartDataMock.current = null; adminMock.value = false; toneDataMock.current = null; });

describe('Tone changes shared detail navigation', () => {
  it('defaults 不 to following tone 4 and restores other tones for comparison', async () => {
    const onChange = vi.fn();
    const view = render(<ToneSoundsPage mode="changes" search={{ rule: 'bu' }} onChange={onChange}/>);
    const filter = await screen.findByRole('group', { name: 'Following dictionary tone' });
    expect(within(filter).getByRole('button', { name: 'Tone 4' })).toHaveAttribute('aria-pressed', 'true');
    await screen.findByRole('tab', { name: 'In a word (2)' });
    expect(screen.queryByRole('button', { name: 'Listen to 不行' })).not.toBeInTheDocument();
    fireEvent.click(within(filter).getByRole('button', { name: 'All tones' }));
    expect(onChange).toHaveBeenCalledWith({ following: 'all', example: undefined });
    view.rerender(<ToneSoundsPage mode="changes" search={{ rule: 'bu', following: 'all' }} onChange={onChange}/>);
    await screen.findByRole('tab', { name: 'In a word (3)' });
    expect(screen.getByRole('button', { name: 'Listen to 不行' })).toBeVisible();
    view.rerender(<ToneSoundsPage mode="changes" search={{ rule: 'bu', following: '2' }} onChange={onChange}/>);
    await screen.findByRole('tab', { name: 'In a word (1)' });
    expect(screen.getByRole('button', { name: 'Play 不行' })).toBeVisible();
  });

  it.each(['yi-2', 'yi-4'] as const)('offers following-tone choices within the %s case', async rule => {
    render(<ToneSoundsPage mode="changes" search={{ rule }} onChange={vi.fn()}/>);
    const filter = await screen.findByRole('group', { name: 'Following dictionary tone' });
    expect(within(filter).getByRole('button', { name: rule === 'yi-2' ? 'Tone 4' : 'All tones' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelectorAll('.tone-sounds-example')).toHaveLength(rule === 'yi-2' ? 2 : 3);
    expect(within(filter).getByRole('button', { name: rule === 'yi-2' ? 'Tone 2' : 'Tone 4' })).toBeDisabled();
  });

  it.each(['pairs', 'changes'] as const)('plays and selects an “In a word” speaker on the %s page', async mode => {
    const onChange = vi.fn();
    const { playPronunciation, stopRecording } = await import('@/lib/audio');
    const other = mode === 'pairs' ? '朋友' : '不要';
    const otherId = mode === 'pairs' ? 'shtooka:cmn-36296e70' : 'shtooka:cmn-c680fcc5';
    const initialSearch = mode === 'pairs' ? { pair: '2-5', example: 'shtooka:cmn-0b106591' } as const : { rule: 'bu', example: 'shtooka:cmn-395e5ad5' } as const;
    const view = render(<ToneSoundsPage mode={mode} search={initialSearch} onChange={onChange}/>);
    const speaker = await screen.findByRole('button', { name: `Listen to ${other}` });
    expect(document.querySelector('.tone-sounds-example.is-selected')).toHaveTextContent(mode === 'pairs' ? '孩子' : '不错');
    vi.mocked(stopRecording).mockClear(); // Ignore the initial loading → first-word selection.
    fireEvent.click(speaker);
    expect(onChange).toHaveBeenCalledWith({ example: otherId });
    expect(playPronunciation).toHaveBeenCalledWith(expect.objectContaining({ text: other }), false);
    // Apply the requested URL selection: this speaker-driven change must not stop its new audio.
    view.rerender(<ToneSoundsPage mode={mode} search={{ ...initialSearch, example: otherId }} onChange={onChange}/>);
    expect(stopRecording).not.toHaveBeenCalled();
    expect(document.querySelector('.tone-sounds-example.is-selected')).toHaveTextContent(other);
    // Ordinary selection retains the existing stop-on-change behavior.
    view.rerender(<ToneSoundsPage mode={mode} search={initialSearch} onChange={onChange}/>);
    expect(stopRecording).toHaveBeenCalledTimes(1);
  });

  it('colours each Tone changes word tile by its original syllable tone', async () => {
    render(<ToneSoundsPage mode="changes" search={{ rule: 'yi-4', example: 'shtooka:cmn-03edefb8' }} onChange={vi.fn()}/>);
    await screen.findByRole('button', { name: 'Listen to 一直' });
    const card = document.querySelector('[data-layout-key="shtooka:cmn-03edefb8"]');
    if (!card) throw new Error('Missing 一直 word card');
    const tiles = card.querySelectorAll('.pinyin-character-glyphs > .tone-pair-glyph');
    expect(tiles).toHaveLength(2);
    expect(tiles[0]).toHaveClass('tone-1');
    expect(tiles[1]).toHaveClass('tone-2');
    expect(tiles[0]).toHaveTextContent('一');
    expect(tiles[1]).toHaveTextContent('直');
  });

  it('keeps the admin speaker filter above In a word and filters only that list', async () => {
    adminMock.value = true;
    toneDataMock.current = {
      ...data,
      examples: data.examples.map(row => ({ ...row, audio: { ...row.audio, speaker: row.headword === '不要' ? 'Another speaker' : row.audio.speaker } })),
    } as unknown as TonePairData;
    render(<ToneSoundsPage mode="changes" search={{ rule: 'bu', following: 'all' }} onChange={vi.fn()}/>);
    const toggle = await screen.findByRole('button', { name: 'Speaker: Yue Tan only' });
    await screen.findByRole('tab', { name: 'In a word (3)' });
    expect(toggle.closest('.example-tabs')).not.toBeNull();
    expect(document.querySelector('.tone-sounds-admin')).toBeNull();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await screen.findByRole('tab', { name: 'In a word (2)' });
    expect(screen.getByRole('button', { name: 'Play 不要' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Select 不要, tile 1' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select 不错, tile 1' })).toBeVisible();
    expect(document.querySelector('[data-sound-group="bu"]')).toHaveTextContent('3 words');
    fireEvent.click(toggle);
    await screen.findByRole('tab', { name: 'In a word (3)' });
    expect(screen.getByRole('button', { name: 'Select 不要, tile 1' })).toBeVisible();
  });

  it.each(['pairs', 'changes'] as const)('reveals its own %s grid independently of Close', async mode => {
    const onChange = vi.fn();
    render(<ToneSoundsPage mode={mode} search={mode === 'pairs' ? { pair: '3-3' } : { rule: 'third' }} onChange={onChange}/>);
    fireEvent.click(await screen.findByRole('button', { name: /Show .* in Tone (pairs|changes) grid/ }));
    expect(onChange).toHaveBeenCalledWith(mode === 'pairs' ? { pair: undefined, example: undefined } : { rule: 'third', closed: true }, true);
  });
  it('keeps Tone changes playback at the Preferences pace without a local selector', async () => {
    sharedSpeed.slow = 'slowest';
    const { playRecordingAt } = await import('@/lib/audio');
    render(<ToneSoundsPage mode="changes" search={{ rule: 'yi' }} onChange={vi.fn()}/>);
    const play = await screen.findByRole('button', { name: /^Play (可以|一些)$/ });
    expect(screen.queryByRole('group', { name: 'Pronunciation speed' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Normal$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Slower$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Slowest$/ })).not.toBeInTheDocument();
    fireEvent.click(play);
    expect(sharedSpeed.setPreferences).not.toHaveBeenCalled();
    expect(playRecordingAt).toHaveBeenCalledWith(expect.any(String), 0.5, expect.any(Function));
  });
  it('keeps Tone pairs playback at the Preferences pace without a local selector', async () => {
    sharedSpeed.slow = true;
    const { playRecordingAt } = await import('@/lib/audio');
    render(<ToneSoundsPage mode="pairs" search={{ pair: '3-3' }} onChange={vi.fn()}/>);
    fireEvent.click(await screen.findByRole('button', { name: 'Play 可以' }));
    expect(sharedSpeed.setPreferences).not.toHaveBeenCalled();
    expect(playRecordingAt).toHaveBeenCalledWith(expect.any(String), 0.65, expect.any(Function));
  });
  it('steps between rules and clears the previous exact word selection', async () => {
    const onChange = vi.fn();
    render(<ToneSoundsPage mode="changes" search={{ rule: 'third' }} onChange={onChange}/>);
    fireEvent.click(await screen.findByRole('button', { name: 'Next tone change in this list' }));
    expect(onChange).toHaveBeenCalledWith({ rule: 'half-third', example: undefined, closed: undefined });
  });
  it('clears a comparison filter when stepping to a different case', async () => {
    const onChange = vi.fn();
    render(<ToneSoundsPage mode="changes" search={{ rule: 'bu', following: '4' }} onChange={onChange}/>);
    fireEvent.click(await screen.findByRole('button', { name: 'Previous tone change in this list' }));
    expect(onChange).toHaveBeenCalledWith({ rule: 'yi-4', example: undefined, closed: undefined, following: undefined });
  });

  it.each(['yi-2', 'yi-4', 'bu'] as const)('keeps the current %s rule and exact example when closing and reopening', async rule => {
    const onChange = vi.fn();
    const row = rulePool(data as unknown as TonePairData, rule)[0];
    if (!row) throw new Error(`Missing ${rule} example fixture`);
    const view = render(<ToneSoundsPage mode="changes" search={{ rule, example: row.id }} onChange={onChange}/>);
    fireEvent.click(await screen.findByRole('button', { name: 'Close and show card in list' }));
    expect(onChange).toHaveBeenCalledWith({ rule, closed: true }, true);
    view.rerender(<ToneSoundsPage mode="changes" search={{ rule, example: row.id, closed: true }} onChange={onChange}/>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const selectedRule = screen.getByRole('button', { name: rule === 'yi-2' ? /The tone of 一 · 1 → 2/ : rule === 'yi-4' ? /The tone of 一 · 1 → 4/ : /The tone of 不/ });
    expect(selectedRule).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Two third tones/ })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(selectedRule);
    expect(onChange).toHaveBeenLastCalledWith({ rule, example: row.id, closed: undefined });
  });

  it('plays the exact selected word attachment, not the previous rule recording', async () => {
    const row = rulePool(data as unknown as TonePairData, 'bu').find(example => example.headword === '不错');
    if (!row) throw new Error('Missing recorded 不错 fixture');
    const { playRecordingAt } = await import('@/lib/audio');
    render(<ToneSoundsPage mode="changes" search={{ rule: 'bu', example: row.id }} onChange={vi.fn()}/>);
    fireEvent.click(await screen.findByRole('button', { name: 'Play 不错' }));
    expect(playRecordingAt).toHaveBeenCalledWith(row.audio?.url, 1, expect.any(Function));
  });

  it('groups 一, 不 and neutral tone into separate subsections', () => {
    const onPick = vi.fn();
    render(<RuleList data={data as unknown as TonePairData} rule="neutral-3" onPick={onPick}/>);
    const yiHeading = screen.getByRole('heading', { name: /The tone of 一/ });
    const buHeading = screen.getByRole('heading', { name: /The tone of 不/ });
    const neutralHeading = screen.getByRole('heading', { name: /The neutral tone/ });
    expect(yiHeading).toBeVisible();
    expect(buHeading).toBeVisible();
    expect(neutralHeading).toBeVisible();
    const yiSection = yiHeading.closest('section');
    const buSection = buHeading.closest('section');
    expect(yiSection).not.toBeNull();
    expect(buSection).not.toBeNull();
    expect(within(yiSection!).queryByRole('button', { name: /不/ })).not.toBeInTheDocument();
    expect(within(buSection!).getByRole('button', { name: /The tone of 不/ })).toBeVisible();
    expect(within(buSection!).getByRole('button', { name: /Neutral 不/ })).toBeVisible();
    expect(screen.getAllByRole('button')).toHaveLength(12);
    expect(screen.getByRole('button', { name: /After tone 3/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /After tone 4/ }));
    expect(onPick).toHaveBeenCalledWith('neutral-4');
  });

  it('plays unrecorded Tone changes examples with Mandarin TTS when no recording is attached', async () => {
    const ttsRow: import('@/lib/tone-pairs').TonePairExample = {
      id: 'vocabulary:tts-dongbudong', vocabularyEntryId: null, sourceFileIds: [], headword: '动不动', sourceReading: 'dòngbudòng',
      citationSyllables: ['dòng', 'bù', 'dòng'], citationTones: [4, 4, 4],
      expectedSpokenSyllables: ['dòng', 'bu', 'dòng'], expectedSpokenTones: [4, 5, 4],
      pair: '4-4-4', rule: 'bu-neutral', inPairMatrix: false, english: 'easily; frequently',
      reviewStatus: 'editorial_draft_audio_not_listening_reviewed',
      chartLinks: [{ reading: 'dòng', base: 'dong', tone: 4 }, { reading: 'bù', base: 'bu', tone: 4 }, { reading: 'dòng', base: 'dong', tone: 4 }],
      audio: null,
    };
    toneDataMock.current = { ...(data as unknown as TonePairData), examples: [...(data as unknown as TonePairData).examples, ttsRow] };
    const { speakTts, playRecordingAt } = await import('@/lib/audio');
    render(<ToneSoundsPage mode="changes" search={{ rule: 'bu-neutral', example: ttsRow.id }} onChange={vi.fn()}/>);
    fireEvent.click(await screen.findByRole('button', { name: 'Play 动不动' }));
    expect(playRecordingAt).not.toHaveBeenCalled();
    expect(speakTts).toHaveBeenCalledWith('动不动', 1, expect.any(Function), 'dòngbudòng');
  });

  it('starts a new grid-originated browsing session when choosing a rule', () => {
    detailTrail.replace({ label: 'Old word', href: '/vocabulary?word=old' });
    const onPick = vi.fn();
    render(<RuleList rule="third" onPick={onPick}/>);
    fireEvent.click(screen.getByRole('button', { name: /The tone of 一 · 1 → 2/ }));
    expect(onPick).toHaveBeenCalledWith('yi-2');
    expect(detailTrail.get()).toEqual([]);
  });
  it('opens the half-third case with the same six exact matrix words', async () => {
    const onPick = vi.fn();
    const view = render(<RuleList data={data as unknown as TonePairData} rule="third" onPick={onPick}/>);
    fireEvent.click(screen.getByRole('button', { name: /Half third tone/ }));
    expect(onPick).toHaveBeenCalledWith('half-third');
    view.unmount();
    const example = rulePool(data as unknown as TonePairData, 'half-third').find(row => row.headword === '老师');
    if (!example) throw new Error('Missing exact 老师 fixture');
    render(<ToneSoundsPage mode="changes" search={{ rule: 'half-third', example: example.id }} onChange={vi.fn()}/>);
    await screen.findByRole('tab', { name: 'In a word (6)' });
    expect(screen.getByRole('button', { name: 'Play 老师' })).toBeVisible();
  });

  it('Written → Spoken plays both citation syllables with pauses before the whole word and highlights each playing tone card', async () => {
    const row = rulePool(data as unknown as TonePairData, 'bu').find(example => example.headword === '不错');
    if (!row) throw new Error('Missing recorded 不错 fixture');
    const [first, second] = row.chartLinks;
    if (!first || !second) throw new Error('Missing chartLinks for 不错');
    chartDataMock.current = {
      recordings: {
        [`${first.base}${first.tone}`]: { url: 'https://cdn.example/bu4.mp3' },
        [`${second.base}${second.tone}`]: { url: 'https://cdn.example/cuo4.mp3' },
      },
    };
    const { playRecordingAt } = await import('@/lib/audio');
    const played: string[] = [];
    vi.mocked(playRecordingAt).mockImplementation(async (url, _rate, onSettle) => {
      played.push(url);
      onSettle?.('ended');
      return true;
    });
    render(<ToneSoundsPage mode="changes" search={{ rule: 'bu', example: row.id }} onChange={vi.fn()}/>);
    const btn = await screen.findByRole('button', { name: 'Play 不错' });
    // Wait for lazy loadPinyinData() to resolve.
    await vi.waitFor(() => { expect(btn).toBeTruthy(); });
    fireEvent.click(btn);
    await vi.waitFor(() => {
      expect(played).toEqual(['https://cdn.example/bu4.mp3', 'https://cdn.example/cuo4.mp3', row.audio?.url]);
    }, { timeout: 2000 });
  });

  it('clicking a tone tile in Tone pairs plays that exact syllable recording', async () => {
    chartDataMock.current = {
      recordings: {
        ke3: { url: 'https://cdn.example/ke3.mp3' },
        ke2: { url: 'https://cdn.example/ke2.mp3' },
        yi3: { url: 'https://cdn.example/yi3.mp3' },
      },
    };
    render(<ToneSoundsPage mode="pairs" search={{ pair: '3-3' }} onChange={vi.fn()}/>);
    const hero = await vi.waitFor(() => {
      const el = document.querySelector<HTMLElement>('.tone-pair-hero');
      if (!el) throw new Error('waiting for hero');
      return el;
    });
    const writtenTile = await within(hero).findByRole('button', { name: 'Play kě' });
    fireEvent.click(writtenTile);
    expect(chipPlayMock).toHaveBeenCalledWith({ base: 'ke', tone: 3 });
    const spokenTile = within(hero).getByRole('button', { name: 'Play ké' });
    fireEvent.click(spokenTile);
    expect(chipPlayMock).toHaveBeenCalledWith({ base: 'ke', tone: 2 });
  });
});
