import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { RadicalForms } from './radical-forms';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, search, children, replace, resetScroll: _resetScroll, ...props }: { to: string; search: Record<string, unknown> | ((prev: Record<string, unknown>) => Record<string, unknown>); children: React.ReactNode; replace?: boolean; resetScroll?: boolean; 'aria-label'?: string; className?: string }) =>
    <a href={to} data-replace={replace ? 'true' : 'false'} {...props} onClick={event => { event.preventDefault(); navigate({ to, search: typeof search === 'function' ? search({}) : search }); }}>{children}</a>,
}));
afterEach(() => { cleanup(); navigate.mockClear(); });

describe('Radical form destinations', () => {
  it('opens the 代 substitute stamp without selecting 西', async () => {
    render(<RadicalForms familyId={146}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Substitute · 代 (dài)' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Substitute form of 襾.');
    expect(screen.getByRole('dialog')).toHaveTextContent('Substitute of radical #146');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps Trace when selecting an exact radical variant', () => {
    render(<RadicalForms familyId={85} destination="practice" mode="trace"/>);
    fireEvent.click(screen.getByRole('link', { name: 'Practice radical form 氵, 3 strokes' }));
    expect(navigate).toHaveBeenCalledWith({ to: '/strokes', search: { character: '氵', family: 85, variant: '85-1', mode: 'trace' } });
  });
  it('switches the exact water variant inside Practice with its family-qualified selection', () => {
    render(<RadicalForms familyId={85} destination="practice"/>);
    fireEvent.click(screen.getByRole('link', { name: 'Practice radical form 氵, 3 strokes' }));
    expect(navigate).toHaveBeenCalledWith({ to: '/strokes', search: { character: '氵', family: 85, variant: '85-1' } });
  });
  it('marks an exact Traditional variant tile purple even when it is not the Kangxi heading', () => {
    render(<RadicalForms familyId={149} destination="practice"/>);
    const tile = screen.getByRole('link', { name: 'Practice radical form 訁, 7 strokes' });
    expect(tile.className).toContain('is-traditional');
    const simplified = screen.getByRole('link', { name: 'Practice radical form 讠, 2 strokes' });
    expect(simplified.className).not.toContain('is-traditional');
  });
  it('keeps reference form selections in Glyphs', () => {
    render(<RadicalForms familyId={85}/>);
    fireEvent.click(screen.getByRole('link', { name: 'View radical form 氵, 3 strokes' }));
    expect(navigate).toHaveBeenCalledWith({ to: '/characters', search: { tab: 'Radicals', id: 'Radicals:水', variant: '85-1' } });
  });
  it('switching radical forms replaces the history entry in Practice and on the detail card', () => {
    render(<RadicalForms familyId={85} destination="practice"/>);
    expect(screen.getByRole('link', { name: 'Practice radical form 氵, 3 strokes' }).dataset['replace']).toBe('true');
    cleanup();
    render(<RadicalForms familyId={85}/>);
    expect(screen.getByRole('link', { name: 'View radical form 氵, 3 strokes' }).dataset['replace']).toBe('true');
  });
});
