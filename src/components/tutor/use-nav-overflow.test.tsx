import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useNavOverflow } from './use-nav-overflow';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('menu overflow', () => {
  it('folds inactive sections when content grows inside an unchanged scroll box', () => {
    let contentHeight = 400;
    let availableHeight = 600;
    const callbacks = new Set<ResizeObserverCallback>();
    const observed = new Set<Element>();
    vi.stubGlobal('ResizeObserver', class {
      constructor(private callback: ResizeObserverCallback) { callbacks.add(callback); }
      observe(target: Element) { observed.add(target); }
      disconnect() { callbacks.delete(this.callback); }
    });
    function Menu() {
      const { navRef, folded } = useNavOverflow('full', false);
      return <nav ref={node => {
        navRef.current = node;
        if (!node) return;
        Object.defineProperties(node, {
          clientHeight: { configurable: true, get: () => availableHeight },
          scrollHeight: { configurable: true, get: () => Math.max(availableHeight, folded ? 300 : contentHeight) },
        });
        const section = node.firstElementChild;
        if (section) section.getBoundingClientRect = () => ({ height: folded ? 300 : contentHeight }) as DOMRect;
      }}><div className="nav-section"><div className="nav-group" data-folded={folded}/></div></nav>;
    }
    const { container } = render(<Menu/>);
    const group = container.querySelector('.nav-group');
    expect(group?.getAttribute('data-folded')).toBe('false');
    expect(observed.has(group as Element)).toBe(true);
    const notify = () => act(() => { for (const callback of Array.from(callbacks)) callback([], {} as ResizeObserver); });
    contentHeight = 800;
    notify();
    expect(group?.getAttribute('data-folded')).toBe('true');
    notify();
    expect(group?.getAttribute('data-folded')).toBe('true');
    availableHeight = 850;
    notify();
    expect(group?.getAttribute('data-folded')).toBe('false');
  });
});