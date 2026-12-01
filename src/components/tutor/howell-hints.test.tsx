import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { HowellEntry } from './howell-entry';
import { EtymologyRecordLink } from './etymology-section';

const state = vi.hoisted(() => ({ enabled: true, open: vi.fn(), requestedTab: vi.fn() }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: { gridHints: state.enabled, includeTraditional: true }, catalogVersion: 1 }) }));
vi.mock('./sentence-section', () => ({ SentenceHints: ({ children }: { children: ReactNode }) => children }));
vi.mock('./lesson-hints', () => ({
  useLessonHints: () => ({ enabled: state.enabled }),
  HintChar: ({ glyph, children }: { glyph: string; children?: ReactNode }) => <span role="button" onClick={() => state.open(glyph)}>{children ?? glyph}</span>,
}));
vi.mock('@/lib/lesson-hints', () => ({ lessonGlyphHint: (glyph: string) => ({ id: `Characters:${glyph}`, kind: 'Characters', pinyin: '', search: { tab: 'Characters', id: `Characters:${glyph}` } }) }));
vi.mock('@/lib/character-library', () => ({ libraryEntries: () => [], libraryDestination: () => null, glyphScript: () => 'Traditional' }));
vi.mock('@/lib/glyph-presentation', () => ({ glyphRadicalLinks: () => [] }));
vi.mock('@/lib/detail-tab-memory', () => ({ requestDetailTab: state.requestedTab }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children, onClick }: { children: ReactNode; onClick?: React.MouseEventHandler<HTMLAnchorElement> }) => <a href="/characters" onClick={event => { event.preventDefault(); onClick?.(event); }}>{children}</a> }));

afterEach(() => { cleanup(); state.enabled = true; vi.clearAllMocks(); });
describe('Etymology uses the universal quick-card preference', () => {
  it('opens an exact Howell glyph in place, including a self tile', () => {
    render(<HowellEntry text="古 + 十" selfGlyph="古"/>);
    fireEvent.click(screen.getByRole('button', { name: '古' }));
    expect(state.open).toHaveBeenCalledWith('古');
    fireEvent.click(screen.getByRole('button', { name: '十' }));
    expect(state.open).toHaveBeenCalledWith('十');
    expect(state.requestedTab).not.toHaveBeenCalled();
  });
  it('keeps exact-record Etymology navigation when quick cards are disabled', () => {
    state.enabled = false;
    render(<HowellEntry text="古 + 十" selfGlyph="古"/>);
    fireEvent.click(screen.getByRole('link', { name: '十' }));
    expect(state.requestedTab).toHaveBeenCalledWith('etymology');
    expect(state.open).not.toHaveBeenCalled();
  });
  it('opens related-form tiles in place when enabled', () => {
    render(<EtymologyRecordLink id="Characters:師" glyph="師"/>);
    fireEvent.click(screen.getByRole('button', { name: '師' }));
    expect(state.open).toHaveBeenCalledWith('師');
    expect(state.requestedTab).not.toHaveBeenCalled();
  });
  it('retains related-form navigation when disabled', () => {
    state.enabled = false;
    render(<EtymologyRecordLink id="Characters:師" glyph="師"/>);
    fireEvent.click(screen.getByRole('link', { name: '師' }));
    expect(state.requestedTab).toHaveBeenCalledWith('etymology');
    expect(state.open).not.toHaveBeenCalled();
  });
});