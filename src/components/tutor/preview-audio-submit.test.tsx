import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ExamplePronunciation } from './example-pronunciation';
import { GlyphReadingSpeaker } from './reading-speakers';

const playback = vi.hoisted(() => ({ word: vi.fn().mockResolvedValue({ ok: true }), glyph: vi.fn().mockResolvedValue(null) }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: { slow: false } }) }));
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: () => true }));
vi.mock('@/lib/audio', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/audio')>(), playPronunciation: playback.word }));
vi.mock('@/lib/catalog-store', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/catalog-store')>(), playCharacter: playback.glyph }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

// Shared speakers appear in both pasted-list and library-selection import forms.
// Exercise native button activation: omitting type="button" submits the form.
it.each(['word', 'character'] as const)('%s preview speaker plays without submitting its enclosing form', kind => {
  const submit = vi.fn(event => event.preventDefault());
  render(<form onSubmit={submit}>{kind === 'word'
    ? <ExamplePronunciation request={{ text: '你好', reading: 'nǐ hǎo' }} label="你好"/>
    : <GlyphReadingSpeaker spoken="是" reading="shì" variant="example"/>}</form>);
  fireEvent.click(screen.getByRole('button', { name: kind === 'word' ? 'Listen to 你好' : 'Listen to 是 shì' }));
  expect(kind === 'word' ? playback.word : playback.glyph).toHaveBeenCalledTimes(1);
  expect(submit).not.toHaveBeenCalled();
});