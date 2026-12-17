import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CollectionPrint } from './collection-print';

describe('collection print entry selection', () => {
  it('prints every entry with All on and uses the count when All is off', () => {
    const entries = ['一', '二', '三'].map(hanzi => ({ hanzi, pinyin: 'p', meaning: 'meaning' }));
    render(<CollectionPrint name="Default" groups={[{ label: '', entries }]} loading={false} unmatched={0}/>);
    const all = screen.getByRole('button', { name: 'All' });
    const count = screen.getByRole('spinbutton', { name: 'Entries to print' });
    const practice = within(screen.getByRole('region', { name: 'Practice sheet preview' }));
    const solution = within(screen.getByRole('region', { name: 'Solution preview' }));
    expect(all).toHaveAttribute('aria-pressed', 'true');
    expect(practice.getAllByRole('img')).toHaveLength(3);
    fireEvent.change(count, { target: { value: '2' } });
    expect(all).toHaveAttribute('aria-pressed', 'false');
    expect(practice.getAllByRole('img')).toHaveLength(2);
    expect(solution.getAllByRole('img')).toHaveLength(2);
    fireEvent.click(all);
    expect(all).toHaveAttribute('aria-pressed', 'true');
    expect(count).toHaveValue(null);
    expect(practice.getAllByRole('img')).toHaveLength(3);
    expect(solution.getAllByRole('img')).toHaveLength(3);
    fireEvent.click(all);
    expect(all).toHaveAttribute('aria-pressed', 'false');
    expect(count).toHaveValue(1);
    expect(practice.getAllByRole('img')).toHaveLength(1);
  });
});