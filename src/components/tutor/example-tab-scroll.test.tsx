import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { BookOpen } from 'lucide-react';
import { ExampleTabBar } from './example-tabs';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
it('scrolls overflow without changing the selected result kind', () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(700);
  const scroll = vi.fn();
  Object.defineProperty(HTMLElement.prototype, 'scrollBy', { configurable: true, value: scroll });
  const select = vi.fn();
  render(<ExampleTabBar scrollable sections={[{ id: 'word', label: 'In a word', icon: BookOpen, count: 2 }]} active="word" panelId="test-results" onSelect={select}/>);
  expect(screen.getByRole('button', { name: 'Scroll tabs left' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Scroll tabs right' }));
  expect(scroll).toHaveBeenCalledWith({ left: 225 });
  expect(select).not.toHaveBeenCalled();
  expect(screen.getByRole('tab')).toHaveAttribute('aria-selected', 'true');
});
it('does not offer arrows when every tab fits', () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(700);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300);
  render(<ExampleTabBar scrollable sections={[{ id: 'word', label: 'In a word', icon: BookOpen }]} active="word" panelId="test-results" onSelect={vi.fn()}/>);
  expect(screen.queryByRole('button', { name: 'Scroll tabs right' })).not.toBeInTheDocument();
});
