// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SoundExampleGlyph } from './sound-example-glyph';
import { TileStampHint } from './tile-stamp-hint';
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
