import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { DetailSheet, DetailSheetResizeHandle, useDetailSheetResize } from './detail-sheet';
import { PinyinSoundSheet } from './pinyin-sound-sheet';
import { useSideFit } from './use-side-fit';

const originalPointerMethods = {
  set: HTMLElement.prototype.setPointerCapture,
  has: HTMLElement.prototype.hasPointerCapture,
  release: HTMLElement.prototype.releasePointerCapture,
};

afterEach(() => {
  cleanup();
  localStorage.removeItem('tutor-detail-width');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.defineProperties(HTMLElement.prototype, {
    setPointerCapture: { value: originalPointerMethods.set, configurable: true, writable: true },
    hasPointerCapture: { value: originalPointerMethods.has, configurable: true, writable: true },
    releasePointerCapture: { value: originalPointerMethods.release, configurable: true, writable: true },
  });
});

describe.each(['record', 'sound'] as const)('%s detail width', kind => {
  const open = (next = vi.fn()) => render(kind === 'record'
    ? <DetailSheet open title="Record" onClose={vi.fn()} onNext={next}><p>Details</p></DetailSheet>
    : <PinyinSoundSheet open title="ma" position={0} total={2} onBack={vi.fn()} onClose={vi.fn()} onClosed={vi.fn()} onNext={next}><p>Details</p></PinyinSoundSheet>);

  it('restores the shared preferred width and adjusts it without navigating records', () => {
    localStorage.setItem('tutor-detail-width', '800');
    const next = vi.fn();
    open(next);
    const dialog = screen.getByRole('dialog');
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, top: 0, left: 0, right: 800, bottom: 600, width: 800, height: 600, toJSON: () => ({}) });
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Resize detail window' }), { key: 'ArrowRight' });
    expect(localStorage.getItem('tutor-detail-width')).toBe('832');
    expect(next).not.toHaveBeenCalled();
    cleanup();
    open();
    expect(screen.getByRole('slider', { name: 'Resize detail window' })).toHaveAttribute('aria-valuenow', '832');
  });

  it('resets the shared width on double-click', () => {
    localStorage.setItem('tutor-detail-width', '900');
    open();
    fireEvent.doubleClick(screen.getByRole('slider', { name: 'Resize detail window' }));
    expect(localStorage.getItem('tutor-detail-width')).toBeNull();
  });
});

describe('detail window resize measurement', () => {
  it('defers card text fitting during a drag and refits once on release', () => {
    const observers: ResizeObserverCallback[] = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: ResizeObserverCallback) { observers.push(callback); }
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    Object.defineProperties(HTMLElement.prototype, {
      setPointerCapture: { value: vi.fn(), configurable: true, writable: true },
      hasPointerCapture: { value: vi.fn(() => false), configurable: true, writable: true },
      releasePointerCapture: { value: vi.fn(), configurable: true, writable: true },
    });
    const fit = vi.fn(() => false);
    function Probe() {
      const ref = useRef<HTMLDivElement>(null);
      useSideFit(ref, true, [], { fit });
      return <div ref={ref}>Recorded example</div>;
    }
    render(<DetailSheet open title="Character details" onClose={vi.fn()}><Probe/></DetailSheet>);
    expect(fit).toHaveBeenCalledTimes(1);
    const handle = screen.getByRole('slider', { name: 'Resize detail window' });
    const sheet = document.querySelector<HTMLElement>('.detail-sheet')!;
    const pointerEvent = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX, clientY: 300 });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      return event;
    };
    fireEvent(handle, pointerEvent('pointerdown', 700));
    expect(sheet).toHaveAttribute('data-detail-resizing');
    fit.mockClear();
    for (const callback of observers) callback([], {} as ResizeObserver);
    expect(fit).not.toHaveBeenCalled();
    fireEvent(handle, pointerEvent('pointerup', 740));
    expect(sheet).not.toHaveAttribute('data-detail-resizing');
    expect(fit).toHaveBeenCalledTimes(1);
  });
});

describe.each(['top', 'bottom'] as const)('anchored readings resize on %s', side => {
  it('grows when its free edge is dragged outwards, and shrinks inwards', () => {
    function Probe() {
      const resize = useDetailSheetResize('test-readings-width', 'test-readings-height', false, { anchored: true });
      return <div ref={resize.sheet} data-side={side} style={resize.style}><DetailSheetResizeHandle resize={resize} label="Resize readings form" corner/></div>;
    }
    localStorage.removeItem('test-readings-width');
    localStorage.removeItem('test-readings-height');
    Object.defineProperties(HTMLElement.prototype, {
      setPointerCapture: { value: vi.fn(), configurable: true, writable: true },
      hasPointerCapture: { value: vi.fn(() => false), configurable: true, writable: true },
      releasePointerCapture: { value: vi.fn(), configurable: true, writable: true },
    });
    render(<Probe/>);
    const handle = screen.getByRole('slider', { name: 'Resize readings form' });
    const owner = handle.parentElement!;
    vi.spyOn(owner, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, top: 0, left: 0, right: 560, bottom: 400, width: 560, height: 400, toJSON: () => ({}) });
    const pointerEvent = (type: string, clientY: number) => {
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX: 550, clientY });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      return event;
    };
    const direction = side === 'top' ? -1 : 1;
    fireEvent(handle, pointerEvent('pointerdown', 300));
    fireEvent(handle, pointerEvent('pointerup', 300 + direction * 50));
    expect(localStorage.getItem('test-readings-height')).toBe('450');
    fireEvent(handle, pointerEvent('pointerdown', 300));
    fireEvent(handle, pointerEvent('pointerup', 300 - direction * 50));
    expect(localStorage.getItem('test-readings-height')).toBe('350');
    fireEvent.keyDown(handle, { key: side === 'top' ? 'ArrowUp' : 'ArrowDown' });
    expect(localStorage.getItem('test-readings-height')).toBe('432');
    localStorage.removeItem('test-readings-width');
    localStorage.removeItem('test-readings-height');
  });
});
