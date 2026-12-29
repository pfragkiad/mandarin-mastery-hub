import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PreferencesPage } from './preferences';
import { defaultPreferences } from '@/lib/learning-preferences';

// Reuse the Preferences test shell: only the font/source values vary between cases.
const state = vi.hoisted(() => ({ font: 'Handwritten', source: 'device' as 'device' | 'web', save: vi.fn() }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: { ...defaultPreferences, font: state.font, handwrittenFontSource: state.source }, setPreferences: state.save, theme: 'dark', setTheme: vi.fn() }) }));
vi.mock('@/lib/admin-access', () => ({ useAdminAccess: () => false, unlockAdmin: vi.fn(), lockAdmin: vi.fn() }));
vi.mock('@/lib/audio', () => ({ setTtsEngine: vi.fn(), audioMessage: vi.fn(), playPronunciation: vi.fn() }));
vi.mock('./handwriting-try-pad', () => ({ HandwritingTryPad: () => null }));
vi.mock('./license-information', () => ({ LicenseInformation: () => null }));
vi.mock('./audio-playback-icon', () => ({ AudioPlaybackIcon: () => null }));

describe('Handwritten font source preference', () => {
  beforeEach(() => { state.font = 'Handwritten'; state.source = 'device'; state.save.mockReset(); });
  afterEach(cleanup);

  it('defaults to Device Kai and saves App web without changing other preferences', () => {
    render(<PreferencesPage/>);
    expect(screen.getByRole('button', { name: /^Device Kai font$/ })).toHaveAttribute('aria-pressed', 'true');
    const web = screen.getByRole('button', { name: /^App web font$/ });
    expect(web).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(web);
    expect(state.save).toHaveBeenCalledExactlyOnceWith({ ...defaultPreferences, handwrittenFontSource: 'web' });
  });

  it('keeps the source choice visible but inert while another style is selected', () => {
    state.font = 'Sans';
    render(<PreferencesPage/>);
    expect(screen.getByRole('group', { name: 'Character style' })).toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'Handwritten font' });
    expect(group).toBeInTheDocument();
    // Every option is disabled, so a click cannot change the saved source.
    for (const name of ['Device Kai font', 'App web font']) {
      expect(screen.getByRole('button', { name: new RegExp(`^${name}$`) })).toBeDisabled();
    }
    fireEvent.click(screen.getByRole('button', { name: /^App web font$/ }));
    expect(state.save).not.toHaveBeenCalled();
  });
});
