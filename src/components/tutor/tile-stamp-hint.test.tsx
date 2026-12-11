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
  it('names the simplified counterpart for an ordinary traditional character', async () => {
    render(<TooltipProvider delayDuration={0}><TileStampHint traditional glyph="紕"/></TooltipProvider>);
    fireEvent.pointerMove(screen.getByRole('img', { name: 'Traditional character' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Traditional form of 纰.');
  });

  it('notes context-dependent simplified counterparts without calling them standalone', async () => {
    render(<TooltipProvider delayDuration={0}><TileStampHint traditional glyph="後"/></TooltipProvider>);
    fireEvent.pointerMove(screen.getByRole('img', { name: 'Traditional character' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Traditional form of 后 in some meanings.');
  });

  it('distinguishes a standalone traditional character with no simplified counterpart', async () => {
    render(<TooltipProvider delayDuration={0}><TileStampHint traditional glyph="嶽"/></TooltipProvider>);
    fireEvent.pointerMove(screen.getByRole('img', { name: 'Traditional character' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Traditional character with no simplified counterpart.');
  });

  it('distinguishes a standalone traditional component with no simplified counterpart', async () => {
    render(<TooltipProvider delayDuration={0}><TileStampHint traditional glyph="昜" kind="Components"/></TooltipProvider>);
    fireEvent.pointerMove(screen.getByRole('img', { name: 'Traditional component' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Traditional component with no simplified counterpart.');
  });
});