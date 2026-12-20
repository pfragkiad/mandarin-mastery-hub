// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SoundExampleGlyph } from './sound-example-glyph';
import { TileStampHint } from './tile-stamp-hint';
import { HintChar } from './lesson-hints';
vi.mock('./lesson-hints', async importOriginal => ({
  ...(await importOriginal<typeof import('./lesson-hints')>()),
  useLessonHints: () => ({ enabled: true }),
}));

describe('shared reference-glyph target', () => {
  it('keeps radical stamp and copy outside the same inner glyph target used by words', async () => {
    render(<SoundExampleGlyph glyph="一" copy stamp={<TileStampHint radicals={[1]}/>} fallback={null}/>);
    const glyph = screen.getByRole('button', { name: '一: quick card' });
    expect(glyph).toHaveClass('reference-glyph-target');
    expect(glyph.parentElement).toHaveClass('decomposition-glyph');
    expect(glyph.querySelector('.tile-copy')).toBeNull();
    expect(glyph.querySelector('.tile-stamp-hint')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Radical #1' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Radical #1');
  });
});

describe('boxed hint consistency', () => {
  it('keeps contextual decomposition stamps outside the smaller shared hint target', async () => {
    const navigate = vi.fn();
    render(<div onClick={navigate}><HintChar glyph="月" className="decomposition-glyph is-radical" radicals={[130]} radicalTitle="Declared radical of 腰 (UniHan)"><strong>月</strong></HintChar></div>);
    const target = screen.getByRole('button', { name: '月: quick card' });
    expect(target).toHaveClass('reference-glyph-target');
    expect(target).not.toHaveClass('decomposition-glyph');
    expect(target.parentElement).toHaveClass('decomposition-glyph', 'is-radical');
    expect(target.querySelector('.tile-stamp-hint')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Radical #74' })).toBeNull();
    const stamp = screen.getByRole('button', { name: 'Radical #130' });
    fireEvent.click(stamp);
    expect(await screen.findByRole('dialog')).toHaveTextContent('Declared radical of 腰 (UniHan)');
    expect(navigate).not.toHaveBeenCalled();
  });
});
