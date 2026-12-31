// The shared resizable hint must not detach its state-backed DOM ref on rerenders.
// Radix composes this ref with its own state refs; changing it can loop null/node updates.
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HintChar, LessonHintsProvider } from './lesson-hints';

const refs = vi.hoisted(() => [] as unknown[]);
vi.mock('./workspace', () => ({ useWorkspace: () => ({ items: [] }) }));
vi.mock('./use-sentence-words', () => ({ useSentenceWords: () => ({ wordFor: () => null, wordsFor: () => [], wordsMatching: () => [] }) }));
vi.mock('@/components/ui/popover', async importOriginal => {
  const actual = await importOriginal<typeof import('@/components/ui/popover')>();
  const React = await import('react');
  return { ...actual, PopoverContent: React.forwardRef<React.ElementRef<typeof actual.PopoverContent>, React.ComponentPropsWithoutRef<typeof actual.PopoverContent>>((props, ref) => {
    refs.push(ref);
    return <actual.PopoverContent {...props} ref={ref}/>;
  }) };
});
afterEach(() => { cleanup(); refs.length = 0; });
it('keeps one DOM ref while an open hint receives parent updates', () => {
  const tree = (label: string) => <LessonHintsProvider enabled backLabel={label}><HintChar glyph="一" renderCard={() => <p>Test hint</p>}/></LessonHintsProvider>;
  const view = render(tree('First'));
  fireEvent.click(screen.getByRole('button', { name: '一: quick card' }));
  expect(screen.getByRole('dialog', { name: 'Quick card for 一' })).toHaveTextContent('Test hint');
  const initial = refs[0];
  refs.length = 0;
  view.rerender(tree('Updated'));
  expect(refs.length).toBeGreaterThan(0);
  expect(refs.every(ref => ref === initial)).toBe(true);
});
