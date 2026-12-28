// The Sound chart's selected syllable always opens in the floating window (PinyinSoundSheet),
// at every width: the grid keeps its full width and the card never sits beside it.
// Inputs: a small hand-built syllable set with one syllable already selected in the URL.
// The assertions name the window's own markup (.pinyin-sound-sheet) and the absence of a
// docked card inside the chart layout, so a regression back to "beside the grid" fails here.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createPortal } from 'react-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { usePinyinPlayer } from './pinyin-shared';
import { PinyinChart } from './pinyin-chart';
import { PinyinSoundSheet } from './pinyin-sound-sheet';
import { backTrailSteps } from './detail-sheet';
import { soundTrail } from '@/lib/detail-trail';
import type { PinyinData, Tone } from '@/lib/pinyin-guide';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {},
  useSearch: () => ({}),
}));
vi.mock('./workspace', () => ({
  useWorkspace: () => ({
    items: [], saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: false, pinyin: true, slow: false },
    catalogVersion: 0, theme: 'light',
  }),
}));

// jsdom has no matchMedia (the filter form's small-screen switch) or ResizeObserver; both are
// stubbed to stable no-ops so the chart mounts the same way the browser does at a wide width.
const media = (query: string) => ({
  matches: false, media: query, onchange: null,
  addEventListener: () => {}, removeEventListener: () => {},
  addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
});
const previousMedia = window.matchMedia;
const previousObserver = window.ResizeObserver;
beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: vi.fn(media) });
  Object.defineProperty(window, 'ResizeObserver', { writable: true, configurable: true, value: class { observe() {} unobserve() {} disconnect() {} } });
});
afterAll(() => {
  Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: previousMedia });
  Object.defineProperty(window, 'ResizeObserver', { writable: true, configurable: true, value: previousObserver });
});

const data: PinyinData = {
  syllables: [
    { base: 'ba', initial: 'b', final: 'a', tones: [1, 2, 3, 4], note: null },
    { base: 'pa', initial: 'p', final: 'a', tones: [2, 3, 4, 5], note: null },
  ],
  recordings: {
    ba1: { url: 'https://cdn/ba1.mp3', ms: 400 },
    ba2: { url: 'https://cdn/ba2.mp3', ms: 400 },
    pa2: { url: 'https://cdn/pa2.mp3', ms: 400 },
  },
  inventorySource: { name: 'test inventory', url: 'https://example.invalid', license: 'test' },
  audioSource: { name: 'test audio', url: 'https://example.invalid', license: 'test' },
};

function Harness({ selected = 'ba', tone = 1, onTone = () => {} }: { selected?: string; tone?: Tone | null; onTone?: (tone: Tone | undefined) => void } = {}) {
  const player = usePinyinPlayer(data, false);
  return <PinyinChart data={data} player={player} filters={{ q: '', initial: '', final: '' }}
    selected={selected} tone={tone} slow={false} onSlow={() => {}} onSelect={() => {}} onTone={onTone} onFilters={() => {}} />;
}

afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear(); soundTrail.clear(); });

describe('Sound chart selected-syllable window', () => {
  it('keeps grid tiles free of warning triangles even with a neutral recording', () => {
    const withNeutral: PinyinData = { ...data, neutral: { ba5: {
      url: 'https://cdn/ba5.mp3', ms: 400, word: '吧', reading: 'ba', entryId: null,
      hskIndex: null, source: 'test recording', license: 'test', recordingKind: 'word',
    } } };
    const player = { playing: null, sequencing: false, error: '', play: vi.fn(async () => {}), sequence: vi.fn(async () => {}), stop: vi.fn(), clearError: vi.fn() };
    render(<PinyinChart data={withNeutral} player={player} filters={{ q: '', initial: '', final: '' }} tone={null} slow={false} onSlow={() => {}} onSelect={() => {}} onTone={() => {}} onFilters={() => {}}/>);
    expect(screen.queryByRole('img', { name: 'Neutral recording: pitch varies with the preceding tone' })).toBeNull();
    expect(document.querySelectorAll('.pinyin-tile[data-base="ba"] .pinyin-tile-badge')).toHaveLength(5);
  });

  it('reserves all five tone positions whether or not a syllable has neutral tone', () => {
    render(<Harness />);
    const slots = (base: string) => [...document.querySelectorAll(`.pinyin-tile[data-base="${base}"] .pinyin-tile-badge`)]
      .map(slot => [...slot.classList].filter(name => name.startsWith('tone-') || name === 'none').join(' '));
    // ba has no neutral tone; pa does. Both still put tone 4 in the fourth column,
    // and ba's empty fifth column prevents that neutral-tone difference moving it.
    expect(slots('ba')).toEqual(['tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5 none']);
    expect(slots('pa')).toEqual(['tone-1 none', 'tone-2', 'tone-3', 'tone-4', 'tone-5']);
  });

  it('defaults to tone 1 when it is available without changing history or playing audio', () => {
    const onTone = vi.fn();
    render(<Harness tone={null} onTone={onTone} />);
    expect(screen.getByRole('button', { name: '1st tone: bā' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('.pinyin-tone-button.is-playing')).toBeNull();
    expect(onTone).not.toHaveBeenCalled();
  });

  it('skips unavailable tone 1 and selects the first available tone 2', () => {
    render(<Harness selected="pa" tone={null} />);
    expect(screen.getByRole('button', { name: '2nd tone: pá' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens an associated tone 2 directly, never selecting tone 1 first', () => {
    const onTone = vi.fn();
    render(<Harness tone={2} onTone={onTone} />);
    expect(screen.getByRole('button', { name: '2nd tone: bá' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '1st tone: bā' })).toHaveAttribute('aria-pressed', 'false');
    expect(onTone).not.toHaveBeenCalled();
  });

  it('preserves the sound return when a portaled Hanzi hint opens a record, but not a new tab', () => {
    const leave = vi.fn();
    render(<PinyinSoundSheet open title="ping" position={-1} total={0} onBack={() => {}} onClose={() => {}} onClosed={() => {}} onLeave={leave}>
      {createPortal(<a href="/characters?tab=Characters&id=Characters:甹" onClick={event => event.preventDefault()}>Open 甹</a>, document.body)}
    </PinyinSoundSheet>);
    fireEvent.click(screen.getByText('Open 甹'), { ctrlKey: true });
    expect(leave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Open 甹'));
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('opens the chosen syllable in the floating window even at a wide chart width', () => {
    render(<Harness/>);
    // The window is open and carries the card: its heading names the chosen tone.
    expect(document.querySelector('.pinyin-sound-sheet')).not.toBeNull();
    const card = document.querySelector('.pinyin-sound-sheet .pinyin-player.in-sheet');
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain('bā');
  });

  it('keeps the detail spelling on the same tone-colour role as the expanded grid', () => {
    render(<Harness/>);
    const spelling = screen.getByRole('button', { name: '1st tone: bā' }).querySelector('[lang="zh-Latn-pinyin"]');
    expect(spelling).toHaveClass('tone-pair-syllable');
  });

  it('never leaves a copy of the card docked inside the chart layout', () => {
    render(<Harness/>);
    expect(document.querySelector('.pinyin-chart-layout > .pinyin-player')).toBeNull();
  });

  // The window's Back is the shared details-window control: one step offers just the button,
  // a longer chain adds the small dropdown that lists every sound back to the first one.
  it('shows only the Back button while the card holds a single back step', () => {
    soundTrail.push({ label: 'bā', href: 'entry-a' });
    render(<Harness/>);
    expect(screen.getByRole('button', { name: 'Back to bā' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show back history' })).not.toBeInTheDocument();
  });

  it('offers every earlier sound in the dropdown beside Back once the chain runs deeper', () => {
    soundTrail.push({ label: 'bā', href: 'entry-a' });
    soundTrail.push({ label: 'pá', href: 'entry-b' });
    render(<Harness/>);
    // The button names the newest step, and the dropdown beside it offers the whole chain.
    expect(screen.getByRole('button', { name: 'Back to pá' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show back history' })).toBeInTheDocument();
    // The menu's own list: every sound back to the first one, nearest first.
    expect(backTrailSteps(soundTrail.get(), undefined).map(step => step.label)).toEqual(['pá', 'bā']);
  });
});


describe('Expanded Sound chart grid', () => {
  function expandedChart(chartData: PinyinData = data) {
    const player = { playing: null, sequencing: false, error: '', play: vi.fn(async () => {}), sequence: vi.fn(async () => {}), stop: vi.fn(), clearError: vi.fn() };
    const onSelect = vi.fn();
    const onExpanded = vi.fn();
    const view = render(<PinyinChart data={chartData} player={player} filters={{ q: '', initial: '', final: '' }} tone={null} slow={false} onSlow={() => {}} onSelect={onSelect} onTone={() => {}} onFilters={() => {}} expanded onExpanded={onExpanded}/>);
    return { player, onSelect, onExpanded, ...view };
  }

  it('plays the exact recorded tone without opening details', () => {
    const { player, onSelect } = expandedChart();
    fireEvent.click(screen.getByRole('button', { name: 'Listen to bá' }));
    expect(player.play).toHaveBeenCalledWith({ id: 'ba2', base: 'ba', tone: 2 });
    expect(onSelect).not.toHaveBeenCalled();
    expect(document.querySelector('.pinyin-sound-sheet')).toBeNull();
  });

  it('opens details from the rest of the card without playing', () => {
    const { player, onSelect } = expandedChart();
    fireEvent.click(screen.getByRole('button', { name: 'Open ba sound details' }));
    expect(onSelect).toHaveBeenCalledWith('ba');
    expect(player.stop).toHaveBeenCalledOnce();
    expect(player.play).not.toHaveBeenCalled();
  });

  it('keeps attested unrecorded tones hollow and never fabricates playback', () => {
    const { player, onSelect } = expandedChart();
    fireEvent.click(screen.getByRole('button', { name: 'Open bǎ · no recording' }));
    expect(onSelect).toHaveBeenCalledWith('ba', 3);
    expect(player.play).not.toHaveBeenCalled();
    expect(document.querySelector('.pinyin-tile[data-base="ba"] .tone-3.off')).not.toBeNull();
  });

  it('retains five fixed slots with unavailable tones inert', () => {
    const { container } = expandedChart();
    const pa = container.querySelector('.pinyin-tile[data-base="pa"]');
    expect(pa?.querySelectorAll('.pinyin-tile-badge')).toHaveLength(5);
    expect(pa?.querySelector('.tone-1.none')?.closest('button')).toBeNull();
    expect(container.querySelector('button button')).toBeNull();
  });

  it('uses the detail spelling colour role for every recorded expanded tone', () => {
    expandedChart({
      ...data,
      recordings: {
        ...data.recordings,
        ba3: { url: 'https://cdn/ba3.mp3', ms: 400 },
        ba4: { url: 'https://cdn/ba4.mp3', ms: 400 },
      },
      neutral: { ba5: {
        url: 'https://cdn/ba5.mp3', ms: 400, word: '吧', reading: 'ba', entryId: null,
        hskIndex: null, source: 'test recording', license: 'test', recordingKind: 'word',
      } },
    });
    const tile = document.querySelector('.pinyin-tile[data-base="ba"]');
    for (const tone of [1, 2, 3, 4, 5]) {
      const button = tile?.querySelector(`.pinyin-grid-tone.tone-${tone}`);
      expect(button?.nextElementSibling).toHaveClass('tone-pair-syllable', `tone-${tone}`);
    }
  });

  it('switches back to Compact through the shared view controls', () => {
    const { onExpanded } = expandedChart();
    fireEvent.click(screen.getByRole('button', { name: 'Compact' }));
    expect(onExpanded).toHaveBeenCalledWith(false);
  });
});
