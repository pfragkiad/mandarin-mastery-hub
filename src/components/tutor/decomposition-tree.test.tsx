import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { DecompositionTree } from './decomposition-tree';
import { RecordedDecomposition, SourceGlyphs } from './character-enrichment';
import type { CharacterEnrichment } from '@/lib/character-enrichment';
import { playCharacter } from '@/lib/catalog-store';
import { pronunciationAvailable } from '@/lib/audio';
import { lessonGlyphHints } from '@/lib/lesson-hints';
const hints = vi.hoisted(() => ({ enabled: false, open: vi.fn(), card: undefined as undefined | ((close: () => void) => ReactNode), radicals: undefined as number[] | undefined }));
vi.mock('./sentence-section', () => ({ SentenceHints: ({ children }: { children: ReactNode }) => children }));
vi.mock('./lesson-hints', () => ({
  useLessonHints: () => ({ enabled: hints.enabled }),
  HintChar: ({ glyph, children, className, renderCard, radicals }: { glyph: string; children: ReactNode; className: string; renderCard?: (close: () => void) => ReactNode; radicals?: number[] }) => <span role="button" aria-label={`${glyph}: quick card`} className={className} onClick={() => { hints.card = renderCard; hints.radicals = radicals; hints.open(glyph); }}>{children}</span>,
}));

vi.mock('@tanstack/react-router', () => ({
  // The real Link forwards the button's classes onto its anchor, so the box styling stays observable in tests.
  Link: ({ children, className, search }: { children?: ReactNode; className?: string; search?: { id?: string } }) => <a className={className} href={search?.id}>{children}</a>,
}));
vi.mock('./workspace', () => ({
  useOptionalWorkspace: () => null,
  useWorkspace: () => ({
    items: [], saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: false, pinyin: true, slow: false },
    catalogVersion: 0, theme: 'light',
  }),
}));
vi.mock('@/lib/catalog-store', async importOriginal => ({
  ...(await importOriginal<object>()),
  characterRecording: () => null,
  playCharacter: vi.fn(async () => null),
}));
vi.mock('./use-pronunciation-availability', () => ({
  usePronunciationAvailability: (hasRecording: boolean, reading?: string | null) =>
    pronunciationAvailable(hasRecording, reading, true),
}));

describe('Decomposition component audio', () => {
  it('reveals radical 2 with the displayed gǔn reading, exactly like its visible speaker, not secondary shù', () => {
    vi.mocked(playCharacter).mockClear();
    render(<RecordedDecomposition tree={{ glyph: '⿰', position: '', children: [{ glyph: '丨', position: 'right' }] }} source="test" record={null}/>);
    fireEvent.click(screen.getByRole('switch', { name: 'Hide translation and pinyin' }));
    const tile = screen.getByRole('button', { name: 'Reveal 丨 translation and pinyin' });
    fireEvent.click(tile);
    expect(tile.querySelector('.pinyin')).toHaveTextContent('gǔn');
    expect(playCharacter).toHaveBeenCalledExactlyOnceWith('丨', false, 'gǔn');
    fireEvent.click(screen.getByRole('button', { name: 'Listen to 丨 gǔn' }));
    expect(playCharacter).toHaveBeenCalledTimes(2);
    expect(playCharacter).toHaveBeenLastCalledWith('丨', false, 'gǔn');
    fireEvent.click(tile);
    expect(playCharacter).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(tile, { key: 'Enter' });
    expect(playCharacter).toHaveBeenCalledTimes(3);
    expect(playCharacter).toHaveBeenLastCalledWith('丨', false, 'gǔn');
  });
  it('disables hidden occurrence hints and restores them only after that tile is revealed', () => {
    hints.enabled = true;
    hints.open.mockClear();
    try {
      render(<DecompositionTree hideContent node={{ glyph: '⿰', position: '', children: [{ glyph: '木', position: 'left' }, { glyph: '水', position: 'right' }] }}/>);
      const wood = screen.getByRole('button', { name: 'Reveal 木 translation and pinyin' });
      expect(screen.queryByRole('button', { name: '木: quick card' })).not.toBeInTheDocument();
      expect(wood.querySelector('.decomposition-facts')).toHaveAttribute('inert');
      fireEvent.click(wood.querySelector('.decomposition-glyph')!);
      expect(hints.open).not.toHaveBeenCalled();
      expect(wood.querySelector('.decomposition-facts')).not.toHaveAttribute('inert');
      fireEvent.click(screen.getByRole('button', { name: '木: quick card' }));
      expect(hints.open).toHaveBeenCalledExactlyOnceWith('木');
      expect(screen.queryByRole('button', { name: '水: quick card' })).not.toBeInTheDocument();
      fireEvent.click(wood);
      expect(screen.queryByRole('button', { name: '木: quick card' })).not.toBeInTheDocument();
    } finally { hints.enabled = false; }
  });
  it('keeps the owning root visible while hiding its parts, with or without a separate owner row', () => {
    const node = { glyph: '木', position: '', children: [{ glyph: '一', position: 'top' }] };
    const { container, rerender } = render(<DecompositionTree hideContent node={node}/>);
    expect(screen.queryByRole('button', { name: 'Reveal 木 translation and pinyin' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reveal 一 translation and pinyin' })).toHaveAttribute('data-content-hidden', 'true');
    expect(container.querySelector('.decomposition-part')).not.toHaveAttribute('data-content-hidden');
    rerender(<DecompositionTree hideContent node={node} owner="林" resolve={async () => null}/>);
    expect(screen.queryByRole('button', { name: 'Reveal 林 translation and pinyin' })).not.toBeInTheDocument();
    expect(container.querySelector('.decomposition-owning-root .decomposition-facts')).not.toHaveAttribute('inert');
    expect(screen.getByRole('button', { name: 'Reveal 木 translation and pinyin' })).toHaveAttribute('data-content-hidden', 'true');
  });
  it('defaults reveal audio on and plays the exact tile reading only on enabled reveals in either source', () => {
    vi.mocked(playCharacter).mockClear();
    const tree = { glyph: '⿰', position: '', children: [{ glyph: '木', position: 'left' }, { glyph: '水', position: 'right' }] };
    const record = { comparison: { alternatives: [{ directG: true, expression: '⿱木木', qualifiers: 'G', virtualG: false }] } } as CharacterEnrichment;
    render(<RecordedDecomposition tree={tree} source="test" record={record}/>);
    const audio = screen.getByRole('switch', { name: 'Audio on reveal' });
    expect(audio).toHaveAttribute('aria-checked', 'true');
    expect(playCharacter).not.toHaveBeenCalled();
    fireEvent.click(audio); // Explicitly disabling audio keeps reveals silent.
    fireEvent.click(screen.getByRole('switch', { name: 'Hide translation and pinyin' }));
    const parts = screen.getAllByRole('button', { name: 'Reveal 木 translation and pinyin' });
    fireEvent.click(parts[0]!);
    expect(playCharacter).not.toHaveBeenCalled();
    fireEvent.click(audio);
    expect(playCharacter).not.toHaveBeenCalled();
    fireEvent.click(parts[0]!); // Hide is silent.
    expect(playCharacter).not.toHaveBeenCalled();
    fireEvent.click(parts[0]!);
    expect(playCharacter).toHaveBeenCalledExactlyOnceWith('木', false, 'mù');
    fireEvent.keyDown(parts[2]!, { key: 'Enter' });
    expect(playCharacter).toHaveBeenCalledTimes(2);
    expect(playCharacter).toHaveBeenLastCalledWith('木', false, 'mù');
    fireEvent.click(screen.getByRole('button', { name: '2 revealed · Hide again' }));
    expect(playCharacter).toHaveBeenCalledTimes(2);
    fireEvent.click(audio);
    fireEvent.click(parts[2]!);
    expect(playCharacter).toHaveBeenCalledTimes(2);
  });
  it('keeps unavailable source parts silent when Audio on reveal is enabled', () => {
    vi.mocked(playCharacter).mockClear();
    render(<RecordedDecomposition tree={{ glyph: '⿰', position: '', children: [{ glyph: '?', position: 'left' }, { glyph: '木', position: 'right' }] }} source="test" record={null}/>);
    fireEvent.click(screen.getByRole('switch', { name: 'Hide translation and pinyin' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reveal ? translation and pinyin' }));
    expect(playCharacter).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Hide ? translation and pinyin' })).not.toHaveAttribute('data-content-hidden');
  });
  it('counts independent reveals across both sources and hides them again without resetting collapse', () => {
    const tree = { glyph: '⿰', position: '', children: [{ glyph: '木', position: 'left' }, { glyph: '水', position: 'right' }] };
    const record = { comparison: { alternatives: [{ directG: true, expression: '⿱木木', qualifiers: 'G', virtualG: false }] } } as CharacterEnrichment;
    render(<RecordedDecomposition tree={tree} source="test" record={record}/>);
    expect(screen.queryByRole('button', { name: /revealed · Hide again/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Hide translation and pinyin' }));
    const parts = screen.getAllByRole('button', { name: 'Reveal 木 translation and pinyin' });
    expect(parts).toHaveLength(3);
    fireEvent.click(parts[0]!);
    expect(screen.getByRole('button', { name: '1 revealed · Hide again' })).toBeInTheDocument();
    fireEvent.click(parts[2]!);
    fireEvent.click(screen.getByRole('switch', { name: 'Minimal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Collapse ⿱ decomposition' }));
    fireEvent.click(screen.getByRole('button', { name: '2 revealed · Hide again' }));
    for (const part of parts) expect(part).toHaveAttribute('data-content-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Expand ⿱ decomposition' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /revealed · Hide again/ })).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Hide translation and pinyin' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(parts[2]!);
    fireEvent.click(screen.getByRole('switch', { name: 'Hide translation and pinyin' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Hide translation and pinyin' }));
    expect(parts[2]).toHaveAttribute('data-content-hidden', 'true');
    expect(screen.queryByRole('button', { name: /revealed · Hide again/ })).not.toBeInTheDocument();
  });
  it('reveals and hides only the clicked occurrence and preserves independent audio controls', () => {
    render(<DecompositionTree hideContent node={{ glyph: '⿰', position: '', children: [{ glyph: '木', position: 'left' }, { glyph: '木', position: 'right' }] }}/>);
    const parts = screen.getAllByRole('button', { name: 'Reveal 木 translation and pinyin' });
    for (const part of parts) expect(part).toHaveAttribute('data-content-hidden', 'true');
    fireEvent.click(parts[0]!);
    expect(parts[0]).not.toHaveAttribute('data-content-hidden');
    expect(parts[1]).toHaveAttribute('data-content-hidden', 'true');
    fireEvent.click(parts[0]!.querySelector('button.decomposition-listen')!);
    expect(parts[0]).not.toHaveAttribute('data-content-hidden');
    fireEvent.keyDown(parts[0]!, { key: 'Enter' });
    expect(parts[0]).toHaveAttribute('data-content-hidden', 'true');
    expect(parts[1]).toHaveAttribute('data-content-hidden', 'true');
  });
  it('shows the same validated ⺍ variant translation as its hint, not the positional description', () => {
    const { container } = render(<DecompositionTree node={{ glyph: '⺍', position: 'top' }} owner="学"/>);
    const meaning = container.querySelector('.decomposition-meaning');
    const hint = lessonGlyphHints('⺍', false).find(item => item.kind === 'Components');
    expect(hint?.meaning).toContain('small, tiny, insignificant');
    expect(meaning?.textContent).toBe(hint?.meaning);
    expect(meaning?.textContent).not.toContain('Top-position component');
    expect(screen.getByText('xiǎo')).toBeInTheDocument();
  });

  it('collapses and reopens a branch without losing its recorded children', () => {
    const { container } = render(<DecompositionTree node={{ glyph: '⿱', position: 'root', children: [{ glyph: '木', position: 'top' }] }}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse ⿱ decomposition' }));
    expect(container.querySelector('ul')).toHaveAttribute('hidden');
    fireEvent.click(screen.getByRole('button', { name: 'Expand ⿱ decomposition' }));
    expect(container.querySelector('ul')).not.toHaveAttribute('hidden');
    expect(container.querySelector('a.decomposition-glyph')).toHaveAttribute('href', 'Components:木');
  });
  it('keeps layout children reachable with names hidden and restores their remembered collapse', () => {
    const node = { glyph: '⿱', position: 'root', children: [{ glyph: '木', position: 'top' }] };
    const { container, rerender } = render(<DecompositionTree node={node} structureNames/>);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse ⿱ decomposition' }));
    expect(container.querySelector('ul')).toHaveAttribute('hidden');
    rerender(<DecompositionTree node={node} structureNames={false}/>);
    expect(container.querySelector('ul')).not.toHaveAttribute('hidden');
    rerender(<DecompositionTree node={node} structureNames/>);
    expect(container.querySelector('ul')).toHaveAttribute('hidden');
  });
  it('still collapses glyph children while structure names are hidden', () => {
    render(<DecompositionTree structureNames={false} node={{ glyph: '木', position: '', children: [{ glyph: '一', position: 'top' }] }}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse 木 decomposition' }));
    expect(screen.getByRole('button', { name: 'Expand 木 decomposition' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('一').closest('ul')).toHaveAttribute('hidden');
  });
  it('keeps a nested layout slot collapsible without names or a glyph tile', () => {
    const node = { glyph: '⿻', position: '', children: [{ glyph: '⿱', position: 'first', children: [{ glyph: '木', position: 'top' }] }] };
    const { container, rerender } = render(<DecompositionTree node={node} structureNames={false}/>);
    const nested = container.querySelector('li.decomposition-operator li.decomposition-operator > ul');
    fireEvent.click(screen.getByRole('button', { name: 'Collapse ⿱ decomposition' }));
    expect(nested).toHaveAttribute('hidden');
    expect(screen.getByRole('button', { name: 'Expand ⿱ decomposition' })).toHaveAttribute('aria-expanded', 'false');
    rerender(<DecompositionTree node={node} structureNames/>);
    expect(nested).toHaveAttribute('hidden');
    rerender(<DecompositionTree node={node} structureNames={false}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Expand ⿱ decomposition' }));
    expect(nested).not.toHaveAttribute('hidden');
  });
  it('links 木 and 卓 to Components but 杲 to its Characters record', () => {
    const { container } = render(<DecompositionTree node={{ glyph: '⿱', position: '', children: [{ glyph: '卓', position: 'top' }, { glyph: '木', position: 'bottom' }, { glyph: '杲', position: 'bottom' }] }}/>);
    expect([...container.querySelectorAll('a.decomposition-glyph')].map(link => link.getAttribute('href'))).toEqual(['Components:卓', 'Components:木', 'Characters:杲']);
  });
  it('opens the exact unlisted 𠃋 leaf in 车 without inventing speech or a library link', () => {
    hints.enabled = true;
    try {
      const { container } = render(<DecompositionTree node={{ glyph: '𠃋', position: 'overlaid' }} owner="车"/>);
      fireEvent.click(screen.getByRole('button', { name: '𠃋: quick card' }));
      expect(hints.open).toHaveBeenCalledWith('𠃋');
      expect(screen.queryByRole('button', { name: /Listen/ })).not.toBeInTheDocument();
      expect(container.querySelector('a')).toBeNull();
    } finally { hints.enabled = false; }
  });
  it('opens the exact stroke-only ㇒ quick card and speaks its recorded 撇 name', () => {
    hints.enabled = true;
    try {
      render(<DecompositionTree node={{ glyph: '㇒', position: 'bottom' }} owner="耂"/>);
      fireEvent.click(screen.getByRole('button', { name: '㇒: quick card' }));
      expect(hints.open).toHaveBeenCalledWith('㇒');
      fireEvent.click(screen.getByRole('button', { name: 'Listen to 撇' }));
      expect(playCharacter).toHaveBeenCalledWith('撇', false, 'piě');
    } finally { hints.enabled = false; }
  });
  it('shows a speaker beside the component pinyin and plays that component', async () => {
    render(<DecompositionTree node={{ glyph: '木', position: 'right' }}/>);
    const button = screen.getByRole('button', { name: 'Listen to 木' });
    fireEvent.click(button);
    expect(playCharacter).toHaveBeenCalledWith('木', false, 'mù');
  });

  it('speaks the main radical form for a variant with no recorded name', async () => {
    render(<DecompositionTree node={{ glyph: '⻗', position: '' }}/>);
    expect(screen.getByText('yǔ')).toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Listen to 雨' });
    fireEvent.click(button);
    expect(playCharacter).toHaveBeenCalledWith('雨', false, 'yǔ');
  });

  it('keeps an unknown or missing part unpronounceable', () => {
    render(<DecompositionTree node={{ glyph: '?', position: '' }}/>);
    expect(screen.queryByRole('button', { name: /audio|Listen/i })).not.toBeInTheDocument();
  });
});

describe('breakdown character boxes', () => {
  it('keeps one character inside each bordered box, with its label outside', () => {
    const { container } = render(<DecompositionTree node={{ glyph: '木', position: 'right' }}/>);
    expect(container.querySelector('a.decomposition-glyph')?.textContent).toBe('木');
  });

  it('boxes a part that has no library card instead of leaving it bare', () => {
    const { container } = render(<DecompositionTree node={{ glyph: '?', position: '' }}/>);
    expect(container.querySelector('.decomposition-glyph.decomposition-glyph-static')?.textContent).toBe('?');
  });

  it('keeps an unlinked part in the same box/text split as linked parts, so scaling never resizes its border', () => {
    // The unknown-part placeholder is the one breakdown tile with no destination at all.
    const { container } = render(<DecompositionTree node={{ glyph: '?', position: 'right' }}/>);
    const box = container.querySelector('.decomposition-glyph.decomposition-glyph-static');
    expect(box?.tagName).toBe('SPAN');
    expect(box?.querySelector(':scope > strong')?.textContent).toBe('?');
    expect((box as HTMLElement)?.style.transform ?? '').toBe('');
  });

  it('links an unlisted Unicode part to its graphical component card instead of leaving it bare', () => {
    const { container } = render(<DecompositionTree node={{ glyph: '𠃋', position: 'overlaid' }} owner="车"/>);
    const tile = container.querySelector('a.decomposition-glyph');
    expect(tile?.textContent).toBe('𠃋');
    expect(tile?.classList.contains('is-graphical')).toBe(true);
  });

  it('never scales a tile glyph when ink measurement is unavailable (fail closed)', () => {
    // jsdom has no canvas pixel measurement; the visual fit must stay off, not throw.
    const { container } = render(<DecompositionTree node={{ glyph: '辶', position: 'outer' }}/>);
    const text = container.querySelector('.decomposition-glyph strong');
    expect(text?.textContent).toBe('辶');
    expect((text as HTMLElement)?.style.transform ?? '').toBe('');
  });
});

describe('hanzi quoted inside a source note', () => {
  it('boxes recorded supplementary forms beyond the old Unicode cutoff', () => {
    const { container } = render(<SourceGlyphs text="⿰𥐞𰀡𱒌"/>);
    expect([...container.querySelectorAll('.source-glyph-box')].map(node => node.textContent)).toEqual(['𥐞', '𰀡', '𱒌']);
    expect(container.textContent).toBe('⿰𥐞𰀡𱒌');
  });
  it('boxes every character in a raw expression and leaves the notation plain', () => {
    const { container } = render(<SourceGlyphs text="⿵冂⿱一丨"/>);
    expect([...container.querySelectorAll('.source-glyph-box')].map(node => node.textContent)).toEqual(['冂', '一', '丨']);
    expect(container.textContent).toBe('⿵冂⿱一丨');
  });
});

it('opens 勿 as an exact-glyph quick card rather than choosing its Character record', () => {
  hints.enabled = true;
  render(<DecompositionTree node={{ glyph: '勿', position: 'left' }} owner="豕"/>);
  fireEvent.click(screen.getByRole('button', { name: '勿: quick card' }));
  expect(hints.open).toHaveBeenCalledWith('勿');
  hints.enabled = false;
});

it('marks pure Components parts with is-component instead of character green, while radicals keep is-radical', () => {
  const { container: comp } = render(<DecompositionTree node={{ glyph: '戊', position: 'outer' }} owner="咸"/>);
  const compTile = comp.querySelector('.decomposition-glyph');
  expect(compTile?.classList.contains('is-component')).toBe(true);
  expect(compTile?.classList.contains('is-radical')).toBe(false);

  const { container: rad } = render(<DecompositionTree node={{ glyph: '口', position: 'inner' }} owner="咸"/>);
  const radTile = rad.querySelector('.decomposition-glyph');
  expect(radTile?.classList.contains('is-radical')).toBe(true);
  expect(radTile?.classList.contains('is-component')).toBe(false);
});

it('keeps a stroke-only source token bound to its recorded Stroke identity', () => {
  const { container } = render(<DecompositionTree node={{ glyph: '㇒', position: 'bottom' }} owner="耂"/>);
  const tile = container.querySelector('.decomposition-glyph');
  expect(tile?.classList.contains('is-stroke')).toBe(true);
  expect(tile?.classList.contains('is-component')).toBe(false);
  expect(tile?.classList.contains('is-radical')).toBe(false);
});

// Owner rule: a look-alike part follows the owning character's declared radical, in its quick
// card too — 月 inside 腰 is the 肉 form (Radical #130, ròu), never 月 "moon" (Radical #74).
it('opens the 肉 #130 quick card for 月 in 腰, not the 月 #74 moon records', () => {
  hints.enabled = true;
  try {
    render(<DecompositionTree node={{ glyph: '月', position: 'left' }} owner="腰"/>);
    fireEvent.click(screen.getByRole('button', { name: '月: quick card' }));
    const card = render(<>{hints.card?.(() => {})}</>).container;
    expect(card.textContent).toContain('Radical #130');
    const target = card.querySelector('a.lesson-hint-word-target');
    expect(target?.classList.contains('lesson-hint-word-arrow')).toBe(true);
    expect(target?.querySelector('svg')).not.toBeNull();
    expect(card.textContent).toContain('ròu');
    expect(card.textContent).not.toContain('#74');
    expect(card.textContent).not.toContain('yuè');
  } finally { hints.enabled = false; hints.card = undefined; }
});

// 王 on the left of 理 (declared 玉 #96) is the jade form, never the character 王 wáng "king".
it('opens the 玉 #96 quick card for 王 in 理, not the 王 king records', () => {
  hints.enabled = true;
  try {
    const row = render(<DecompositionTree node={{ glyph: '王', position: 'left' }} owner="理"/>).container;
    expect(row.textContent).toContain('jade');
    expect(row.textContent).not.toContain('king');
    fireEvent.click(screen.getByRole('button', { name: '王: quick card' }));
    const card = render(<>{hints.card?.(() => {})}</>).container;
    expect(card.textContent).toContain('Radical #96');
    expect(card.textContent).toContain('yù');
    expect(card.textContent).not.toContain('wáng');
  } finally { hints.enabled = false; hints.card = undefined; }
});

// 顼's dictionary radical is 頁, so 王 stays "king" on its own; once the etymology identifies
// 玉 at that place the Hanzi tile reads as jade. A form that is no recorded 玉 form is untouched.
it('shows 王 in 顼 as jade only where the etymology identified 玉 at that place', () => {
  const plain = render(<DecompositionTree node={{ glyph: '王', position: 'left' }} owner="顼"/>).container;
  expect(plain.textContent).toContain('king');
  const jade = render(<DecompositionTree node={{ glyph: '王', position: 'left' }} owner="顼" identified={{ '': '玉' }}/>).container;
  expect(jade.textContent).toContain('jade');
  expect(jade.textContent).toContain('Radical #96');
  expect(jade.textContent).not.toContain('king');
  const other = render(<DecompositionTree node={{ glyph: '木', position: 'left' }} owner="顼" identified={{ '': '玉' }}/>).container;
  expect(other.textContent).not.toContain('jade');
});

// The quick card's Radical pill must repeat the radical(s) resolved for that exact occurrence.
it.each([
  ['阝', 'left', '防', [170]],
  ['斗', 'right', '科', [68, 191]],
  ['斗', 'right', '料', [68]],
  ['月', 'right', '明', [74]],
])('gives the %s quick card (%s of %s) the same radical numbers as its row: %j', (glyph, position, owner, numbers) => {
  hints.enabled = true;
  try {
    render(<DecompositionTree node={{ glyph, position }} owner={owner}/>);
    fireEvent.click(screen.getByRole('button', { name: `${glyph}: quick card` }));
    expect(hints.radicals).toEqual(numbers);
  } finally { hints.enabled = false; hints.radicals = undefined; }
});
