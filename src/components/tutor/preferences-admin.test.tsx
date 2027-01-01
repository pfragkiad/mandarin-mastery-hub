import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PreferencesPage } from './preferences';
import { defaultPreferences } from '@/lib/learning-preferences';

const preferenceActions = vi.hoisted(() => ({ save: vi.fn() }));
const access = vi.hoisted(() => ({ unlocked: false, unlock: vi.fn(), lock: vi.fn() }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: defaultPreferences, setPreferences: preferenceActions.save, theme: 'dark', setTheme: vi.fn() }) }));
vi.mock('@/lib/admin-access', () => ({ useAdminAccess: () => access.unlocked, unlockAdmin: access.unlock, lockAdmin: access.lock }));
vi.mock('@/lib/audio', () => ({ setTtsEngine: vi.fn(), audioMessage: vi.fn(), playPronunciation: vi.fn() }));
vi.mock('./handwriting-try-pad', () => ({ HandwritingTryPad: () => null }));
vi.mock('./license-information', () => ({ LicenseInformation: () => null }));
vi.mock('./audio-playback-icon', () => ({ AudioPlaybackIcon: () => null }));

describe('Admin access mockup interactions', () => {
 beforeEach(() => { access.unlocked = false; access.unlock.mockReset(); access.lock.mockReset(); });
 afterEach(cleanup);
 it('disables empty submission and toggles visibility without changing the entered code', () => {
  render(<PreferencesPage/>);
  expect(screen.getByRole('button', { name: /^Unlock$/ })).toBeDisabled();
  const input = screen.getByLabelText('Access code', { exact: true });
  fireEvent.change(input, { target: { value: 'test-code' } });
  expect(screen.getByRole('button', { name: /^Unlock$/ })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: /^Show access code$/ }));
  expect(input).toHaveAttribute('type', 'text');
  fireEvent.click(screen.getByRole('button', { name: /^Hide access code$/ }));
  expect(input).toHaveAttribute('type', 'password');
  expect(input).toHaveValue('test-code');
 });
 it('submits the form and keeps a rejected code with associated feedback until edited', async () => {
  access.unlock.mockResolvedValue('That admin access code is incorrect.');
  render(<PreferencesPage/>);
  const input = screen.getByLabelText('Access code', { exact: true });
  fireEvent.change(input, { target: { value: 'test-code' } });
  fireEvent.submit(input.closest('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent('That code didn’t work. Check it and try again.');
  expect(access.unlock).toHaveBeenCalledWith('test-code');
  expect(input).toHaveValue('test-code');
  expect(input).toHaveAttribute('aria-invalid', 'true');
  fireEvent.change(input, { target: { value: 'edited-code' } });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(input).toHaveAttribute('aria-invalid', 'false');
 });
 it('replaces the code input with Unlocked and a separate Lock action', () => {
  access.unlocked = true;
  render(<PreferencesPage/>);
  expect(screen.getByRole('status')).toHaveTextContent('Unlocked');
  expect(screen.queryByPlaceholderText('Enter code')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^Unlock$/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /^Lock$/ }));
  expect(access.lock).toHaveBeenCalledOnce();
 });
});
// The Preferences switch writes the same global value all hint surfaces read.
describe('Global Glyph quick cards preference', () => {
 afterEach(cleanup);
 it('defaults on and saves an explicit global off choice without changing other preferences', () => {
  preferenceActions.save.mockClear();
  render(<PreferencesPage/>);
  const toggle = screen.getByRole('switch', { name: 'Glyph quick cards' });
  expect(toggle).toBeChecked();
  fireEvent.click(toggle);
  expect(preferenceActions.save).toHaveBeenCalledExactlyOnceWith({ ...defaultPreferences, gridHints: false });
 });
});

// Fish playback is an admin tool: its choice appears only after server-verified admin access.
describe('Mandarin speech choice', () => {
 afterEach(cleanup);
 it('hides the Fish choice and its wording until admin access is unlocked', () => {
  access.unlocked = false;
  render(<PreferencesPage/>);
  expect(screen.queryByRole('group', { name: 'Mandarin speech' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Fish + device' })).not.toBeInTheDocument();
  expect(screen.getByText('Uses your device’s Mandarin voice.')).toBeInTheDocument();
  cleanup();
  access.unlocked = true;
  render(<PreferencesPage/>);
  expect(screen.getByRole('group', { name: 'Mandarin speech' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Fish + device' })).toBeInTheDocument();
  access.unlocked = false;
 });
});
