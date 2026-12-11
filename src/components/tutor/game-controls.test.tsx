import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FrequencyRangeControl, StrokeRangeControl } from './game-controls';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
}

describe('expandable game ranges', () => {
  it('keeps a stroke draft when its panel is closed and reopened', () => {
    const change = vi.fn();
    render(<StrokeRangeControl value="4-9" onChange={change}/>);
    const button = screen.getByRole('button', { name: /^Strokes:/ });
    expect(screen.queryByRole('slider', { name: 'Minimum strokes' })).toBeNull();
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    expect(screen.getByRole('slider', { name: 'Minimum strokes' })).toHaveAttribute('aria-valuenow', '4');
    expect(change).not.toHaveBeenCalled();
  });
  it('records exact numeric drafts and does not reset them when custom options mount', () => {
    const change = vi.fn();
    function Harness() {
      const [value, setValue] = useState('');
      return <form><FrequencyRangeControl value={value} maxRank={9933}
        groups={[{ value: '1-100', label: 'Rank 1–100', min: 1, max: 100 }, { value: '101-300', label: 'Rank 101–300', min: 101, max: 300 }]}
        onChange={next => { setValue(next); change(next); }}/></form>;
    }
    render(<Harness/>);
    fireEvent.click(screen.getByRole('button', { name: /^Rank:/ }));
    expect(screen.queryByRole('spinbutton', { name: 'From rank' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Advanced' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'To rank' }), { target: { value: '300' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'From rank' }), { target: { value: '37' } });
    expect(change).toHaveBeenLastCalledWith('range:37-300');
    expect(screen.getByRole('spinbutton', { name: 'From rank' })).toHaveValue(37);
    expect(screen.getByRole('spinbutton', { name: 'To rank' })).toHaveValue(300);
  });
  it('offers the rank source inside the Rank filter and names a non-default source on its trigger', () => {
    const pick = vi.fn();
    const { rerender } = render(<FrequencyRangeControl value="" groups={[]} maxRank={9933} source={{ value: 'written', defaultValue: 'written', onChange: pick }} onChange={() => undefined}/>);
    expect(screen.getByRole('button', { name: 'Rank: Any' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Rank: Any' }));
    const group = screen.getByRole('group', { name: 'Rank source' });
    expect(Array.from(group.querySelectorAll('button')).map(button => button.textContent)).toEqual(['Written', 'SUBTLEX', 'Chipola']);
    fireEvent.click(screen.getByRole('button', { name: 'SUBTLEX' }));
    expect(pick).toHaveBeenCalledExactlyOnceWith('subtlex');
    rerender(<FrequencyRangeControl value="" groups={[]} maxRank={9933} source={{ value: 'subtlex', defaultValue: 'written', onChange: pick }} onChange={() => undefined}/>);
    expect(screen.getByRole('button', { name: 'Rank: Any (SUBTLEX)' })).toBeInTheDocument();
  });
  it('has no rank source choice where only Written ranks exist', () => {
    render(<FrequencyRangeControl value="" groups={[]} maxRank={300} onChange={() => undefined}/>);
    fireEvent.click(screen.getByRole('button', { name: /^Rank:/ }));
    expect(screen.queryByRole('group', { name: 'Rank source' })).toBeNull();
  });
  it('clears only the stroke draft', () => {
    const change = vi.fn();
    render(<StrokeRangeControl value="9-15" onChange={change}/>);
    fireEvent.click(screen.getByRole('button', { name: /^Strokes:/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(change).toHaveBeenCalledExactlyOnceWith('');
  });
  it('clears the rank draft and widening together', () => {
    const change = vi.fn();
    render(<FrequencyRangeControl value="range:254-1000" upTo groups={[]} maxRank={9933} onChange={change}/>);
    fireEvent.click(screen.getByRole('button', { name: /^Rank:/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(change).toHaveBeenCalledExactlyOnceWith('', false);
  });
  it('Done closes the stroke panel and commits nothing', () => {
    const change = vi.fn();
    render(<StrokeRangeControl value="4-9" onChange={change}/>);
    fireEvent.click(screen.getByRole('button', { name: /^Strokes:/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('slider', { name: 'Minimum strokes' })).toBeNull();
    expect(change).not.toHaveBeenCalled();
  });
  it('Done closes the rank panel and commits nothing', () => {
    const change = vi.fn();
    render(<FrequencyRangeControl value="range:37-300" groups={[]} maxRank={9933} onChange={change}/>);
    fireEvent.click(screen.getByRole('button', { name: /^Rank:/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('button', { name: 'Advanced' })).toBeNull();
    expect(change).not.toHaveBeenCalled();
  });
  it('uses dynamic min and max stroke bounds from the available pool', () => {
    const change = vi.fn();
    render(<StrokeRangeControl value="" minStrokes={3} maxStrokes={36} onChange={change}/>);
    fireEvent.click(screen.getByRole('button', { name: /^Strokes:/ }));
    expect(screen.getByText('3 – 36 strokes')).toBeTruthy();
    expect(screen.getByRole('slider', { name: 'Minimum strokes' })).toHaveAttribute('aria-valuemin', '3');
    expect(screen.getByRole('slider', { name: 'Minimum strokes' })).toHaveAttribute('aria-valuemax', '36');
    expect(screen.getByRole('slider', { name: 'Maximum strokes' })).toHaveAttribute('aria-valuenow', '36');
  });
});
const RANK_GROUPS = [
  { value: '1-100', label: 'Rank 1–100', min: 1, max: 100 },
  { value: '101-300', label: 'Rank 101–300', min: 101, max: 300 },
  { value: '301-500', label: 'Rank 301–500', min: 301, max: 500 },
  { value: '501-1000', label: 'Rank 501–1,000', min: 501, max: 1000 },
  { value: '1001-2000', label: 'Rank 1,001–2,000', min: 1001, max: 2000 },
  { value: 'unranked', label: 'Unranked', min: 0, max: 0 },
];

describe('rank colour tiers in the frequency control', () => {
  it('tints the Rank summary with the tier of the range it currently holds', () => {
    const { container } = render(<FrequencyRangeControl value="1001-2000" groups={RANK_GROUPS} maxRank={9933} onChange={() => undefined}/>);
    expect(screen.getByRole('button', { name: /^Rank: / })).toBeTruthy();
    expect(container.querySelector('span.usage-low')).toBeTruthy();
  });
  it('uses the flatter idiom tiers so 1,001–2,000 reads gold, not grey', () => {
    const { container } = render(<FrequencyRangeControl value="1001-2000" scale="idiom" groups={RANK_GROUPS} maxRank={9933} onChange={() => undefined}/>);
    expect(container.querySelector('span.usage-inter')).toBeTruthy();
    expect(container.querySelector('span.usage-low')).toBeNull();
  });
  it('colours a custom advanced range by its last recorded rank', () => {
    const { container } = render(<FrequencyRangeControl value="range:254-1000" groups={[]} maxRank={9933} onChange={() => undefined}/>);
    expect(container.querySelector('span.usage-mid')).toBeTruthy();
  });
  it('leaves All ranks and the recorded Unranked group untinted', () => {
    expect(render(<FrequencyRangeControl value="" groups={RANK_GROUPS} maxRank={9933} onChange={() => undefined}/>).container.querySelector('[class*="usage-"]')).toBeNull();
    expect(render(<FrequencyRangeControl value="unranked" groups={RANK_GROUPS} maxRank={9933} onChange={() => undefined}/>).container.querySelector('[class*="usage-"]')).toBeNull();
  });
});
