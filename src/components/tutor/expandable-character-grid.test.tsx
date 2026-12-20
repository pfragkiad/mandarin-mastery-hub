import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { completePreviewRow, ExpandableCharacterGrid } from './expandable-character-grid';

describe('Collapsed preview row completion', () => {
  it('adds the next records needed to fill a partial multi-column row', () => {
    expect(completePreviewRow(5, 2, 9)).toBe(6);
    expect(completePreviewRow(5, 3, 9)).toBe(6);
    expect(completePreviewRow(12, 5, 20)).toBe(15);
  });

  it('keeps full rows, single-column lists and the final partial row unchanged', () => {
    expect(completePreviewRow(6, 2, 9)).toBe(6);
    expect(completePreviewRow(5, 1, 9)).toBe(5);
    expect(completePreviewRow(5, 2, 5)).toBe(5);
    expect(completePreviewRow(6, 4, 6)).toBe(6);
  });
});

describe('Expandable character examples', () => {
  it('accepts one shared collection layout control without adding per-section switches', () => {
    const cards = ['一', '二'].map(glyph => <a key={glyph} href={`/characters?id=Characters:${glyph}`}>{glyph}</a>);
    const { container, rerender } = render(<ExpandableCharacterGrid cards={cards} initialCount={2} controlledList={false}/>);
    expect(screen.queryByRole('button', { name: 'List view' })).toBeNull();
    expect(container.querySelector('.small-card-list')).toBeNull();
    rerender(<ExpandableCharacterGrid cards={cards} initialCount={2} controlledList={true}/>);
    expect(container.querySelector('.small-card-list')).not.toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.getByRole('link', { name: '二' })).toHaveAttribute('href', '/characters?id=Characters:二');
  });

  it('keeps exact destinations and the expanded set when switching display layouts', () => {
    const cards = ['一', '二', '三'].map(glyph => <a key={glyph} href={`/characters?id=Characters:${glyph}`}>{glyph}</a>);
    const { container } = render(<ExpandableCharacterGrid cards={cards} initialCount={2}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Show all 3' }));
    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('.small-card-list')).not.toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.getByRole('link', { name: '三' })).toHaveAttribute('href', '/characters?id=Characters:三');
    fireEvent.click(screen.getByRole('button', { name: 'Grid view' }));
    expect(container.querySelector('.small-card-list')).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });
  it('filters only expanded results and restores the original preview on collapse', () => {
    const cards = ['destination', 'school', 'home'].map(id => <a key={id} href={`/vocabulary?word=${id}`}>{id}</a>);
    render(<ExpandableCharacterGrid cards={cards} initialCount={2} label="All phrase examples" searchTexts={['目的地 mùdìdi destination', '学校 xuéxiào school', '家 jiā home']}/>);
    expect(screen.queryByRole('searchbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show all 3' }));
    expect(screen.getByText('3 matches')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'mudidi' } });
    expect(screen.getByRole('link', { name: 'destination' })).toHaveAttribute('href', '/vocabulary?word=destination');
    expect(screen.queryByRole('link', { name: 'school' })).toBeNull();
    expect(screen.getByText('1 matches')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    expect(screen.getAllByRole('link')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Show fewer' }));
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('hides the collapse control while a search filter is typed and restores it when the box empties', () => {
    const cards = ['destination', 'school', 'home'].map(id => <a key={id} href={`/vocabulary?word=${id}`}>{id}</a>);
    render(<ExpandableCharacterGrid cards={cards} initialCount={2} label="All phrase examples" searchTexts={['目的地 mùdìdi destination', '学校 xuéxiào school', '家 jiā home']}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Show all 3' }));
    expect(screen.getByRole('button', { name: 'Show fewer' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'school' } });
    expect(screen.queryByRole('button', { name: 'Show fewer' })).toBeNull();
    expect(screen.getByText('1 matches')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    expect(screen.getByRole('button', { name: 'Show fewer' })).toBeInTheDocument();
  });

  it('reveals exact remaining destinations only after expansion and hides them again on collapse', () => {
    const cards = ['人', '你', '他'].map(glyph => <a key={glyph} href={`/characters?tab=Characters&id=Characters:${glyph}`}>{glyph}</a>);
    render(<ExpandableCharacterGrid cards={cards} initialCount={2}/>);
    expect(screen.queryByRole('link', { name: '他' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show all 3' }));
    expect(screen.getByRole('link', { name: '他' })).toHaveAttribute('href', '/characters?tab=Characters&id=Characters:他');
    fireEvent.click(screen.getByRole('button', { name: 'Show fewer' }));
    expect(screen.queryByRole('link', { name: '他' })).toBeNull();
  });

  it('starts compact when the selected record changes', () => {
    const cards = ['你', '他'].map(glyph => <a key={glyph} href={`/characters?id=Characters:${glyph}`}>{glyph}</a>);
    const { rerender } = render(<ExpandableCharacterGrid key="人" cards={cards} initialCount={1}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Show all 2' }));
    expect(screen.getByRole('link', { name: '他' })).toBeInTheDocument();
    rerender(<ExpandableCharacterGrid key="亻" cards={cards} initialCount={1}/>);
    expect(screen.queryByRole('link', { name: '他' })).toBeNull();
  });

  it('starts expanded when defaultExpanded is true so a deep-linked item beyond initialCount is visible', () => {
    const cards = ['一', '二', '三'].map(glyph => <a key={glyph} href={`/vocabulary?word=${glyph}`}>{glyph}</a>);
    render(<ExpandableCharacterGrid cards={cards} initialCount={2} defaultExpanded/>);
    expect(screen.getByRole('link', { name: '三' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show fewer' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('frames the expanded list only while it actually scrolls', () => {
    const cards = ['一', '二', '三'].map(glyph => <a key={glyph} href={`/vocabulary?word=${glyph}`}>{glyph}</a>);
    render(<ExpandableCharacterGrid cards={cards} initialCount={2}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Show all 3' }));
    const grid = screen.getByRole('region', { name: 'All character examples' });
    // jsdom measures nothing, so the list is treated as fitting: no frame.
    expect(grid).not.toHaveClass('is-scrollable');
    // A list taller than its box gets the frame, and losing that height takes it back off.
    Object.defineProperty(grid, 'scrollHeight', { configurable: true, value: 900 });
    Object.defineProperty(grid, 'clientHeight', { configurable: true, value: 300 });
    fireEvent(window, new Event('resize'));
    expect(grid).toHaveClass('is-scrollable');
    Object.defineProperty(grid, 'scrollHeight', { configurable: true, value: 300 });
    fireEvent(window, new Event('resize'));
    expect(grid).not.toHaveClass('is-scrollable');
  });

  it('leaves no wait cursor behind once the expanded list has mounted', () => {
    const cards = ['一', '二', '三'].map(glyph => <a key={glyph} href={`/vocabulary?word=${glyph}`}>{glyph}</a>);
    const { unmount } = render(<ExpandableCharacterGrid cards={cards} initialCount={2}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Show all 3' }));
    expect(screen.getByRole('link', { name: '三' })).toBeInTheDocument();
    // The transition has settled, so the hourglass the pending spell borrowed is gone.
    expect([...document.head.querySelectorAll('style')].some(style => style.textContent?.includes('cursor: wait'))).toBe(false);
    unmount();
  });

  it('reserves at least three card rows on small detail sheets instead of shrinking the grid', () => {
    const cards = Array.from({ length: 8 }, (_, i) => <a key={i} href={`/vocabulary?word=w${i}`}>word {i}</a>);
    render(
      <div className="detail-sheet" style={{ maxHeight: '500px' }}>
        <div className="detail-sheet-body">
          <ExpandableCharacterGrid cards={cards} initialCount={6}/>
        </div>
      </div>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show all 8' }));
    const grid = screen.getByRole('region', { name: 'All character examples' });
    // Simulate 4 rows of 2 cards (100px tall, 12px row gap) inside a short detail sheet
    // where remaining space without outer scrolling would be < 150px.
    Array.from(grid.children).forEach((child, index) => {
      const row = Math.floor(index / 2);
      Object.defineProperty(child, 'offsetTop', { configurable: true, value: row * 112 });
      Object.defineProperty(child, 'offsetHeight', { configurable: true, value: 100 });
    });
    fireEvent(window, new Event('resize'));
    // 3 rows = 3 * 100 + 2 * 12 = 324px minimum.
    const available = Number.parseFloat(grid.style.getPropertyValue('--character-grid-available-height'));
    expect(available).toBeGreaterThanOrEqual(324);
  });
});