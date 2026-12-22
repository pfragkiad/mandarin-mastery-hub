import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { hydrateCharacterVariants, type CharacterVariantFile } from '@/lib/character-variants';
import { GridPairMarker } from './verified-pair-badge';

beforeEach(() => hydrateCharacterVariants(JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8')) as CharacterVariantFile));
afterEach(cleanup);

describe('Visible grid pair marker', () => {
  it('shows the verified 东/東 relationship with an independent click hint', () => {
    let selected = false;
    render(<div onClick={() => { selected = true; }}><GridPairMarker forms={['东', '東']}/></div>);
    fireEvent.click(screen.getByRole('button', { name: 'One-to-one pair: 东 and 東' }));
    expect(screen.getByText('These are a one-to-one simplified–traditional pair. The traditional form is the same in Taiwan and Hong Kong.')).toBeTruthy();
    expect(selected).toBe(false);
  });
  it('marks the printed-shape pair 兑/兌 with its own regional hint', () => {
    render(<GridPairMarker forms={['兑', '兌']}/>);
    fireEvent.click(screen.getByRole('button', { name: 'One-to-one pair: 兑 and 兌' }));
    expect(screen.getByText('These are a one-to-one pair: two printed shapes of the same character, not a simplification. Mainland China and Hong Kong write 兑; Taiwan writes 兌.')).toBeTruthy();
  });
  it('does not mark contextual 郁/鬱 forms', () => {
    render(<GridPairMarker forms={['郁', '鬱']}/>);
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('does not mark a single visible form', () => {
    render(<GridPairMarker forms={['东']}/>);
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('does not mark groups with additional forms', () => {
    render(<GridPairMarker forms={['东', '東', '木']}/>);
    expect(screen.queryByRole('button')).toBeNull();
  });
});