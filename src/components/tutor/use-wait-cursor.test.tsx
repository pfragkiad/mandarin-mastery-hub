import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useWaitCursor } from './use-wait-cursor';

const waitStyles = () => [...document.head.querySelectorAll('style')]
  .filter(style => style.textContent?.includes('cursor: wait'));

function Probe({ pending }: { pending: boolean }) {
  useWaitCursor(pending);
  return <span>probe</span>;
}

describe('shared wait cursor', () => {
  it('shows the hourglass only while the owner reports pending work', () => {
    const { rerender, unmount } = render(<Probe pending/>);
    expect(waitStyles()).toHaveLength(1);
    rerender(<Probe pending={false}/>);
    expect(waitStyles()).toHaveLength(0);
    rerender(<Probe pending/>);
    expect(waitStyles()).toHaveLength(1);
    unmount();
    expect(waitStyles()).toHaveLength(0);
  });

  it('keeps one cursor per owner so overlapping owners never strand an hourglass', () => {
    const first = render(<Probe pending/>);
    const second = render(<Probe pending/>);
    expect(waitStyles()).toHaveLength(2);
    first.unmount();
    expect(waitStyles()).toHaveLength(1);
    second.unmount();
    expect(waitStyles()).toHaveLength(0);
  });
});
