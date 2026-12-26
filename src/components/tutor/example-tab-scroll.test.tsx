import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { BookOpen } from 'lucide-react';
import { ExampleTabBar } from './example-tabs';
import { CardViewTabs } from './card-view';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
it('scrolls overflow without changing the selected result kind', () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(700);
  const scroll = vi.fn();
  Object.defineProperty(HTMLElement.prototype, 'scrollBy', { configurable: true, value: scroll });
  const select = vi.fn();
  render(<ExampleTabBar sections={[{ id: 'word', label: 'In a word', icon: BookOpen, count: 2 }]} active="word" panelId="test-results" onSelect={select}/>);
  expect(screen.queryByRole('button', { name: 'Scroll tabs left' })).not.toBeInTheDocument();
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
it('hides the right arrow at the end and shows only the left arrow', () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(700);
  vi.spyOn(HTMLElement.prototype, 'scrollLeft', 'get').mockReturnValue(400);
  render(<ExampleTabBar sections={[{ id: 'word', label: 'In a word', icon: BookOpen }]} active="word" panelId="test-results" onSelect={vi.fn()}/>);
  expect(screen.queryByRole('button', { name: 'Scroll tabs right' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Scroll tabs left' })).toBeEnabled();
});
it('uses the same chevrons for main detail tabs without switching content or submitting a form', () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(700);
  const scroll = vi.fn();
  Object.defineProperty(HTMLElement.prototype, 'scrollBy', { configurable: true, value: scroll });
  const change = vi.fn(), submit = vi.fn();
  render(<form onSubmit={submit}><CardViewTabs view="details" onChange={change} decomposition etymology/></form>);
  const right = screen.getByRole('button', { name: 'Scroll tabs right' });
  expect(right).toHaveAttribute('type', 'button');
  fireEvent.click(right);
  expect(scroll).toHaveBeenCalledWith({ left: 225 });
  expect(change).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByRole('tab', { name: 'Usage' })).toHaveAttribute('aria-selected', 'true');
});
