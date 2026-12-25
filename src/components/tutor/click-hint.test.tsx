// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HintPill } from './click-hint';
import { RadicalPill } from './radical-pill';
import { TileStampHint } from './tile-stamp-hint';

describe('shared explanatory hints', () => {
  it('opens a radical by click, not hover, without opening its card', async () => {
    const select = vi.fn();
    render(<div onClick={select}><RadicalPill number={93} title="Sourced Kangxi radical identity"/></div>);
    const target = screen.getByRole('button', { name: 'Kangxi radical 93' });
    fireEvent.pointerMove(target);
    fireEvent.focus(target);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(target).not.toHaveAttribute('title');
    fireEvent.click(target);
    expect(await screen.findByRole('dialog')).toHaveTextContent('Sourced Kangxi radical identity');
    expect(select).not.toHaveBeenCalled();
    fireEvent.click(target);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each(['Enter', ' '])('opens a Traditional pill with %s without activating its card', async key => {
    const select = vi.fn();
    render(<div onKeyDown={select}><HintPill title="Traditional-form record">Traditional</HintPill></div>);
    const target = screen.getByRole('button', { name: 'Traditional' });
    fireEvent.keyDown(target, { key });
    expect(await screen.findByRole('dialog')).toHaveTextContent('Traditional-form record');
    expect(select).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('a tile stamp shares click-only behavior and keeps the surrounding link inactive', async () => {
    const select = vi.fn();
    render(<a href="/characters" onClick={select}><TileStampHint glyph="牛" radicals={[93]}/></a>);
    const target = screen.getByRole('button', { name: 'Radical #93' });
    fireEvent.pointerMove(target);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(target);
    expect(await screen.findByRole('dialog')).toHaveTextContent('This character is itself a dictionary radical.');
    expect(select).not.toHaveBeenCalled();
  });
});
