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

describe('Merged Character style preference', () => {
  beforeEach(() => { state.font = 'Handwritten'; state.source = 'device'; state.save.mockReset(); });
  afterEach(cleanup);

  it('defaults to Device Kai and switches to App web Kai within the single Character style preference', () => {
    render(<PreferencesPage/>);
    expect(screen.queryByRole('group', { name: 'Handwritten font' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Device Kai handwritten characters' })).toHaveAttribute('aria-pressed', 'true');
    const web = screen.getByRole('button', { name: 'App web Kai handwritten characters' });
    expect(web).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(web);
    expect(state.save).toHaveBeenCalledExactlyOnceWith({ ...defaultPreferences, font: 'Handwritten', handwrittenFontSource: 'web' });
  });

  it('offers all four labelled options previewing the example sentence', () => {
    render(<PreferencesPage/>);
    for (const [accessibleName, label] of [
      ['Device Kai handwritten characters', 'Device Kai'],
      ['App web Kai handwritten characters', 'App web Kai'],
      ['Clean sans characters', 'Clean sans'],
      ['Print (song) characters', 'Print'],
    ] as const) {
      const button = screen.getByRole('button', { name: accessibleName });
      expect(button).toHaveTextContent(label);
      expect(button).toHaveTextContent('学无止境，一步一步。');
    }
  });

  it('updates all four preview choices when custom hanzi is typed or pasted and restores the sentence when cleared', () => {
    render(<PreferencesPage/>);
    const input = screen.getByRole('textbox', { name: 'Custom hanzi preview' });
    fireEvent.change(input, { target: { value: '𥐞碭' } });
    for (const accessibleName of [
      'Device Kai handwritten characters',
      'App web Kai handwritten characters',
      'Clean sans characters',
      'Print (song) characters',
    ]) {
      expect(screen.getByRole('button', { name: accessibleName })).toHaveTextContent('𥐞碭');
    }
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getByRole('button', { name: 'Device Kai handwritten characters' })).toHaveTextContent('学无止境，一步一步。');
  });

  it('marks only Clean sans active when Sans is selected and lets clicking Device Kai restore Handwritten', () => {
    state.font = 'Sans';
    state.source = 'web';
    render(<PreferencesPage/>);
    expect(screen.getByRole('button', { name: 'Clean sans characters' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Device Kai handwritten characters' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'App web Kai handwritten characters' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Device Kai handwritten characters' }));
    expect(state.save).toHaveBeenCalledExactlyOnceWith({ ...defaultPreferences, font: 'Handwritten', handwrittenFontSource: 'device' });
  });
});
