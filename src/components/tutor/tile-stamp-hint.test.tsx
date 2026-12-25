// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CONTEXT_DEPENDENT, hydrateCharacterVariants } from '@/lib/character-variants';
import { TileStampHint } from './tile-stamp-hint';

beforeAll(() => {
  hydrateCharacterVariants({
    schemaVersion: 1,
    source: 'test',
    groups: { 纰: ['紕'], 后: ['後'] },
    associationNotes: {
      后: {
        後: { classification: CONTEXT_DEPENDENT, explanation: '后 remains 后 when queen' },
      },
    },
  });
});

describe('TileStampHint', () => {
  it.each(['Characters', 'Components', 'Radicals'] as const)('identifies 忄 as a component form of 心 in %s', async kind => {
    render(<TileStampHint glyph="忄" radicals={[61]} kind={kind}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Radical #61' }));
    const hint = await screen.findByRole('dialog');
    expect(hint).toHaveTextContent('Component form of 心.');
    expect(hint).not.toHaveTextContent('This character is itself');
  });

  it.each([['心', 61], ['门', 169]] as const)('keeps character wording for the actual character %s even on a Components tile', async (glyph, number) => {
    render(<TileStampHint glyph={glyph} radicals={[number]} kind="Components"/>);
    fireEvent.click(screen.getByRole('button', { name: `Radical #${number}` }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('This character is itself a dictionary radical.');
  });

  it('keeps the stamped family for a shared non-character variant', async () => {
    render(<TileStampHint glyph="阝" radicals={[170]}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Radical #170' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Component form of 阜.');
  });

  it('preserves the owning character’s contextual explanation', async () => {
    render(<TileStampHint glyph="忄" radicals={[61]} description="Declared radical of 他 (Unihan)"/>);
    fireEvent.click(screen.getByRole('button', { name: 'Radical #61' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Declared radical of 他 (Unihan)');
  });

  it('names the simplified counterpart for an ordinary traditional character', async () => {
    render(<TooltipProvider delayDuration={0}><TileStampHint traditional glyph="紕"/></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Traditional character' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Traditional form of 纰.');
  });

  it('notes context-dependent simplified counterparts without calling them standalone', async () => {
    render(<TooltipProvider delayDuration={0}><TileStampHint traditional glyph="後"/></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Traditional character' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Traditional form of 后 in some meanings.');
  });

  it('distinguishes a standalone traditional character with no simplified counterpart', async () => {
    render(<TooltipProvider delayDuration={0}><TileStampHint traditional glyph="嶽"/></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Traditional character' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Traditional character with no simplified counterpart.');
  });

  it('distinguishes a standalone traditional component with no simplified counterpart', async () => {
    render(<TooltipProvider delayDuration={0}><TileStampHint traditional glyph="昜" kind="Components"/></TooltipProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Traditional component' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Traditional component with no simplified counterpart.');
  });
});