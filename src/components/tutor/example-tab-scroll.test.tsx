import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { BookOpen } from 'lucide-react';
import { ExampleTabBar } from './example-tabs';
import { PracticeModeTabs, PracticeRowActions } from './practice-mode-tabs';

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
  render(<ExampleTabBar sections={[{ id: 'word', label: 'In a word', icon: BookOpen }]} active="word" panelId="test-results" onSelect={vi.fn()}/>);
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
it('scrolls Trace | Recall with the same chevrons while Print sheet and Find similar stay outside the strip', () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(700);
  const scroll = vi.fn();
  Object.defineProperty(HTMLElement.prototype, 'scrollBy', { configurable: true, value: scroll });
  const change = vi.fn();
  render(<PracticeRowActions.Provider value={<button type="button">Find similar</button>}><PracticeModeTabs mode="trace" onChange={change}/></PracticeRowActions.Provider>);
  fireEvent.click(screen.getByRole('button', { name: 'Scroll tabs right' }));
  expect(scroll).toHaveBeenCalledWith({ left: 225 });
  expect(change).not.toHaveBeenCalled();
  const action = screen.getByRole('button', { name: 'Find similar' });
  expect(action.closest('.example-tab-strip')).toBeNull();
  expect(action.closest('.stroke-tabs')).not.toBeNull();
  expect(screen.getByRole('tab', { name: 'Trace' }).closest('.example-tab-strip')).not.toBeNull();
});
it('places a filter pill under the tab rule instead of at the end of the tab row', () => {
  render(<ExampleTabBar sections={[{ id: 'word', label: 'In a word', icon: BookOpen }]} active="word" panelId="test-results" onSelect={vi.fn()} below={<button type="button">Secondary entries</button>}/>);
  const pill = screen.getByRole('button', { name: 'Secondary entries' }); // any control passed as below
  expect(pill.closest('.example-tabs-below')).not.toBeNull();
  expect(pill.closest('.stroke-tabs')).toBeNull();
});
